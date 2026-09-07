# 命名约定

名字应让读者不打开实现也能预测行为和副作用。项目已有稳定词汇优先于本文件的 SHOULD / DEFAULT；只约束本次新增或确需改名的符号，不因修改一个值就重命名现有代码。

## MUST：名字不能误导

- `formatXxx`、`parseXxx`、`normalizeXxx` 表示纯转换，不在内部发请求或修改外部状态。
- `isXxx`、`hasXxx`、`canXxx`、`shouldXxx` 返回布尔语义。
- 新增或调整的名称应符合项目约定的行为语义，不把远端写入伪装成纯读取。已有公开 API、SDK 或服务层明确使用异步 `getXxx` 时保留其契约，不为动词偏好改名。
- 同一概念只保留一个布尔方向，避免 `isVisible` 与 `isHidden` 同时成为状态源。

## SHOULD：动词表达边界

| 前缀 | 预期语义 | 示例 |
| --- | --- | --- |
| `handleXxx` | 组件内部的交互或 DOM 事件处理器 | `handleSubmit` |
| `onXxx` | 从调用方接收的 callback prop | `onConfirm` |
| `fetchXxx` | 明确发起远端读取 | `fetchOrders` |
| `loadXxx` | 含缓存、本地来源或装载过程 | `loadSession` |
| `getXxx` | 同步取得现有值；已有 SDK/公开接口语义优先 | `getSelectedUser` |
| `findXxx` | 按条件查询实体，可包含异步数据访问 | `findUserById` |
| `create/update/removeXxx` | 改变服务端或领域状态 | `updateProfile` |
| `submit/saveXxx` | 提交或持久化 | `saveDraft` |
| `open/close/toggleXxx` | 改变 UI 状态 | `openDialog` |
| `reset/clearXxx` | 恢复初始值或清空 | `resetForm` |
| `useXxx` | React custom Hook 或 Vue composable | `useUserProfile` |

一个项目内不要用 `fetch/load/get` 随机表达同一种远端读取。跟随既有定义；新项目采用上表语义。

## Props、数据与单位

- 数据 prop 用领域名词：`user`、`orders`、`title`。只有真正泛型的组件才使用 `item`、`value`、`data`、`config`。
- 集合使用复数，不使用 `itemList`、`userArr` 之类类型后缀。
- 同一个选择操作按角色命名：对外 callback prop 是 `onSelect`，组件内部处理器是 `handleSelect`，Vue emit 是 `select`；让名称直接表达调用方向。
- 名称携带不可由类型表达的重要单位：`timeoutMs`、`maxWidthPx`、`maxSizeKb`。
- 时间点使用 `createdAt`、`expiresAt`；持续时间使用 `duration` 或明确单位。
- 映射结构把键写进名字：`userById`、`itemsByCategory`。

## 类型与常量

- 类型名使用 PascalCase，不加 `I` 前缀。
- props/callback 等公开类型使用能追溯所有者的名称，如 `UserCardProps`。
- DTO 与领域模型需要区分时使用清楚的边界名，如 `ApiUser` / `User`，不要让同名类型碰运气自动兼容。
- 跨文件、协议级或领域级常量使用 `SCREAMING_SNAKE_CASE`；单个函数内部不可变变量不必机械改成大写。
- 组件文件使用 PascalCase，如 `UserCard.vue` / `UserCard.tsx`；无既有约定时，普通 TS 文件与目录使用 kebab-case，如 `user-profile.ts`。hook/composable 文件与导出同名；框架保留名、Nest 的 `.controller.ts` / `.service.ts` 等角色后缀优先。

## DEFAULT：个人工程偏好

- 布尔名避免双重否定，让 `false` 尽量表示普通默认态。
- 紧密耦合的子组件带父组件前缀，使文件排序后自然聚合。
- 名称从通用到具体排列，如 `SearchInputClearButton`。
- 不要创建 `useUtils`、`useHelper`、`useCommon` 这类包罗万象的 hook/composable 容器。
- store 命名为 `useXxxStore`（技术栈惯例不同时跟随项目）；state 用名词，派生布尔用 `is/has/can`，action 用动词。

避免 `flag`、`temp`、`obj`、`dataList`、`handleClick2` 等无法表达领域含义或生命周期的名称。
