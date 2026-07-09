# Agent 维护规则

本仓库用于集中管理 Skills 和项目级 Agent 文案。Agent 的目标是维护源目录和 `registry.json`，让具体项目通过软链接启用需要的 Skill，或通过复制/软链接初始化项目级 Agent 文案。

## 搜索上下文

开始任何需要理解仓库结构、定位 Skill、生成索引或修改文档的任务时，优先尝试 fast-context 语义搜索。如果返回 `Windsurf API Key not found`、缺少 `WINDSURF_API_KEY` 或数据库不可用，本会话只说明一次原因，然后改用 `rg`、`rg --files`、`find` 和直接读取文件继续。

精确查找用 `rg`。已知文件路径直接读取。不要凭目录惯例猜测文件位置。

## 目录规则

- `upstream/`：第三方原版 Skills，只更新，不直接修改。
- `fork/`：Fork 后维护的第三方 Skills，可以本地修改、提交、提 PR。
- `mine/`：用户自己编写和维护的 Skills。
- `npx/`：npx 安装器生成或实验的 Skill 组。本版本先忽略，不写入 `registry.json`。
- `profiles/`：项目级 Agent 文案模板，例如前端、Flutter、Node。

当前版本只控制个人维护的单个 Skill：`fork/*/SKILL.md` 和 `mine/*/SKILL.md`。优先从 `SKILL.md` frontmatter 读取 `name` 和 `description`。

项目级 Agent 文案不是 Skill。它用于初始化项目根目录的 `AGENTS.md` 和 `CLAUDE.md`，默认安装方式是复制初始化，可选整文件软链或本地引用。

## registry.json

`registry.json` 是自动生成索引，不手动做零散编辑。需要更新时，重新扫描仓库并整体写出一致结构。

标准字段：

- `schemaVersion`：索引结构版本。
- `generatedAt`：生成时间。
- `repository`：本仓库绝对路径。
- `summary`：总数、可用数、来源分布。
- `installTargets`：Codex 与 Claude Code 的默认项目内目录。
- `fields`：字段含义说明，供 Agent 和页面理解。
- `skills[]`：Skill 列表。
- `profiles[]`：项目级 Agent 文案模板列表。

`skills[]` 中每项使用这些字段：

- `id`：稳定唯一标识，通常等于 Skill 名或上游 canonical id。
- `name`：启用后的目录名。
- `description`：使用场景描述。
- `sourceKind`：当前版本通常是 `fork` 或 `mine`。
- `sourcePackage`：来源包、集合或本地目录名。
- `provider`：上游提供方或本地维护方。
- `module`：可选分组；个人单个 Skill 通常为 `null`。
- `path`：本仓库内首选源目录。
- `skillFile`：本仓库内首选 `SKILL.md` 路径。
- `available`：`skillFile` 是否存在，是否可软链。
- `targets`：各 Agent 的源路径和目标软链路径。
- `tags`：页面搜索和筛选标签。

页面只读取 `registry.json`，不要把 Skill 或 Profile 数据硬编码进 HTML。

`profiles[]` 中每项使用这些字段：

- `id`：稳定唯一标识，通常等于项目类型名称。
- `name`：页面展示名称。
- `description`：适用项目和规则范围。
- `type`：固定为 `projectProfile`。
- `sourceKind`：当前版本通常是 `mine`。
- `defaultInstallMode`：默认安装方式，通常是 `copy`。
- `installModes`：支持的安装方式，当前为 `copy`、`symlink`、`reference`。
- `profileFile`：本仓库内 `profile.json` 路径。
- `available`：目标 Agent 文案源文件是否存在。
- `targets`：各 Agent 的源文件路径和项目内目标文件路径。
- `tags`：页面搜索和筛选标签。

## 新增或更新 Skill 的流程

1. 先用 `git status --short` 和 `git diff --stat` 查看工作区。
2. 按来源把个人维护的单个 Skill 放入 `fork/` 或 `mine/`。
3. 确认每个可安装 Skill 有 `SKILL.md`。
4. 使用 git diff 判断新增、删除、重命名和更新的 Skill。
5. 重新生成 `registry.json`，字段说明使用中文。
6. 检查 `registry.json` 是否是合法 JSON，并确认 `summary.total` 与实际可安装 Skill 数一致。
7. 如修改页面，确认页面仍只读取 `registry.json`。

## 新增或更新 Project Agent Profile 的流程

