# ui-motion-design 演示与参考来源

从 [SKILL.md](SKILL.md) 按问题选读。这里保留移动端转场和 AI 对话案例的原始场景、运动参数与实现思路。迁移到其他界面时，先判断用户在追踪什么，再结合可用空间、输入方式和已有控件选择表现。单独调整文字节奏时可以跳过气泡、状态图形和逐帧数据。

## 离线演示

- [对话动效](assets/chat-motion-lab.html) 可自由搭配 6 种气泡和 5 种打字机效果。切换效果预演当前回复，点「重播对话」看完整过程。点按气泡可复制、重新生成或删除。手机上滑动下方参数区查看更多选项。
- 在「模拟」中设置到达节奏、动态缓冲和自定义回复。用同一段文字切换缓冲，观察停顿与突发。消息仅保留在当前页面，刷新即重置，不连接模型。
- [加载动效](assets/motion-lab.html) 可离线切换 12 种模型和 5 种状态。

## 参考来源

| 来源 | 提炼了什么 | 对应文档 |
| --- | --- | --- |
| 雷电芽衣 [移动端动效文章](https://x.com/ZacharyZhang/status/2127945353873768523) · [作者博客](https://zacharyzhang.com/blog/app-animation) | 通过共享对象、首尾几何和中间帧检查转场。转场时间与力度取自文中的试调示例 | [空间转场](references/spatial-motion.md) · [交互逐帧观察](references/frame-studies.md) |
| Kubai 031 [Agent 加载演示](https://x.com/Kubai087/status/2132639274600222850) · [配套提示词](https://x.com/Kubai087/status/2132646228353851419) | 让同一个指示器响应思考、执行、等待、成功和失败，区分步骤结果和整轮结果 | [状态](references/state-motion.md) · [12 种模型](references/motion-curves.md) · [回合反馈](references/agent-feedback.md) · [逐帧对照](references/agent-frame-studies.md) |
| Kubai 012 [Message Bubbles](https://vibedesign.tips/012-message-bubbles/) · [演示](https://vibedesign.tips/012-message-bubbles/demo?fit=fill) | 用六种材质对照消息收发、连续分组、等待转正文和删除补位，保持读者在会话中的位置 | [消息气泡](references/message-bubbles.md) |
| Kubai 030 [Streaming Text](https://vibedesign.tips/030-streaming-text/) · [演示](https://vibedesign.tips/030-streaming-text/demo?fit=fill) | 分开调节输出速度、显示粒度和五种显现效果，避免网络分块和重复渲染打断阅读 | [流式文字](references/streaming-text.md) |

## 本地资料与证据范围

- [移动转场帧表](references/mobile-motion-frames.csv) 覆盖 15 个媒体位置，共 2,226 帧。第 01 和 15 段相同，去重后 14 段、2,058 帧。
- [Agent 帧表](references/agent-loader-frames.csv) 覆盖两轮任务，共 2,000 帧。
- 012 和 030 根据文章、交互演示与页面提示词整理。参数是试调起点，未对这两个网页做逐帧测量。文档中的异常处理和验收场景供接入项目时验证。
