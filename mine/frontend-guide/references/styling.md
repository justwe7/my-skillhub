# 样式约定

优先级始终是：**项目设计 token / 设计系统 → 项目既有方案与单位 → 本文件 DEFAULT**。新样式按规范组织；修改已有属性值时不顺手重排整块样式或迁移 CSS 方案。

## MUST：不破坏现有系统

- 跟随项目的 CSS Modules、scoped CSS、CSS-in-JS、utility CSS 或全局层级，不引入平行方案。
- 项目已有颜色、间距、字号、圆角、阴影和 z-index token 时使用它们，不写等价字面量绕开系统。
- 局部样式不得意外污染全局。穿透、全局选择器和 `!important` 需要明确的边界与理由。
- 动效不能让依赖 reduced motion 的用户失去内容或操作能力；已有动效系统时支持 `prefers-reduced-motion`。
- 响应式布局改动检查本次受影响区域的溢出与断点；仅颜色等不影响布局的修改，不扩展为全断点检查。

## SHOULD：可扫描、可组合

- 有 Stylelint 属性排序规则或排序插件时按配置执行；没有排序配置时采用下方默认分组。
- 选择器保持低耦合。嵌套超过三层是检查组件或命名边界的信号，不是绝对报错条件。
- `:deep()` 只在必须穿透第三方/封装组件时使用，并注明对象与原因。
- z-index 使用项目层级 token。没有体系且出现多个浮层时，建立少量语义层级，不用 `9999/99999` 竞赛。
- 能通过 flex/grid、`minmax()`、`auto-fit`、`clamp()` 或换行自然适应时，少增加离散断点。
- `transition` 指定属性，不使用 `all`。优先动画 `transform` 和 `opacity`；动画布局属性时留意重排成本，有卡顿或明显性能风险时再针对性检查。

## DEFAULT：CSS 属性顺序

同一规则块从布局到外观排列，组内按阅读关联性组织，不要求字母排序：

| 顺序 | 分组         | 常见属性                                                                  |
| ---- | ------------ | ------------------------------------------------------------------------- |
| 1    | 定位与层级   | `position`、`inset/top/right/bottom/left`、`z-index`                      |
| 2    | 布局         | `display`、flex/grid 配置、对齐、`gap`                                    |
| 3    | 尺寸与盒模型 | `box-sizing`、宽高及 min/max、`margin`、`padding`、`overflow`             |
| 4    | 颜色与外观   | `opacity`、`background`、`color`、`border`、`border-radius`、`box-shadow` |
| 5    | 文字         | `font-*`、`line-height`、`text-*`、`white-space`、换行规则                |
| 6    | 交互         | `cursor`、`pointer-events`、`user-select`                                 |
| 7    | 动效         | `transition`、`transform`、`animation`                                    |

```css
.user-card {
  position: relative;
  display: flex;
  gap: var(--space-md);
  padding: var(--space-md);
  width: 10rem;
  height: 7rem;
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

## DEFAULT：避免模板化视觉

没有设计稿、设计系统或品牌规范时，先做主题判断，再采用平面、清晰、克制的 CSS；明确 brief 和既有方案始终优先。

- 用一句话说明用户、任务和主题，从中选择一个视觉重点（颜色、字体、布局或交互），其余区域保持安静。
- 先定少量语义 token：约 4–6 个颜色角色、1–2 个字体职责和主要布局，不临时拼接“高级感”元素。
- UI 图标避免使用 Emoji、Unicode 字符（如 `→`、`✓`、`⚙`）或临时文本代替；优先复用项目已有图标组件。没有既有方案时默认选 Lucide（React 使用 `lucide-react`，Vue 使用 `@lucide/vue`，原生 HTML/CSS 使用 SVG）；需要跨多个图标集时选 Iconify，但固定一个图标集；后台密集界面可选 Tabler Icons（SVG 或 Webfont）。不要为单个图标引入多套库。图标按钮必须有可访问名称，装饰性图标使用 `aria-hidden="true"`。
- 圆角和阴影按组件语义、层级、交互与品牌风格酌情使用；默认减少无意义的重复装饰，避免所有元素都使用大圆角或厚重阴影。普通组件可从小圆角、轻量阴影或无阴影起步，需要表达浮层、悬浮、聚焦或层次时再加强；`9999px` 只用于 pill、头像或圆形图标按钮。
- 不默认添加渐变、光晕、噪点、发光边框、玻璃拟态或大面积透明背景；它们必须服务品牌、状态或信息表达。
- 不把所有内容做成同样的圆角卡片；边框、分隔线、编号、眉标和标签只在表达真实层级、顺序或分类时使用。
- 看到“卡片墙 + 统一阴影 + 全大写眉标 + 中点/箭头元信息”等组合时，先删掉没有语义的装饰。
- 动效优先响应用户操作；非用户触发的动效只保留少量明确的引导，不给每个区块淡入或每张卡片加独立 hover。
- 写代码前问：这套视觉换到另一个行业还能原样使用吗？如果能，重新选择一个与主题相关的视觉轴；完成后检查响应式、焦点、对比度和 reduced motion。

## 常见布局检查

- flex/grid 子项需要截断时检查 `min-width: 0` / `min-height: 0`。
- 长 URL、连续字符和本地化文案需要可换行或受控截断。
- 表格、代码块等固有宽内容在自己的容器内横向滚动，避免让 `body` 溢出。
- 移动端固定底部操作区考虑 safe-area inset。
- 图片或异步媒体预留尺寸，减少布局位移。
