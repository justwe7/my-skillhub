"use strict";

const state = { registry: null, skills: [], documents: new Map(), current: null, owner: null, query: "", source: "all", parser: null };
const pageRoot = new URL("./", location.href);
const elements = Object.fromEntries([
  "query", "skill-list", "result-count", "open-guide", "notice", "breadcrumb", "document-title", "document-select",
  "document-count", "copy-path", "source-link", "install-panel", "install-scope", "install-target", "install-command",
  "install-hint", "copy-command", "copy-prompt", "profile-panel", "profile-command", "copy-profile", "reader", "outline", "outline-panel", "toast"
].map((id) => [id, document.getElementById(id)]));
let toastTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function withoutFrontmatter(markdown) {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "").trim();
}

function sourcePath(documentPath) {
  if (pageRoot.protocol === "file:") return decodeURIComponent(pageRoot.pathname) + documentPath;
  return `${state.registry.repository}/${documentPath}`;
}

function documentHash(documentPath, section = "") {
  const parameters = new URLSearchParams({ doc: documentPath });
  if (section) parameters.set("section", section);
  return `#${parameters}`;
}

/** 将相对文档链接解析到源文件位置，拒绝可执行 URL 协议。 */
function resolveDocumentLink(href) {
  try {
    const url = new URL(href, new URL(state.current.path, pageRoot));
    if (!["file:", "http:", "https:", "mailto:"].includes(url.protocol)) return null;
    let documentPath = null;
    if (url.origin === pageRoot.origin && url.pathname.startsWith(pageRoot.pathname)) {
      documentPath = decodeURIComponent(url.pathname.slice(pageRoot.pathname.length));
    }
    if (documentPath && state.documents.has(documentPath)) {
      return { href: documentHash(documentPath, decodeURIComponent(url.hash.slice(1))), internal: true, url };
    }
    return { href: url.href, internal: false, url };
  } catch {
    return null;
  }
}

/** 复用标准 Markdown 解析器；原始 HTML 只显示文本，远程图片只提供链接。 */
function createMarkdownParser() {
  return new marked.Marked({
    gfm: true,
    renderer: {
      html({ text }) { return /^<br\s*\/?>$/i.test(text.trim()) ? "<br>" : escapeHtml(text); },
      link(token) {
        const label = this.parser.parseInline(token.tokens);
        const resolved = resolveDocumentLink(token.href);
        if (!resolved) return label;
        const attributes = resolved.internal ? "" : ' target="_blank" rel="noopener noreferrer"';
        return `<a href="${escapeHtml(resolved.href)}"${attributes}>${label}</a>`;
      },
      image(token) {
        const resolved = resolveDocumentLink(token.href);
        const label = escapeHtml(token.text || "图片");
        if (!resolved) return label;
        if (resolved.url.protocol !== "file:" || !resolved.url.pathname.startsWith(pageRoot.pathname)) {
          return `<a href="${escapeHtml(resolved.href)}" target="_blank" rel="noopener noreferrer">${label}（查看图片）</a>`;
        }
        return `<img src="${escapeHtml(resolved.url.href)}" alt="${label}" loading="lazy">`;
      }
    }
  });
}

function shellQuote(value) {
  return `'${String(value).replace(/'/g, `'"'"'`)}'`;
}

/** 生成先预检全部目标、再创建并验证的命令；用子 shell 避免退出用户终端。 */
function buildLinkCommand(source, targets, suffix, codexLegacy = null) {
  const lines = ["(", `  link_source=${shellQuote(source)}`, ...targets.map((target) => `  ${target.variable}=${target.value}`)];
  if (codexLegacy) {
    lines.push(
      `  codex_legacy=${codexLegacy}`,
      '  if [ -e "$codex_legacy" ] || [ -L "$codex_legacy" ]; then',
      '    if [ -e "$codex_target" ] || [ -L "$codex_target" ]; then',
      '      echo "Codex 已有两个同名入口，请先统一入口。"',
      "      exit 1",
      "    fi",
      '    codex_target="$codex_legacy"',
      "  fi"
    );
  }
  const targetVariables = targets.map((target) => `"$${target.variable}"`).join(" ");
  lines.push(
    `  if [ ! -r "$link_source${suffix}" ]; then`,
    '    echo "源文件不可读：$link_source"',
    "    exit 1",
    "  fi",
    "  conflict=0",
    `  for link_target in ${targetVariables}; do`,
    '    if [ -e "$link_target" ] || [ -L "$link_target" ]; then',
    '      if [ ! -L "$link_target" ] || [ "$(readlink "$link_target")" != "$link_source" ]; then',
    '        echo "冲突：$link_target 已存在且不是预期软链接。"',
    "        conflict=1",
    "      fi",
    "    fi",
    "  done",
    '  [ "$conflict" -eq 0 ] || exit 1',
    `  for link_target in ${targetVariables}; do`,
    '    mkdir -p "$(dirname "$link_target")" || exit 1',
    '    if [ ! -L "$link_target" ]; then',
    '      ln -s "$link_source" "$link_target" || exit 1',
    "    fi",
    '    if [ ! -L "$link_target" ] || [ "$(readlink "$link_target")" != "$link_source" ] ||',
    `       [ ! -r "$link_target${suffix}" ]; then`,
    '      echo "验证失败：$link_target"',
    "      exit 1",
    "    fi",
    '    echo "已验证：$link_target -> $link_source"',
    "  done",
    ")"
  );
  return lines.join("\n");
}

