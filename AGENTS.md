# Agent 维护规则

本仓库用于集中管理 Skills 和全局 Agent 文案。Agent 的目标是维护源目录和索引配置，通过统一生成脚本产出页面数据，让具体项目通过软链接启用需要的 Skill；电脑级 Codex 和 Claude Code 规则统一软链接到 `profiles/AGENTS.md`。

## 搜索上下文

开始任何需要理解仓库结构、定位 Skill、生成索引或修改文档的任务时，优先尝试 fast-context 语义搜索。如果返回 `Windsurf API Key not found`、缺少 `WINDSURF_API_KEY` 或数据库不可用，本会话只说明一次原因，然后改用 `rg`、`rg --files`、`find` 和直接读取文件继续。

精确查找用 `rg`。已知文件路径直接读取。不要凭目录惯例猜测文件位置。

## 目录规则

- `upstream/`：第三方原版 Skills，只更新，不直接修改。
- `fork/`：Fork 后维护的第三方 Skills，可以本地修改、提交、提 PR。
- `mine/`：用户自己编写和维护的 Skills。
- `npx/`：npx 安装器生成的 Skill 套件。页面按套件显示，项目启用时展开为多个子 Skill 软链接。
- `profiles/`：全局 Agent 文案，唯一源文件为 `AGENTS.md`。

个人维护的单个 Skill 来自 `fork/*/SKILL.md` 和 `mine/*/SKILL.md`；npx 套件来自 `npx/*/skills-lock.json`。单个 Skill 优先从 `SKILL.md` frontmatter 读取 `name` 和 `description`。

全局 Agent 文案不是 Skill。`profiles/AGENTS.md` 是 Codex 和 Claude Code 的共同源文件，电脑全局的 `AGENTS.md` 与 `CLAUDE.md` 都软链接到它。

## Registry 数据

`registry-data.js` 是页面唯一的数据文件，也是自动生成产物，不手工编辑。需要更新时，在仓库根目录运行：

```sh
node scripts/build-registry.mjs
```

生成数据只包含仓库路径、`skills[]` 和 `suites[]`。条目只保留名称、描述及安装必需的数据；Suite 额外保留子 Skill 名称列表。不要生成 tags、provider、来源统计、字段说明或其他展示元数据。

页面通过经典脚本读取 `registry-data.js`，以支持直接通过 `file://` 打开 `index.html`。不要把 Skill 清单硬编码进 HTML。

## 新增或更新 Skill 的流程

1. 先用 `git status --short` 和 `git diff --stat` 查看工作区。
2. 按来源把个人维护的单个 Skill 放入 `fork/` 或 `mine/`。
3. 确认每个可安装 Skill 有 `SKILL.md`。
4. 使用 git diff 判断新增、删除、重命名和更新的 Skill。
5. 运行 `node scripts/build-registry.mjs` 重新生成 `registry-data.js`。
6. 检查生成数据中的 Skill 数量与实际可安装 Skill 数一致。
7. 如修改页面，确认直接通过 `file://` 打开 `index.html` 时能读取 `registry-data.js`。

## 维护全局 Agent 文案

1. 只在 `profiles/AGENTS.md` 维护跨项目、长期有效的全局规则。
2. Codex 全局 `AGENTS.md` 和 Claude Code 全局 `CLAUDE.md` 都软链接到该文件。
3. 修改全局文案不需要运行 `node scripts/build-registry.mjs`，也不会写入页面 Registry。
4. 修改后检查两个全局入口都是软链接，并且可以读取 `profiles/AGENTS.md`。

## 新增或更新 Skill Suite 的流程

1. 把 npx 安装结果放在 `npx/<suite-name>/`，保留 `skills-lock.json` 和 `.agents/skills/`。
2. 更新动作由用户自行执行和确认；本仓库不自动联网更新第三方套件。
3. 运行 `node scripts/build-registry.mjs`。生成器从 `skills-lock.json` 读取成员，并校验 `.agents/skills/<member>/SKILL.md` 存在且名称一致。
4. 页面只显示一个 Suite 条目，不把成员拆成独立卡片。
5. 项目启用 Suite 时，以 `.agents/skills` 为 canonical 源，将全部成员逐个软链接到目标 Agent 的 skills 目录。

