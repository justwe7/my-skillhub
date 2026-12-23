# 个人 Skills

本机每个 Skill 只维护一份实际内容，Codex、Claude Code 和需要它的项目通过软链接共用。这个仓库保留自己编写的 Skills、自己定制的 Fork 和全局 Agent 规则；第三方原版不在本仓库的索引、展示和管理范围内。

## 查阅文档

双击仓库根目录的 [index.html](index.html) 即可打开个人文档库，无需启动服务或联网。

- 左侧搜索名称、用途和文档正文，可筛选自写或定制的 Skill。
- 右侧直接阅读 Markdown；用文档选择器切换 `SKILL.md`、README 和 references，点击文内相对链接继续阅读。
- 本页目录用于跳转章节；浏览器前进、后退和书签可返回具体文档或章节。
- “复制路径”和“打开原文件”用于在编辑器中处理源文件。
- “启用 Skill”按需展开全局或项目软链命令，也可以复制提示词交给 Agent 执行。
- 按 `/` 聚焦搜索，按 `Esc` 清空搜索。

修改 Skill 文档或本说明后，在仓库根目录运行一次：

```sh
node scripts/build-registry.mjs
```

刷新页面即可。生成器会同步正文和索引；不手工修改 `registry-data.js`。

## 内容放在哪里

| 目录        | 内容                         | 如何更新                       |
| ----------- | ---------------------------- | ------------------------------ |
| `mine/`     | 自己编写的 Skill             | 修改源文件                     |
| `fork/`     | 自己维护、定制的第三方 Skill | 按需合并上游变化，保留个人改动 |
| `profiles/` | 跨项目的全局 Agent 规则      | 只修改 `profiles/AGENTS.md`    |

一个 Skill 目录包含 `SKILL.md` 和它实际需要的 references、scripts、assets。名称和描述来自 frontmatter，查阅页读取目录内的 Markdown 原文，不再维护一份手写清单或摘要。

## 启用个人 Skill

常用 Skill 优先全局启用，所有项目共用。只有明确需要局部启用时才创建项目入口，已经全局启用的同名 Skill 不再重复安装。

| Agent       | 默认全局入口                  | 项目入口                |
| ----------- | ----------------------------- | ----------------------- |
| Codex       | `$HOME/.agents/skills/<name>` | `.agents/skills/<name>` |
| Claude Code | `$HOME/.claude/skills/<name>` | `.claude/skills/<name>` |

本机已有的 Codex Skill 若位于兼容目录 `$HOME/.codex/skills/<name>`，沿用现有入口，避免再创建一份入口。查阅页只为本仓库的个人 Skill 生成入口。

在查阅页选择 Skill，展开“启用 Skill”，选择范围和 Agent，然后复制命令或提示词。命令会先预检全部目标：遇到真实目录、普通文件或指向其他源的软链时停止，不覆盖，不创建部分链接。成功后验证软链指向和 `SKILL.md` 可读性。

个人 Skill 的实际内容始终在这个仓库。修改源文件后，所有软链接都指向最新文件；如果当前 Agent 会话没有识别到改动，重新开启会话。

## 第三方 Skill


第三方原版使用同一个安装器全局安装，选择 **Symlink**，让多个 Agent 共用一份内容。不要在各项目独立安装同一个 Skill，也不要同时通过插件和 CLI 安装同一套内容。

以 Matt Pocock 的套件为例，安装到 Codex 和 Claude Code，交互选择需要的成员和 Symlink：

```sh
npx skills@latest add mattpocock/skills -g -a codex claude-code
```

查看安装器发现的全局 Skills：

```sh
npx skills@latest list -g
```

更新安装器管理的全局 Skills：

```sh
npx skills@latest update -g
```

只更新一个已安装的 Skill：

```sh
npx skills@latest update tdd -g
```

`update` 更新已安装的成员。发现上游新增成员时，重新运行 `add` 选择需要的内容；改名、删除或工作流调整先看作者说明，不假设所有成员变化都会自动同步。

更新第三方原版不需要运行本仓库的生成器。需要定制某个 Skill 时，让定制版成为该 Skill 的唯一使用来源，转到 `fork/` 管理，避免原版更新覆盖个人改动。

Matt 的工程流程还要求每个项目运行一次 `setup-matt-pocock-skills`，配置 issue tracker、文档位置等项目偏好。具体行为以作者当前说明为准。

