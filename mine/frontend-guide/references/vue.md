# Vue 专项规则

先确认 Vue 主版本、是否 Nuxt、SFC/JSX、Composition/Options API、Pinia、Vue Router 及编译器版本。Vue 2 或遗留 Options API 区域跟随现状，不因本 Skill 自动迁移到 Vue 3 / Composition API。

## MUST：响应性与单向数据流

- props 只读。通过 emit、受控 prop 或合适的 `defineModel` 协作，不直接修改 props 或其嵌套业务对象。
- 普通 `reactive()` 对象的基本类型属性被解构后会断开响应性；需要解构时使用 `toRef/toRefs`、getter，或保留对象访问。
- 不把普通 `reactive()` 解构规则机械套到 `defineProps()`：[Vue 3.5+ 支持响应式 props 解构](https://vuejs.org/guide/components/props.html#reactive-props-destructure)，跨函数传递时仍需按响应式 API 要求传 getter/ref。以项目 Vue 与编译器版本为准。
- 需要解构 Pinia store 的响应式 state/getter 时使用 `storeToRefs`；直接通过 store 访问仍保留响应性，action 可以直接解构。项目不是 Pinia 时使用其状态库原生模式。
- `computed` 保持纯粹，不发请求、不写其他状态。副作用放在明确的事件、watch 或生命周期边界。
- `v-for` 使用稳定 key；可重排、插入或删除时不使用 index。避免把 `v-if` 和 `v-for` 放在同一元素上造成优先级和作用域问题。
- 当前组件/scope 自行创建并拥有的定时器、监听、订阅、连接和请求，在 dispose / unmount 时清理或失效；共享请求遵循其缓存/查询库的生命周期。
- 模板 ref 和 DOM 只在挂载后使用；状态更新后依赖新 DOM 时使用 `nextTick`，不假设 DOM 同步更新。
- SSR 的用户/请求私有状态不跨请求共享；公共缓存按框架机制管理，不在共享模块顶层直接读取浏览器 API。

## SHOULD：选择正确的响应式工具

- 普通可替换值与大多数状态优先 `ref`；需要围绕同一对象组织字段且不会整体替换时再使用 `reactive`。
- 能从现有状态同步推导的值使用 `computed`，不通过 `watch` 复制成另一份状态。
- `watch` 使用尽可能窄、明确的数据源。深度监听大对象前先确认真实需求与成本。
- 可能重叠的异步 watch/事件处理取消或忽略过期结果，避免晚返回的旧请求覆盖新状态。
- 在 setup 的同步阶段注册依赖当前组件实例/scope 的 composable 与生命周期钩子；不要从任意异步回调里首次调用它们。框架编译器明确支持的上下文例外按项目版本执行。

## 组件、composable 与 Pinia

- 新 Vue 3 SFC 默认 Composition API + `<script setup lang="ts">`；已有 Options API 区域保持一致，除非任务明确要求迁移。
- composable 封装无 UI 输出的状态、派生值、副作用和操作；只做纯转换时使用普通函数。
- composable 接受参数并返回窄、稳定的响应式接口；自己创建的副作用自己清理。
- 多组件共享同一份客户端领域状态时使用项目已有 store；不要用模块级变量模拟 store，尤其在 SSR 中。
- store 不负责具体 UI toast 或路由跳转。它可以返回可判别结果，由应用/页面决定交互。
- 简单页面可以直接调用已有类型化 API 函数，不必为形式完整同时创建 composable 和 store。

## Props、emit 与模板

- `defineProps` / `defineEmits` 的类型声明和运行时声明都合法；只需要 TypeScript 契约时优先类型形式，需要运行时 validator/coercion 时使用运行时形式。
- 项目版本支持且组件 API 本身是双向绑定时才使用 `defineModel`；旧版本沿用已有的 prop/emit 协议。不要为减少一行 emit 把单向数据流改成 v-model；注意带默认值的 model 可能与未初始化父值不同步。
- 模板保持声明性；复杂判断和转换放进命名清楚的 computed/函数。
- 不滥用 `defineExpose` 或父组件实例调用；优先 props、emit、slot 和组合。

## Vue Router

- 未保存内容是否拦截是产品取舍；确认需要时使用路由守卫，并在必要时覆盖关闭标签页场景。
- 导航失败按 Router 版本处理：[Router 4/5 的常规导航中止](https://router.vuejs.org/guide/advanced/navigation-failures.html) 通过 Promise 的返回值区分，[Router 3 的 Promise 接口](https://v3.router.vuejs.org/guide/advanced/navigation-failures.html) 则可能进入拒绝分支。使用该版本的失败分类处理，不用通用 catch 吞掉真实异常。
- 路由级异步加载提供过渡态与错误兜底；返回列表是否刷新或恢复滚动按产品语义处理。

## DEFAULT：无项目先例时

- SFC 顺序：`<script setup lang="ts">` → `<template>` → `<style scoped>`；已有样式方案优先。
- `<script setup>` 内按 import → 类型/常量 → props/emits/model → 外部依赖 → 响应式状态/模板 ref → computed → 事件与动作 → watch/生命周期 → expose 组织；实际初始化依赖优先。
- 状态、派生值、事件和副作用各自聚拢。默认保留 `const props = defineProps<...>()` 并在脚本中用 `props.xxx` 追踪来源；已有合法解构写法保持原状，小修不重排脚本或模板。
- 组件使用 PascalCase、多词名称；唯一应用实例可用 `The` 前缀，紧密子组件使用父组件前缀。
- 模板 ref 使用 `xxxRef`；普通 `ref()` 状态不加 `Ref` 后缀。
- emit 名称在模板中使用 kebab-case，不加 `on` 前缀；现在式表达请求（`close`），过去式表达已经发生（`closed`）。
- 模板属性按结构指令 → `key/ref` → model → 普通 props → 事件组织；属性多时一行一个，保持 `v-bind` 与显式属性的覆盖语义。
- 新 Nuxt 项目偏向显式 import 以提高可追溯性；已有 auto-import 项目保持现状，不为本偏好改配置。

## 示例：组件契约与事件

```vue
<script setup lang="ts">
const props = defineProps<{ userId: string; label: string }>()
const emit = defineEmits<{ (event: 'select', userId: string): void }>()

function handleSelect() {
  emit('select', props.userId)
}
</script>

<template>
  <button type="button" @click="handleSelect">{{ props.label }}</button>
</template>
```

示例聚焦 props 与 emit；状态、watch 和样式按实际需求加入，格式服从项目工具。

## 验证

按 [最小验证原则](../SKILL.md#完成检查) 选择检查。改变模板表达式或 props/emit 类型契约时，使用 `vue-tsc` 或项目等效命令；响应性、watch 或交互行为变化时，只验证相关行为。普通模板文案、注释或纯样式修改不因此运行类型检查与测试。
