# frontend-guide

面向 Vue、React 与 Node.js（含 NestJS）的代码规范 Skill，统一代码归属、组件写法、命名、请求边界和样式组织。新项目采用统一默认；旧项目按当前任务逐步补齐，不随小改触发重构。

## 内容组织

[SKILL.md](SKILL.md) 负责改动范围、优先级与按需读取入口。具体的组件、命名、CSS、类型、数据和交互规则保留在 `references/`，只读取任务涉及的主题与框架。

例如：改常量值只需主文件；新增 Vue 组件读取 Vue、命名与代码组织规则，涉及样式再读样式规则；Node 服务不加载前端组件和 UI 清单。已读且本次未改变的事实不重复加载。

## 安装

本仓库中的 Skill 通过软链接启用。将 `<repo>` 替换为本仓库绝对路径，并在目标项目根目录执行。目标已存在且不是预期软链接时，先报告冲突，不覆盖真实目录。

Codex：

```sh
mkdir -p .agents/skills
ln -sfn "<repo>/mine/frontend-guide" ".agents/skills/frontend-guide"
```

Claude Code：

```sh
mkdir -p .claude/skills
ln -sfn "<repo>/mine/frontend-guide" ".claude/skills/frontend-guide"
```

创建后验证目标存在、是软链接、指向本仓库源目录，并能通过目标读取 `SKILL.md`。

## 维护

- 保留能统一阅读习惯的具体标准，合并重复说明；通过按需加载控制上下文，不以文件数或总行数作为删减目标。
- 通用写法在共享 reference 中维护，框架特有写法放在 Vue / React reference；目录归属放在 architecture；Node/Nest 的目录与代码写法放在 node。
- 所有 reference 服从主文件的改动范围；既有文件不因某条默认规范就被整体整理。
- 用户要求固化项目事实时，使用 [项目事实片段](assets/project-instructions-section.md)，只记录当前仓库特有选型与例外。
- 修改后在仓库根目录运行 `node scripts/build-registry.mjs`，不手工修改 Registry。

## 编写依据

借鉴 [antfu/skills 的编写指引](https://github.com/antfu/skills/blob/main/AGENTS.md) 与 [Vue Skill](https://github.com/antfu/skills/blob/main/skills/vue/SKILL.md)：入口提供主题索引，细则聚焦一个主题，用短示例说明可执行的写法，并区分框架事实与个人偏好。

本 Skill 的具体标准依据跨项目阅读习惯和旧项目渐进维护目标独立取舍。统一用以下方法审查所有主题：适用条件清楚、默认行为可预测、例外有判断依据、验证能观察结果。适用条件可集中写在章节开头，无需每条反复说明；只为容易误用的边界补短例子。

命名用角色与动词表，组件用组织顺序和短示例，API/状态用职责与返回契约，CSS 用属性分组，类型/import 区分编译期与运行时，注释说明关键方法的功能与目的，测试用改动与验证的对应表，UX 按本次产品行为检查。框架事实标注版本条件或官方来源，共用规则只维护一处。

## 维护时的验收场景

修改规则后按这些需求走查，检查实际计划/改动范围；静态校验只验证文件结构，不代表行为已通过独立运行验证。

| 场景 | 预期行为 |
| --- | --- |
| 新建 Vue 或 React 应用 | 使用相同职责与命名，组件按对应框架示例组织；仅创建实际需要的层。 |
| 新建 Nest 用户接口 | 按业务模块组织 controller/service/DTO，校验与注入实际接入；按需使用数据访问边界。 |
| 新增或实质修改标题字号计算、订单提交等关键方法 | 方法上方说明功能与目的，非直观的实现说明依据；简单转发可不写功能注释。 |
| 旧页面中把 `PAGE_SIZE` 从 20 改为 50 | 修改相关值并做相称验证；保留同文件内与本次无关的内联请求与组件结构。 |
| 旧 CSS 中修改一个 `padding` 值 | 保留规则块与其他声明顺序；新增样式块才按默认分组组织。 |
| 给内联的用户列表请求增加筛选参数 | 抽离本次请求及协议处理，保留鉴权、缓存、loading/error 与其他无关请求。 |
| 项目已有合理的 `services/users.ts` | 复用现有 API 边界，不另建同职责目录或批量改名。 |
| Next 服务端页面读取数据库 | 保留框架支持的服务端数据边界，不强制改成客户端 Effect 或请求自身 HTTP 接口。 |
| 仅要求审查一个旧组件 | 报告范围内的问题与建议，不自动执行重构。 |
