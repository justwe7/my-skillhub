# React 专项规则

先确认 React 版本与 runtime：纯 Vite SPA、React Router framework/data mode、Next.js、Remix 或其他方案；同时确认是否使用 Server Components、React Compiler、服务端状态库和现有表单/路由机制。不要把 SPA 的 `useEffect` 取数模式强加给框架应用。

## MUST：React 正确性

- 客户端组件与普通 Hooks 的渲染保持纯粹，不在渲染函数中直接发起裸请求、修改 DOM 或外部状态。框架支持的 [Server Components](https://react.dev/reference/rsc/server-components)、loader 与缓存取数按服务端边界执行；渲染时不进行业务写操作。
- props、state、Context 值和传给 Hook 的参数视为不可变快照。通过 setter/dispatch 创建新值，不原地修改。
- `useState`、`useEffect` 等 Hooks 只在函数组件或 custom Hook 顶层调用，不放进条件、循环、事件处理器或普通函数。特殊的 [`use` API](https://react.dev/reference/react/use) 可在组件/Hook 内的条件与循环中调用，但不能放进 `try/catch`。
- Effect 的依赖必须反映其读取的响应式值。不要通过禁用 Hooks lint 或伪造依赖数组维持过期闭包。
- Effect 自行建立并拥有的订阅、监听、timer、observer、连接和请求有 cleanup/失效逻辑；共享请求遵循所属缓存/查询库的生命周期。代码应能承受开发模式下的重复 setup/cleanup。
- 下一状态依赖上一状态时使用函数式更新或 reducer，避免批处理与闭包导致丢更新。
- 列表使用稳定业务 key；可重排、插入或删除时不使用 index。不要用随机值生成 key。
- input 在一次挂载期间保持 controlled 或 uncontrolled，不在两者之间切换。
- SSR/水合首屏输出保持确定性。浏览器专用值放在客户端边界或 effect/event 中，不让 server/client 初始 markup 无意分叉。

## SHOULD：先不用 Effect

Effect 用于把 React 与外部系统同步，不是通用流程编排器：

- 能由 props/state 推导的值在 render 中计算，不复制到 state 后用 Effect 同步。
- 用户动作引发的请求、toast、导航和写操作放在对应事件处理器或框架 action 中，不通过“某状态变化了”的 Effect 猜测事件。
- 需要重置一整棵子树状态时，优先用表达实体身份的 key；不要先写 Effect 逐项清空。
- 数据加载优先使用当前框架 loader/server function/cache 或项目已有 query 库；只有当前架构确实需要客户端同步时才在 Effect 中 fetch。

当一个 Effect 很难写全依赖时，先重新划分事件、派生值和外部同步边界，而不是与 `exhaustive-deps` 对抗。

## 状态、组件与 Hooks

- 状态保持最小且无重复：存稳定标识和用户输入，能推导的对象与布尔值现场计算。
- 状态留在最近的所有者；只有多个远距子树真正共享时才提升或使用 Context/store。
- Context 用于广泛需要且变化语义明确的数据，不作为默认全局状态仓库。高频独立更新按项目既有 selector/store 方案处理。
- 多字段由同一事件共同转换、状态迁移复杂或非法组合较多时使用 reducer/状态机，不堆相互关联的 setter。
- custom Hook 封装可复用行为和外部同步，不只是给几行代码换文件。纯转换继续使用普通函数。
- 不在组件函数内部定义需要稳定身份的子组件；它会在每次 render 产生新组件类型并重置其 state。将组件提升到模块作用域或使用组合。
- 组件 API 开始堆布尔开关时，优先 children、slot-like props、具名子组件或职责拆分。

## Memoization 与 refs

- `useMemo` / `useCallback` 是性能与引用稳定工具，不是默认代码风格，也不是正确性保证。
- 只有计算成本、memoized 子组件、Effect/外部 API 的稳定引用等证据需要时才手动 memoize；项目启用 React Compiler 时遵循其配置和 lint，不重复“优化一切”。
- `useRef` 保存不参与渲染的数据或命令式句柄；用户能看到且变化应触发 UI 的值放 state。
- 不在 render 中读写会影响输出的 ref.current。命令式 DOM 操作限制在 ref/effect/event 边界。

## Next.js 与其他 React runtime

- 尊重 server/client、loader/action 和 route module 边界。不要把已有服务端取数退化为客户端 `useEffect`。
- `use client` 边界保持在确需状态、事件或浏览器 API 的最小交互子树；跨 server/client 传递项目支持的可序列化数据。
- 导航、错误边界、pending UI 和数据失效使用 runtime 现有机制，不再搭一套并行全局方案。
- runtime 版本差异以仓库依赖和官方 API 为准；不要仅凭“React 项目”假设 Next.js 特性存在。

## DEFAULT：组件代码顺序

- 函数组件内部按 props 解构 → Context/路由等依赖 → state/ref → 派生值 → 事件处理器 → Effect 等外部同步 → JSX 返回组织；初始化依赖与 Hooks 调用规则优先。
- JSX 负责呈现与绑定，复杂分支先提取有语义的变量、函数或职责独立的子组件。新增属性按 `key/ref` → 数据/状态 → 回调组织，保持 spread 与显式属性的覆盖顺序。
- 这是新增或明确整理组件时的默认布局；小修不为了顺序重排已有 Hooks、Effect 或整份文件。

## DEFAULT：无项目先例时

- 使用函数组件与 TSX；小型 Props 类型与组件就近定义。未选样式方案时，局部样式使用同名 `Component.module.css`。
- 公开 custom Hook 返回窄、稳定且有语义的对象或 tuple，不暴露内部库实例。

## 示例：组件契约与事件

```tsx
interface UserSelectButtonProps {
  userId: string
  label: string
  onSelect: (userId: string) => void
}

export function UserSelectButton({ userId, label, onSelect }: UserSelectButtonProps) {
  function handleSelect() {
    onSelect(userId)
  }

  return <button type="button" onClick={handleSelect}>{label}</button>
}
```

示例聚焦 Props 与事件；状态、Effect 和样式按实际需求加入，格式服从项目工具。

## 验证

按 [最小验证原则](../SKILL.md#完成检查) 选择检查。改变 props/Hook 类型契约时做类型检查；改变 Hook 调用结构或 Effect 依赖时使用项目已有 Hooks lint；状态或交互变化只验证相关行为。构建配置或 SSR/Server Components 边界变化时，选择相应构建或集成检查。普通文案、注释或纯样式修改不因此执行上述检查。