/** 根据启用范围选择入口，Codex 全局已有兼容入口时沿用它。 */
function skillCommand(skill) {
  const isGlobal = elements["install-scope"].value === "global";
  const agent = elements["install-target"].value;
  const targets = [];
  if (agent !== "claude") targets.push({ variable: "codex_target", value: isGlobal ? `"$HOME/.agents/skills/${skill.name}"` : shellQuote(`.agents/skills/${skill.name}`) });
  if (agent !== "codex") targets.push({ variable: "claude_target", value: isGlobal ? `"$HOME/.claude/skills/${skill.name}"` : shellQuote(`.claude/skills/${skill.name}`) });
  const legacy = isGlobal && agent !== "claude" ? `"$HOME/.codex/skills/${skill.name}"` : null;
  return buildLinkCommand(sourcePath(skill.source), targets, "/SKILL.md", legacy);
}

function profileCommand() {
  return buildLinkCommand(sourcePath("profiles/AGENTS.md"), [
    { variable: "codex_target", value: '"$HOME/.codex/AGENTS.md"' },
    { variable: "claude_target", value: '"$HOME/.claude/CLAUDE.md"' }
  ], "");
}

function showToast(message) {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2600);
}

/** 优先使用剪贴板 API；本地文件模式不支持时降级，并报告实际复制结果。 */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast("已复制");
    return;
  } catch {
    const previousFocus = document.activeElement;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.cssText = "position:fixed;left:-9999px;top:0";
    textarea.setAttribute("readonly", "");
    document.body.append(textarea);
    textarea.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { copied = false; }
    textarea.remove();
    previousFocus?.focus({ preventScroll: true });
    showToast(copied ? "已复制" : "复制失败，请选择页面中的原文或命令手动复制");
  }
}

