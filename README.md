# Skills 仓库

这个仓库用于集中管理本地 Skills。具体项目不复制 Skill 内容，只在项目目录里按需创建软链接，让 Codex、Claude Code 或两者共同启用同一份 Skill。

## 目录约定

```text
upstream/  # 第三方原版 Skills：只更新，不直接修改
fork/      # Fork 后维护的第三方 Skills：可以本地修改、提交、提 PR
mine/      # 自己编写和维护的 Skills
npx/       # npx 安装器生成的 Skill 套件，页面按套件索引
profiles/  # 项目级 Agent 文案模板：前端、Flutter、Node 等
```

个人维护的单个 Skill 来自 `fork/<skill-name>/SKILL.md` 和 `mine/<skill-name>/SKILL.md`。`npx/` 下的整套 Skill 在页面上只显示套件名称；项目启用时，将套件中的每个子 Skill 分别链接到项目目录，允许它与单个 Skill 或其他套件共存。

项目级 Agent 文案放在 `profiles/`。它不是 Skill，而是项目启动上下文，例如前端、Flutter、Node 项目的 `AGENTS.md` 和 `CLAUDE.md`。默认安装方式是复制初始化，项目后续可以自行修改；也可以选择整文件软链或本地引用。

## 核心文件

- `README.md`：给人看的维护说明。
- `AGENTS.md`：给 Agent 看的操作规则。
- `scripts/build-registry.mjs`：统一扫描源目录并生成页面数据的脚本。
- `registry-data.js`：自动生成的唯一页面数据，供 `file://` 页面直接读取，不手动编辑。
- `index.html`：可直接双击打开的本地可视化页面，用于搜索、查看、复制安装提示词或命令。
- `DESIGN-claude.md`：页面视觉参考。

## 使用页面

直接双击仓库根目录的 `index.html`，或者在浏览器中打开：

```text
file:///Users/debugger/bugcave/github/skills/index.html
```

页面通过同目录的 `registry-data.js` 读取数据，不需要启动 HTTP 服务，也不占用端口。更新 Skill 或 Profile 后运行下面的命令刷新页面数据：

```sh
node scripts/build-registry.mjs
```

## 在项目中启用 Skill

页面提供两种方式。

第一种：复制提示词给 Codex 或 Claude Code，让 Agent 在当前项目里创建软链接。适合你已经在目标项目中打开 Agent 会话。

第二种：复制命令，在目标项目根目录执行。命令会创建 `.agents/skills` 或 `.claude/skills`，并把选中的 Skill 链接到项目内。

无论使用哪种方式，创建软链接后都应验证：目标路径存在、目标路径是软链接、指向本仓库里的源目录，并且通过目标路径可以读取到 `SKILL.md`。

如果 Agent 在目标项目中创建指向本仓库的软链接时被沙箱拦截，应按相同源路径和目标路径申请提升权限重试，不要改成复制 Skill 内容。

示例：

```sh
mkdir -p .agents/skills
ln -sfn "/Users/debugger/bugcave/github/skills/fork/article-metaphor-illustrator" ".agents/skills/article-metaphor-illustrator"
```

Claude Code 对应：

```sh
mkdir -p .claude/skills
ln -sfn "/Users/debugger/bugcave/github/skills/fork/article-metaphor-illustrator" ".claude/skills/article-metaphor-illustrator"
```

Codex 和 Claude Code 可以单独安装，也可以共存安装。共存时同一个项目会同时存在 `.agents/skills/<name>` 和 `.claude/skills/<name>`。

## 初始化项目级 Agent 文案

页面的 `Project Agents` 视图用于初始化项目级文案。当前内置：

- `frontend`：Web 前端项目。
- `flutter`：Flutter App 项目。
- `node`：Node.js 后端、脚本或工具项目。

安装方式：

- 复制初始化：默认方式。把模板复制成项目根目录的 `AGENTS.md` 或 `CLAUDE.md`，后续项目可自由修改。
- 整文件软链：把项目根目录的 `AGENTS.md` 或 `CLAUDE.md` 直接链接到本仓库模板，后续跟随本仓库更新。
- 本地引用：项目根目录保留自己的 `AGENTS.md` 或 `CLAUDE.md`，只在其中补充“开始任务前读取本地引用文件”的说明；本地引用文件再软链到本仓库模板。这个模式适合既要项目自定义规则，又要共享中央模板。

