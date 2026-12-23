---
name: aliyun-asr
description: >-
  使用阿里云百炼 ASR 将本地音频或视频中的语音转成文字。用户提供录音、语音消息、
  音视频文件要求转写、语音转文字或 ASR 时使用；通过随 Skill 附带的独立 Node.js
  脚本完成，可输出原文和带句子时间戳的 JSON。
---

# 阿里云 ASR

接收本地文件路径，调用阿里云 Fun-ASR-Realtime，返回转写原文。所有脚本和依赖都位于本 Skill 目录，调用时使用绝对路径。

## 工作流程

1. 确定用户要转写的文件；路径不清楚时先定位文件，缺少文件时再询问。音频会发送到阿里云进行识别。
2. 确认 Node.js 22+ 可用。普通音视频需要 ffmpeg；原始 PCM 可直接读取。缺少 ffmpeg 时说明原因，按用户的安装授权处理。
3. 若本 Skill 的 `node_modules/ws` 尚未安装，在 Skill 目录执行 `npm ci --ignore-scripts --no-audit --no-fund`。
4. 调用 `scripts/transcribe.mjs`。通常使用 `--json` 取得原文、句子时间戳与任务 ID，再按用户要求展示原文、摘要或结构化信息。
5. 识别失败时报告具体错误；缺 Key 时仅提示变量名和配置位置。转写原文与后续摘要分开表达，不用猜测填补识别缺失。

## 凭据

用户在本 Skill 根目录的 `.env` 填写 `DASHSCOPE_API_KEY`，可参照 `.env.example`。脚本自动加载该文件，已有进程环境变量优先；`--env /absolute/path` 可指定其他配置文件。Agent 无需展示或读取密钥值。

## 调用

将 `<skill-dir>` 替换为本 `SKILL.md` 所在目录，文件路径作为单独参数传入并正确引用。

```bash
node "<skill-dir>/scripts/transcribe.mjs" "/absolute/path/recording.m4a" --json
```

默认用 ffmpeg 从音频或视频中提取单声道 16 kHz、16 位小端 PCM；按约 100 ms 分帧实时发送，因此转写耗时通常至少接近音频时长。支持 ffmpeg 能解码的格式，例如 WAV、MP3、M4A、FLAC、MP4。

```bash
# 原始 PCM 必须已是指定采样率、16 位小端、单声道；此模式无需 ffmpeg
node "<skill-dir>/scripts/transcribe.mjs" "/absolute/path/audio.pcm" --pcm --sample-rate 16000 --json

# 用户要求保存时再指定输出路径；已有文件不会被覆盖
node "<skill-dir>/scripts/transcribe.mjs" "/absolute/path/recording.wav" --output "/absolute/path/transcript.txt"
```

可选参数、地域端点和 Node 函数调用见 [调用与协议](references/protocol.md)，只有需要这些能力或排查服务错误时再读取。普通转写直接运行脚本。

