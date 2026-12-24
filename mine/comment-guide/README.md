# comment-guide

全语言通用的代码注释规范 Skill，统一关键入口的功能注释、实现内原因注释与多语言格式约定，按本次改动生效，不借小修整理旧文件。

## 安装

默认全局软链启用（将 `<repo>` 替换为本仓库绝对路径）：

```sh
mkdir -p "$HOME/.agents/skills" "$HOME/.claude/skills"
ln -sfn "<repo>/mine/comment-guide" "$HOME/.agents/skills/comment-guide"
ln -sfn "<repo>/mine/comment-guide" "$HOME/.claude/skills/comment-guide"
```

修改后在仓库根目录运行 `node scripts/build-registry.mjs`。