复制初始化示例：

```sh
cp "/Users/debugger/bugcave/github/skills/profiles/flutter/AGENTS.md" "AGENTS.md"
cp "/Users/debugger/bugcave/github/skills/profiles/flutter/AGENTS.md" "CLAUDE.md"
```

如果目标文件已经存在，不要直接覆盖。应先人工合并，或让 Agent 给出合并建议。

本地引用示例：

```sh
mkdir -p .agent-profiles
ln -sfn "/Users/debugger/bugcave/github/skills/profiles/flutter/AGENTS.md" ".agent-profiles/flutter.agents.md"
```

然后在项目的 `AGENTS.md` 中补充：

```md
本项目使用共享 Flutter Agent 规则。开始任何任务前，必须读取：
`.agent-profiles/flutter.agents.md`
```

## 新增 Skill

按来源放入对应目录：

- 第三方原版：放入 `upstream/<vendor-or-package>/<skill-name>/`。
- 本地维护的第三方 fork：放入 `fork/<skill-name>/`。
- 自己写的：放入 `mine/<skill-name>/`。
- npx 安装器输出：放入 `npx/<suite-name>/`，保留 `skills-lock.json` 和 `.agents/skills/`，生成器会把它作为一个 Suite 索引。

新增后确保目录里有 `SKILL.md`，并在 frontmatter 中尽量提供：

```md
---
name: my-skill
description: 什么时候应该使用这个 Skill。
---
```

然后通过固定脚本重新生成页面数据：

```sh
node scripts/build-registry.mjs
```

## 新增 Project Agent Profile

在 `profiles/<profile-id>/` 下新增：

```text
profile.json
AGENTS.md
```

`profile.json` 示例：

```json
{
  "id": "backend",
  "name": "后端项目 Agent",
  "description": "适用于后端服务项目的项目级 Agent 文案。"
}
```

新增后运行 `node scripts/build-registry.mjs`，并确认页面 `Project Agents` 视图能搜索和复制命令。

同一个 profile 只维护一份源文案 `AGENTS.md`。Codex 安装时写入项目根目录的 `AGENTS.md`，Claude Code 安装时把同一份源文案复制或链接为项目根目录的 `CLAUDE.md`。

## 管理 npx Skill 套件

例如 `npx/mattpocock-skills/` 在页面上只显示一个 `mattpocock-skills` 条目。生成器读取其 `skills-lock.json`，并以 `.agents/skills/` 作为 canonical 源目录。

项目启用时不会复制 Skill，也不会把整个 skills 容器链接过去，而是生成类似下面的成员级软链接：

```text
.agents/skills/tdd -> <repo>/npx/mattpocock-skills/.agents/skills/tdd
.agents/skills/research -> <repo>/npx/mattpocock-skills/.agents/skills/research
```

安装命令会先预检全部成员；如果任一目标与预期来源冲突，则不创建任何套件链接。套件更新由用户自行执行，更新后运行 `node scripts/build-registry.mjs` 刷新成员列表。

## 更新已有 Skill

先更新对应来源目录，再通过 git 对比确认变化：

```sh
git status --short
git diff --stat
git diff -- <skill-path>
```

确认新增、删除或修改的 Skill 后，运行 `node scripts/build-registry.mjs`。

## 维护原则

- 不在项目里复制 Skill 内容，项目只保留软链接。
- 不直接修改 `upstream/` 中的第三方原版；需要改动时复制或迁移到 `fork/`。
- `registry-data.js` 是唯一 Registry 产物，不手工维护；统一运行生成脚本更新。
- 页面不内嵌 Skill 或 Profile 清单，只读取 `registry-data.js`。
- `npx/` Skill 组在页面上按套件建立索引，安装时展开为成员级软链接。
- 项目级 Agent 文案放在 `profiles/`，默认复制初始化；需要持续同步时优先考虑本地引用，只有确认整个项目级文件都应由中央模板托管时才使用整文件软链。
- 删除或重命名 Skill 后，要同步更新索引，并检查已有项目软链接是否失效。