## 生成 Registry 的当前规则

当前索引只覆盖：

- `fork/*/SKILL.md`：每个目录作为一个个人维护 Skill。
- `mine/*/SKILL.md`：每个目录作为一个个人维护 Skill。
- `npx/*/skills-lock.json`：每个目录作为一个 Skill Suite，成员源目录固定为该套件的 `.agents/skills/`。
- `profiles/AGENTS.md`：电脑全局 Agent 文案的唯一源文件，不进入 Registry。

生成入口固定为 `node scripts/build-registry.mjs`。不要让 Agent 临时拼装或零散修改生成结果。脚本会校验 Skill 名称、描述、重复名称和源文件存在性。

不要把 `npx/` 下的每个 `SKILL.md` 拆成独立页面条目，也不要把整个 `.agents/skills` 容器链接到项目。套件是页面管理单位，子 Skill 才是 Agent 文件系统中的安装单位。

安装 Suite 前必须预检全部目标。任一目标存在且不是指向预期源目录的软链接时，报告冲突并停止，不创建部分链接。全部无冲突后再逐个创建软链接，并验证所有目标均可读取 `SKILL.md`。

## 安装软链规则

项目根目录中的目标路径：

- Codex：`.agents/skills/<skill-name>`
- Claude Code：`.claude/skills/<skill-name>`

命令模板：

```sh
mkdir -p .agents/skills
ln -sfn "<repo>/<source-path>" ".agents/skills/<skill-name>"
```

```sh
mkdir -p .claude/skills
ln -sfn "<repo>/<source-path>" ".claude/skills/<skill-name>"
```

不要默认删除真实目录。如果目标路径已经是普通目录且不是软链接，先向用户说明冲突并询问处理方式。

如果创建指向本仓库源目录的软链接时被沙箱拦截，应按相同源路径和目标路径申请提升权限重试；不要把 Skill 内容复制进项目。

创建软链接后必须验证：

- 目标路径存在。
- 目标路径是软链接。
- 软链接指向预期的仓库源目录。
- 通过目标路径可以读取到 `SKILL.md`。

完成后向用户简要报告验证结果。

## 全局 Agent 文案软链规则

唯一源文件：`profiles/AGENTS.md`。

电脑全局入口：

- Codex：`$HOME/.codex/AGENTS.md`
- Claude Code：`$HOME/.claude/CLAUDE.md`

初始化或修复软链时使用：

```sh
mkdir -p "$HOME/.codex" "$HOME/.claude"
source="<repo>/profiles/AGENTS.md"
conflict=0
for target in "$HOME/.codex/AGENTS.md" "$HOME/.claude/CLAUDE.md"; do
  if [ -e "$target" ] && [ ! -L "$target" ]; then
    echo "冲突：$target 已存在且不是软链接。"
    conflict=1
  fi
done
if [ "$conflict" -eq 0 ]; then
  ln -sfn "$source" "$HOME/.codex/AGENTS.md"
  ln -sfn "$source" "$HOME/.claude/CLAUDE.md"
fi
```

如果目标已经是普通文件，不要覆盖，先说明冲突并让用户人工合并或备份。创建后必须验证两个目标存在、都是软链接、指向 `profiles/AGENTS.md`，并且通过两个目标都可以读取内容。

全局文案不进入 Registry，不需要运行生成脚本。修改 `profiles/AGENTS.md` 后，两个软链接会直接读取最新内容。

## 修改约束

- 不要直接修改 `upstream/` 中的第三方原版内容。
- 不要手工修改 `registry-data.js`；应运行 `node scripts/build-registry.mjs` 重新生成。
- 不要把页面做成依赖构建工具的应用；保持本地静态 HTML 即可。
- 不要把仓库内 Skill 复制到具体项目；项目只创建软链接。
- 全局 Agent 文案只维护 `profiles/AGENTS.md`；Codex 和 Claude Code 的全局入口都软链接到该文件。
- `npx/` 套件只按 Suite 写入 Registry，不生成子 Skill 页面条目。
- 遇到用户已有改动，不要回滚；只处理本任务相关文件。
