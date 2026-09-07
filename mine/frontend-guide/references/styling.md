# 样式约定

优先级始终是：**项目设计 token / 设计系统 → 项目既有方案与单位 → 本文件 DEFAULT**。新样式按规范组织；修改已有属性值时不顺手重排整块样式或迁移 CSS 方案。

## MUST：不破坏现有系统

- 跟随项目的 CSS Modules、scoped CSS、CSS-in-JS、utility CSS 或全局层级，不引入平行方案。
- 项目已有颜色、间距、字号、圆角、阴影和 z-index token 时使用它们，不写等价字面量绕开系统。
- 局部样式不得意外污染全局。穿透、全局选择器和 `!important` 需要明确的边界与理由。
- 动效不能让依赖 reduced motion 的用户失去内容或操作能力；已有动效系统时支持 `prefers-reduced-motion`。
- 响应式改动至少覆盖内容溢出、窄屏与项目主要断点，不能只在当前截图尺寸成立。

## SHOULD：可扫描、可组合

- 有 Stylelint 属性排序规则或排序插件时按配置执行；没有排序配置时采用下方默认分组。
- 选择器保持低耦合。嵌套超过三层是检查组件或命名边界的信号，不是绝对报错条件。
- `:deep()` 只在必须穿透第三方/封装组件时使用，并注明对象与原因。
- z-index 使用项目层级 token。没有体系且出现多个浮层时，建立少量语义层级，不用 `9999/99999` 竞赛。
- 能通过 flex/grid、`minmax()`、`auto-fit`、`clamp()` 或换行自然适应时，少增加离散断点。
- `transition` 指定属性，不使用 `all`。优先动画 `transform` 和 `opacity`；必须动画布局属性时验证性能，而不是一律禁止。

## DEFAULT：CSS 属性顺序

同一规则块从布局到外观排列，组内按阅读关联性组织，不要求字母排序：

| 顺序 | 分组 | 常见属性 |
| --- | --- | --- |
| 1 | 定位与层级 | `position`、`inset/top/right/bottom/left`、`z-index` |
| 2 | 布局 | `display`、flex/grid 配置、对齐、`gap` |
| 3 | 尺寸与盒模型 | `box-sizing`、宽高及 min/max、`margin`、`padding`、`overflow` |
| 4 | 颜色与外观 | `background`、`color`、`border`、`border-radius`、`box-shadow`、`opacity` |
| 5 | 文字 | `font-*`、`line-height`、`text-*`、`white-space`、换行规则 |
| 6 | 交互 | `cursor`、`pointer-events`、`user-select` |
| 7 | 动效 | `transition`、`transform`、`animation` |

```css
.user-card {
  position: relative;
  display: flex;
  gap: var(--space-md);
  padding: var(--space-md);
  background: var(--color-surface);
  border-radius: var(--radius-md);
  font-size: 1rem;
  cursor: pointer;
  transition: box-shadow 180ms ease;
}
```

新声明插入对应分组；排序须保留回退值、重复属性、简写与长写属性之间的覆盖语义，不为了排序改变效果。示例 token 使用项目已有名称。

## DEFAULT：项目无先例时

- 移动优先，使用 `min-width` 向宽屏增强。
- 字号、间距和圆角优先 `rem` 或 token；边框和不随字号缩放的细节可使用 `px`。项目已统一 `px` 时保持一致。
- 行高使用无单位数值；移动端满屏优先考虑 `dvh`，并按兼容目标提供回退。
- 复用色值先抽语义 token；只出现一次且项目没有 token 体系时，不为形式完整搭建设计系统。
- 常规 UI 过渡以 150–300ms 为起点，根据距离、复杂度和既有动效调整；不要把这个范围当硬限制。
- hover 样式在触摸场景可能粘连时使用 `@media (hover: hover)`。

## 常见布局检查

- flex/grid 子项需要截断时检查 `min-width: 0` / `min-height: 0`。
- 长 URL、连续字符和本地化文案需要可换行或受控截断。
- 表格、代码块等固有宽内容在自己的容器内横向滚动，避免让 `body` 溢出。
- 移动端固定底部操作区考虑 safe-area inset。
- 图片或异步媒体预留尺寸，减少布局位移。
