# Agent 维护规则

本仓库用于集中管理 Skills。Agent 的目标是维护源目录和 `registry.json`，让具体项目通过软链接启用需要的 Skill。

## 搜索上下文

开始任何需要理解仓库结构、定位 Skill、生成索引或修改文档的任务时，优先尝试 fast-context 语义搜索。如果返回 `Windsurf API Key not found`、缺少 `WINDSURF_API_KEY` 或数据库不可用，本会话只说明一次原因，然后改用 `rg`、`rg --files`、`find` 和直接读取文件继续。

精确查找用 `rg`。已知文件路径直接读取。不要凭目录惯例猜测文件位置。

## 目录规则

- `upstream/`：第三方原版 Skills，只更新，不直接修改。
- `fork/`：Fork 后维护的第三方 Skills，可以本地修改、提交、提 PR。
- `mine/`：用户自己编写和维护的 Skills。
- `npx/`：npx 安装器生成或实验的 Skill 组。本版本先忽略，不写入 `registry.json`。

当前版本只控制个人维护的单个 Skill：`fork/*/SKILL.md` 和 `mine/*/SKILL.md`。优先从 `SKILL.md` frontmatter 读取 `name` 和 `description`。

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

页面只读取 `registry.json`，不要把 Skill 数据硬编码进 HTML。

## 新增或更新 Skill 的流程

1. 先用 `git status --short` 和 `git diff --stat` 查看工作区。
2. 按来源把个人维护的单个 Skill 放入 `fork/` 或 `mine/`。
3. 确认每个可安装 Skill 有 `SKILL.md`。
4. 使用 git diff 判断新增、删除、重命名和更新的 Skill。
5. 重新生成 `registry.json`，字段说明使用中文。
6. 检查 `registry.json` 是否是合法 JSON，并确认 `summary.total` 与实际可安装 Skill 数一致。
7. 如修改页面，确认页面仍只读取 `registry.json`。

## 生成 registry 的当前规则

当前索引只覆盖：

- `fork/*/SKILL.md`：每个目录作为一个个人维护 Skill。
- `mine/*/SKILL.md`：每个目录作为一个个人维护 Skill。

不要把 `npx/` 下的每个 `SKILL.md` 拆成独立页面条目。npx 生成的来源通常是 Skill 组，后续如果要支持，应按整套目录建模，例如把 `npx/mattpocock/.agents/skills` 链接到项目的 `.agents/skills` 或对应 Agent 目录。本版本先完全忽略 `npx/`。

## 安装软链规则

项目根目录中的目标路径：

- Codex：`.codex/skills/<skill-name>`
- Claude Code：`.claude/skills/<skill-name>`

命令模板：

```sh
mkdir -p .codex/skills
ln -sfn "<repo>/<source-path>" ".codex/skills/<skill-name>"
```

```sh
mkdir -p .claude/skills
ln -sfn "<repo>/<source-path>" ".claude/skills/<skill-name>"
```

不要默认删除真实目录。如果目标路径已经是普通目录且不是软链接，先向用户说明冲突并询问处理方式。

创建软链接后必须验证：

- 目标路径存在。
- 目标路径是软链接。
- 软链接指向预期的仓库源目录。
- 通过目标路径可以读取到 `SKILL.md`。

完成后向用户简要报告验证结果。

## 修改约束

- 不要直接修改 `upstream/` 中的第三方原版内容。
- 不要手工改 `registry.json` 的个别字段；应重新生成。
- 不要把页面做成依赖构建工具的应用；保持本地静态 HTML 即可。
- 不要把仓库内 Skill 复制到具体项目；项目只创建软链接。
- 当前版本不要把 `npx/` 内容写进 `registry.json`。
- 遇到用户已有改动，不要回滚；只处理本任务相关文件。