1. 在 `profiles/<profile-id>/` 下维护 `profile.json` 和 `AGENTS.md`。
2. `profile.json` 至少包含 `id`、`name`、`description`、`defaultInstallMode`、`installModes`、`tags`。
3. 默认 `defaultInstallMode` 使用 `copy`。需要项目保留本地规则且引用共享模板时使用 `reference`。只有整个项目级文件都应由中央模板托管时使用 `symlink`。
4. 重新生成 `registry.json`，把 profile 写入 `profiles[]`。
5. 检查页面 `Project Agents` 视图能搜索、查看、复制提示词和命令。

## 生成 registry 的当前规则

当前索引只覆盖：

- `fork/*/SKILL.md`：每个目录作为一个个人维护 Skill。
- `mine/*/SKILL.md`：每个目录作为一个个人维护 Skill。
- `profiles/*/profile.json`：每个目录作为一个项目级 Agent Profile。

不要把 `npx/` 下的每个 `SKILL.md` 拆成独立页面条目。npx 生成的来源通常是 Skill 组，后续如果要支持，应按整套目录建模，例如把 `npx/mattpocock/.agents/skills` 链接到项目的 `.agents/skills` 或对应 Agent 目录。本版本先完全忽略 `npx/`。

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

## 项目级 Agent 文案安装规则

项目根目录中的默认目标路径：

- Codex：`AGENTS.md`
- Claude Code：`CLAUDE.md`

复制初始化命令模板：

```sh
if [ -e "AGENTS.md" ]; then
  echo "冲突：AGENTS.md 已存在，请先人工合并；未覆盖。"
else
  cp "<repo>/profiles/<profile>/AGENTS.md" "AGENTS.md"
fi
```

整文件软链命令模板：

```sh
if [ -e "AGENTS.md" ] && [ ! -L "AGENTS.md" ]; then
  echo "冲突：AGENTS.md 已存在且不是软链接，请先人工合并。"
else
  ln -sfn "<repo>/profiles/<profile>/AGENTS.md" "AGENTS.md"
fi
```

本地引用命令模板：

```sh
mkdir -p .agent-profiles
ln -sfn "<repo>/profiles/<profile>/AGENTS.md" ".agent-profiles/<profile>.agents.md"
if [ -e "AGENTS.md" ]; then
  cat > "AGENTS.md.profile-reference.<profile>.md" <<'EOF'
# Project Agent Rules

本项目使用共享项目级 Agent 规则。开始任何任务前，必须读取：
`.agent-profiles/<profile>.agents.md`

## Project Overrides

- 在这里补充本项目专属规则。
EOF
  echo "冲突：AGENTS.md 已存在，未覆盖。请把 AGENTS.md.profile-reference.<profile>.md 中的引用段落合并进 AGENTS.md。"
else
  cat > "AGENTS.md" <<'EOF'
# Project Agent Rules

本项目使用共享项目级 Agent 规则。开始任何任务前，必须读取：
`.agent-profiles/<profile>.agents.md`

## Project Overrides

- 在这里补充本项目专属规则。
EOF
fi
```

复制模式下，如果目标文件已经存在，不要覆盖；先说明冲突并给出合并建议。整文件软链模式下，如果目标路径已经存在且不是软链接，不要删除真实文件。本地引用模式下，如果 `AGENTS.md` 或 `CLAUDE.md` 已存在，只补充引用说明或生成待合并文件，不要覆盖已有项目级规则。

创建后必须验证：

- 目标文件存在。
- 目标文件内容可读取。
- 复制模式下，目标文件包含对应项目级 Agent 规则标题。
- 整文件软链模式下，目标路径是软链接并指向预期源文件。
- 本地引用模式下，`.agent-profiles/<profile>.agents.md` 存在、是软链接、指向预期源文件，且项目级 `AGENTS.md` 或 `CLAUDE.md` 包含读取该本地引用文件的说明。

完成后向用户简要报告验证结果。

## 修改约束

- 不要直接修改 `upstream/` 中的第三方原版内容。
- 不要手工改 `registry.json` 的个别字段；应重新生成。
- 不要把页面做成依赖构建工具的应用；保持本地静态 HTML 即可。
- 不要把仓库内 Skill 复制到具体项目；项目只创建软链接。
- 项目级 Agent 文案默认复制初始化；用户选择本地引用时只创建引用文件软链并补充项目级说明；只有用户明确选择整文件软链时才把 `AGENTS.md` 或 `CLAUDE.md` 本身做成软链接。
- 当前版本不要把 `npx/` 内容写进 `registry.json`。
- 遇到用户已有改动，不要回滚；只处理本任务相关文件。