/** 按名称、用途与正文查找；每个 Skill 显示首份匹配文档，避免结果重复。 */
function findSkillMatches() {
  const terms = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return state.skills.flatMap((skill) => {
    if (state.source !== "all" && !skill.source.startsWith(`${state.source}/`)) return [];
    const metadata = `${skill.name} ${skill.description}`.toLowerCase();
    const matchesMetadata = terms.every((term) => metadata.includes(term));
    const matchedDocument = matchesMetadata ? skill.documents[0] : skill.documents.find((entry) => {
      const text = `${metadata} ${entry.path} ${withoutFrontmatter(entry.markdown)}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    });
    return matchedDocument ? [{ skill, document: matchedDocument, bodyMatch: !matchesMetadata }] : [];
  });
}

/** 显示命中文档及正文片段，同时保持键盘可访问的原生按钮。 */
function renderSkillList() {
  const matches = findSkillMatches();
  elements["result-count"].textContent = state.query ? `${matches.length} 个 Skill 匹配 · 搜索包含正文` : `${matches.length} 个 Skill · 自写与个人定制`;
  elements["skill-list"].replaceChildren();
  for (const match of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "skill-entry";
    if (state.owner === match.skill) button.setAttribute("aria-current", "page");
    const name = document.createElement("span");
    name.className = "skill-name";
    name.textContent = match.skill.name;
    const description = document.createElement("span");
    description.className = "skill-description";
    description.textContent = match.skill.description;
    button.append(name, description);
    if (match.bodyMatch) {
      const hint = document.createElement("span");
      hint.className = "skill-match";
      const text = withoutFrontmatter(match.document.markdown).replace(/\s+/g, " ");
      const term = state.query.trim().toLowerCase().split(/\s+/)[0];
      const offset = Math.max(0, text.toLowerCase().indexOf(term) - 18);
      hint.textContent = `${match.document.path.slice(match.skill.source.length + 1)} · ${text.slice(offset, offset + 78)}`;
      button.append(hint);
    }
    button.addEventListener("click", () => navigateToDocument(match.document.path));
    elements["skill-list"].append(button);
  }
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "没有找到匹配文档。试试更短的关键词，或切换到“全部”。";
    elements["skill-list"].append(empty);
  }
  document.querySelectorAll("[data-source]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.source === state.source)));
  elements["open-guide"].toggleAttribute("aria-current", !state.owner);
  if (!state.owner) elements["open-guide"].setAttribute("aria-current", "page");
}

function navigateToDocument(documentPath, section = "") {
  const hash = documentHash(documentPath, section);
  if (location.hash === hash) handleRoute();
  else location.hash = hash;
}

/** 从已渲染的标题构建目录，避免把代码块里的 Markdown 标题当成章节。 */
function renderOutline() {
  const usedSlugs = new Map();
  elements.outline.replaceChildren();
  for (const heading of elements.reader.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const base = heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, "").replace(/\s/g, "-") || "section";
    let slug = base;
    let count = usedSlugs.get(base) || 0;
    while (usedSlugs.has(slug)) { count += 1; slug = `${base}-${count}`; }
    usedSlugs.set(base, count);
    usedSlugs.set(slug, 0);
    heading.id = `doc-${slug}`;
    if (!["H2", "H3"].includes(heading.tagName)) continue;
    const link = document.createElement("a");
    link.href = documentHash(state.current.path, slug);
    link.dataset.depth = heading.tagName.slice(1);
    link.textContent = heading.textContent;
    elements.outline.append(link);
  }
  elements["outline-panel"].hidden = elements.outline.childElementCount === 0;
}

function renderCodeActions() {
  for (const block of elements.reader.querySelectorAll("pre")) {
    block.tabIndex = 0;
    const toolbar = document.createElement("div");
    toolbar.className = "code-actions";
    const language = document.createElement("span");
    language.textContent = block.querySelector("code")?.className.replace(/^language-/, "") || "代码 / 文本";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "复制代码";
    button.addEventListener("click", () => copyText(block.textContent));
    toolbar.append(language, button);
    block.before(toolbar);
  }
}

function renderInstallCommand() {
  if (!state.owner) return;
  elements["install-command"].textContent = skillCommand(state.owner);
  elements["install-hint"].textContent = elements["install-scope"].value === "global"
    ? "在终端执行，全局共用一份内容；已存在的 Codex 兼容入口会沿用。命令先检查全部目标再创建软链。"
    : "在目标项目根目录执行。若已全局启用同名 Skill，请使用全局入口，避免重复启用。";
}

/** 渲染原始文档及其引用入口，安装操作保持折叠，不挤占阅读区域。 */
function renderDocument() {
  const documents = state.owner ? state.owner.documents : state.registry.guides;
  elements.breadcrumb.textContent = state.current.path;
  elements["document-title"].textContent = state.owner?.name || "使用与第三方维护";
  elements["document-count"].textContent = `${documents.length} 份文档`;
  elements["source-link"].href = new URL(state.current.path, pageRoot).href;
  elements["document-select"].replaceChildren();
  for (const entry of documents) {
    const option = document.createElement("option");
    option.value = entry.path;
    option.textContent = state.owner ? entry.path.slice(state.owner.source.length + 1) : entry.path;
    option.selected = entry.path === state.current.path;
    elements["document-select"].append(option);
  }
  elements["install-panel"].hidden = !state.owner;
  elements["profile-panel"].hidden = Boolean(state.owner);
  elements["profile-command"].textContent = profileCommand();
  renderInstallCommand();
  elements.reader.innerHTML = state.parser.parse(withoutFrontmatter(state.current.markdown));
  renderOutline();
  renderCodeActions();
  document.title = `${state.owner?.name || "使用与第三方维护"} · 个人 Skills`;
}

/** 使用 URL 记录文档和章节，使相对链接、书签与浏览器前进后退保持一致。 */
function handleRoute() {
  const parameters = new URLSearchParams(location.hash.slice(1));
  const requestedPath = parameters.get("doc");
  const entry = state.documents.get(requestedPath) || state.documents.get(state.skills[0]?.documents[0]?.path) || state.documents.values().next().value;
  if (!entry) throw new Error("没有可查阅的文档");
  if (requestedPath && !state.documents.has(requestedPath)) showToast("这份文档已不在索引中，已打开现有文档");
  const changedDocument = state.current !== entry.document;
  const changedOwner = state.owner !== entry.owner;
  state.current = entry.document;
  state.owner = entry.owner;
  if (changedOwner) {
    elements["install-panel"].open = false;
    elements["profile-panel"].open = false;
  }
  if (changedDocument) renderDocument();
  renderSkillList();
  const section = parameters.get("section");
  if (section) {
    const heading = document.getElementById(`doc-${section}`);
    if (heading) heading.scrollIntoView({ block: "start" });
    else showToast("未找到该章节，可从本页目录继续查阅");
  } else if (changedDocument) {
    if (window.innerWidth <= 720 && requestedPath) elements["document-title"].scrollIntoView({ block: "start" });
    else window.scrollTo({ top: 0 });
  }
}

/** 从经典脚本读取离线索引，初始化导航和页面交互。 */
function init() {
  try {
    if (!globalThis.SKILL_REGISTRY?.skills || !globalThis.SKILL_REGISTRY?.guides) throw new Error("文档索引未加载或需要重新生成");
    if (!globalThis.marked) throw new Error("本地 Markdown 渲染器未加载，请保留 vendor 目录");
    state.registry = globalThis.SKILL_REGISTRY;
    state.skills = [...state.registry.skills].sort((left, right) => Number(left.source.startsWith("fork/")) - Number(right.source.startsWith("fork/")) || left.name.localeCompare(right.name));
    for (const skill of state.skills) {
      for (const entry of skill.documents) state.documents.set(entry.path, { document: entry, owner: skill });
    }
    for (const entry of state.registry.guides) state.documents.set(entry.path, { document: entry, owner: null });
    state.parser = createMarkdownParser();
    elements["outline-panel"].open = window.innerWidth > 1180;
    handleRoute();
    elements.query.addEventListener("input", () => { state.query = elements.query.value; renderSkillList(); });
    document.querySelectorAll("[data-source]").forEach((button) => button.addEventListener("click", () => { state.source = button.dataset.source; renderSkillList(); }));
    elements["document-select"].addEventListener("change", () => navigateToDocument(elements["document-select"].value));
    elements["open-guide"].addEventListener("click", () => navigateToDocument("README.md"));
    elements["copy-path"].addEventListener("click", () => copyText(sourcePath(state.current.path)));
    elements["copy-command"].addEventListener("click", () => copyText(skillCommand(state.owner)));
    elements["copy-profile"].addEventListener("click", () => copyText(profileCommand()));
    elements["copy-prompt"].addEventListener("click", () => {
      const scope = elements["install-scope"].value === "global" ? "本机全局" : "当前项目";
      const agent = elements["install-target"].selectedOptions[0].textContent;
      copyText(`请在${scope}为 ${agent} 启用个人 Skill ${state.owner.name}。唯一内容源为 ${sourcePath(state.owner.source)}。先预检全部目标；已有普通文件、目录或指向其他来源的软链时停止并说明冲突。只创建软链接，不复制内容，不覆盖现有文件。创建后验证目标是指向预期源的软链且 SKILL.md 可读。如遇沙箱限制，按相同源和目标申请提升权限。参考命令：\n\n${skillCommand(state.owner)}`);
    });
    elements["install-scope"].addEventListener("change", renderInstallCommand);
    elements["install-target"].addEventListener("change", renderInstallCommand);
    window.addEventListener("hashchange", handleRoute);
    document.addEventListener("keydown", (event) => {
      const editing = event.target.closest("input, textarea, select, [contenteditable='true']");
      if (event.key === "/" && !editing && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); elements.query.focus(); }
      if (event.key === "Escape" && document.activeElement === elements.query) { elements.query.value = ""; state.query = ""; renderSkillList(); }
    });
  } catch (error) {
    elements.notice.hidden = false;
    elements.notice.textContent = `${error.message}。请在仓库根目录运行 node scripts/build-registry.mjs，再刷新页面。`;
    elements["copy-path"].disabled = true;
    elements["install-panel"].hidden = true;
    console.error(error);
  }
}

init();
