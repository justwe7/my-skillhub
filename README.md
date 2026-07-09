# Skills 仓库

这个仓库用于集中管理本地 Skills。具体项目不复制 Skill 内容，只在项目目录里按需创建软链接，让 Codex、Claude Code 或两者共同启用同一份 Skill。

## 目录约定

```text
upstream/  # 第三方原版 Skills：只更新，不直接修改
fork/      # Fork 后维护的第三方 Skills：可以本地修改、提交、提 PR
mine/      # 自己编写和维护的 Skills
npx/       # npx 安装器生成或实验的 Skill 组，本版本先不进入页面索引
```

当前版本只控制个人维护的单个 Skill，主要是 `fork/<skill-name>/SKILL.md` 和 `mine/<skill-name>/SKILL.md`。`npx/` 下的内容通常是一整套 Skill 组，软链时应该把整套目录链接过去，例如 `npx/mattpocock/.agents/skills`，本版本先忽略这类来源。

## 核心文件

- `README.md`：给人看的维护说明。
- `AGENTS.md`：给 Agent 看的操作规则。
- `registry.json`：自动生成的个人 Skill 索引数据，不手动编辑。
- `index.html`：本地可视化页面，只读取 `registry.json`，用于搜索、查看、复制安装提示词或命令。
- `DESIGN-claude.md`：页面视觉参考。

## 使用页面

在仓库根目录启动静态服务：

```sh
python3 -m http.server 8765
```

然后打开：

```text
http://localhost:8765/index.html
```

不建议直接用 `file://` 打开页面，因为多数浏览器会阻止 HTML 读取旁边的 `registry.json`。

## 在项目中启用 Skill

页面提供两种方式。

第一种：复制提示词给 Codex 或 Claude Code，让 Agent 在当前项目里创建软链接。适合你已经在目标项目中打开 Agent 会话。

第二种：复制命令，在目标项目根目录执行。命令会创建 `.codex/skills` 或 `.claude/skills`，并把选中的 Skill 链接到项目内。

无论使用哪种方式，创建软链接后都应验证：目标路径存在、目标路径是软链接、指向本仓库里的源目录，并且通过目标路径可以读取到 `SKILL.md`。

示例：

```sh
mkdir -p .codex/skills
ln -sfn "/Users/debugger/bugcave/github/skills/fork/article-metaphor-illustrator" ".codex/skills/article-metaphor-illustrator"
```

Claude Code 对应：

```sh
mkdir -p .claude/skills
ln -sfn "/Users/debugger/bugcave/github/skills/fork/article-metaphor-illustrator" ".claude/skills/article-metaphor-illustrator"
```

Codex 和 Claude Code 可以单独安装，也可以共存安装。共存时同一个项目会同时存在 `.codex/skills/<name>` 和 `.claude/skills/<name>`。

## 新增 Skill

按来源放入对应目录：

- 第三方原版：放入 `upstream/<vendor-or-package>/<skill-name>/`。
- 本地维护的第三方 fork：放入 `fork/<skill-name>/`。
- 自己写的：放入 `mine/<skill-name>/`。
- npx 安装器输出：放入 `npx/<package-or-tool>/`，但本版本先不纳入 `registry.json`。

新增后确保目录里有 `SKILL.md`，并在 frontmatter 中尽量提供：

```md
---
name: my-skill
description: 什么时候应该使用这个 Skill。
---
```

然后重新生成 `registry.json`。当前仓库没有固定生成脚本时，可以让 Agent 根据 `AGENTS.md` 的规则扫描 `fork/*/SKILL.md` 和 `mine/*/SKILL.md` 并更新索引。

## 更新已有 Skill

先更新对应来源目录，再通过 git 对比确认变化：

```sh
git status --short
git diff --stat
git diff -- <skill-path>
```

确认新增、删除或修改的 Skill 后，重新生成 `registry.json`。

## 维护原则

- 不在项目里复制 Skill 内容，项目只保留软链接。
- 不直接修改 `upstream/` 中的第三方原版；需要改动时复制或迁移到 `fork/`。
- `registry.json` 是产物，不手工维护字段。
- 页面不内嵌 Skill 清单，只读取 `registry.json`。
- 本版本先只管理个人维护的单个 Skill；`npx/` Skill 组后续再按整套目录建立索引和软链。
- 删除或重命名 Skill 后，要同步更新索引，并检查已有项目软链接是否失效。