参考：[Skills CLI 安装与更新](https://github.com/vercel-labs/skills) 、[Matt Pocock 安装说明](https://github.com/mattpocock/skills#installation-30-second-setup) 、[Codex Skill 发现规则](https://learn.chatgpt.com/docs/build-skills) 。

> Vercel CLI 如何管理第三方 Skill
执行 npx skills add ... 并选择 Symlink 后，Vercel CLI 会先把上游 Skill 的内容写入本机的 canonical 目录，再为各个 Agent 创建入口软链。软链指向本机的 canonical 副本，不直接指向 GitHub。
全局安装时：
```
~/.agents/skills/<skill-name>/       # 实际内容
├── SKILL.md
└── ...
~/.claude/skills/<skill-name>         # 软链到 ~/.agents/skills/<skill-name>
```
> 项目级安装时：
```
<project>/.agents/skills/<skill-name>/       # 实际内容
<project>/.claude/skills/<skill-name>         # 软链到 .agents/skills/<skill-name>
```
> Codex 等直接使用 .agents/skills 的 Agent 会读取 canonical 目录本身，因此不一定有额外的 Agent 软链。
安装器会记录第三方来源和安装信息。全局记录默认位于 ~/.agents/.skill-lock.json，项目级记录位于项目根目录的 skills-lock.json。执行 npx skills update -g 时，安装器根据记录重新获取上游内容，更新 canonical 目录，并按需检查或重建 Agent 入口；软链本身仍然指向同一个 canonical 路径。
--copy 会改成给每个 Agent 写独立副本，不再共享 canonical 内容。只使用原版时选择 Symlink；需要修改第三方内容时转入自己的 fork/，不要直接改 Vercel 管理的副本。

## 清理旧安装

旧套件从本仓库移除后，曾经指向它的项目软链不会自动变为全局安装。重新安装前，检查这些旧入口以及同名的普通目录、插件安装；只处理确认属于旧套件的内容，再验证各 Agent 读取同一份文件。

## 全局 Agent 规则

在查阅页左下角点击“全局 Agent 配置”，即可回到本节。全局规则用于跨项目长期生效的偏好和工作约定，唯一源文件为 [profiles/AGENTS.md](profiles/AGENTS.md) 。

| 用途                   | 路径                                                       |
| ---------------------- | ---------------------------------------------------------- |
| 统一维护的源文件       | `profiles/AGENTS.md` |
| Codex 电脑级入口       | `$HOME/.codex/AGENTS.md`                                   |
| Claude Code 电脑级入口 | `$HOME/.claude/CLAUDE.md`                                  |

两个入口都软链接到同一个源文件，Codex 与 Claude Code 共用一份规则。这里配置的是规则文件，与 Skill 的安装目录分别管理。

### 首次配置

在仓库根目录执行下面的命令。也可以通过 `file://` 打开查阅页，展开顶部“全局 Agent 规则的软链命令”，复制按当前目录生成的绝对路径命令。

```sh
(
  agent_source="$(pwd -P)/profiles/AGENTS.md"
  codex_target="$HOME/.codex/AGENTS.md"
  claude_target="$HOME/.claude/CLAUDE.md"

  if [ ! -r "$agent_source" ]; then
    echo "源文件不可读：$agent_source"
    exit 1
  fi

  conflict=0
  for agent_target in "$codex_target" "$claude_target"; do
    if [ -e "$agent_target" ] || [ -L "$agent_target" ]; then
      if [ ! -L "$agent_target" ] || [ "$(readlink "$agent_target")" != "$agent_source" ]; then
        echo "冲突：$agent_target 已存在且不是预期软链接。"
        conflict=1
      fi
    fi
  done
  [ "$conflict" -eq 0 ] || exit 1

  mkdir -p "$HOME/.codex" "$HOME/.claude" || exit 1
  for agent_target in "$codex_target" "$claude_target"; do
    if [ ! -L "$agent_target" ]; then
      ln -s "$agent_source" "$agent_target" || exit 1
    fi
    echo "已配置：$agent_target -> $agent_source"
  done
)
```

命令会先检查两个入口，任一冲突时停止；已经指向预期源文件的软链会保留，重复执行不会再创建副本。

### 已有规则文件怎么处理

若入口已经是普通文件，先阅读原有内容，把需要保留的规则合并到 `profiles/AGENTS.md`，再自行备份并移走旧入口，最后重新运行配置命令。若入口指向其他文件，先确认旧来源的内容，再决定是否替换软链。不要直接用强制覆盖命令处理冲突。

### 平时改哪里

- 跨项目偏好、沟通方式和通用工作约定：只修改 `profiles/AGENTS.md`。两个软链直接读取同一份最新文件，无需重新安装或运行索引生成器；更新后的规则在新会话中使用。
- 项目的业务、架构和工程约定：放在项目自己的 `AGENTS.md` 或 `CLAUDE.md`，不要混进电脑级规则。这个仓库根目录的 `AGENTS.md` 也只负责仓库维护。
- 某项专项能力的步骤和参考资料：放在对应 Skill 内，通过全局规则按需引用，避免全文重复。

全局规则文件不是 Skill，不加入 Skill 列表或全文索引。查看和编辑原文时，打开上面的源文件链接即可。

## 维护查阅页

页面使用原生 HTML、CSS 和经典脚本，支持直接从 `file://` 打开。`scripts/build-registry.mjs` 是唯一生成入口，扫描个人 Skill 与本说明，跳过隐藏目录、依赖和符号链接。

Markdown 渲染使用本地固定的 Marked 18.0.11，来源为 [markedjs/marked](https://github.com/markedjs/marked) ，保留 [MIT 许可证](vendor/marked.LICENSE.md) 。页面不执行 Markdown 中的原始 HTML 或脚本，不加载远程图片、字体和 CDN；Mermaid 等代码保留为代码块。

修改页面后验证直接打开、全文搜索、文档跳转、代码复制及窄屏布局；修改生成器后验证重复名称、软链跳过和生成结果一致性。
