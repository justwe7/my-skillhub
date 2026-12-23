#!/usr/bin/env node

import { stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { transcribeFile } from "./aliyun-asr.mjs";

const skillDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const help = `用法：node transcribe.mjs <本地音频或视频> [选项]

  --json                 输出原文、句子时间戳及任务 ID 的 JSON
  --output PATH          保存到新文件，默认输出到 stdout
  --env PATH             凭据文件，默认 Skill 根目录的 .env
  --model NAME           默认 fun-asr-realtime
  --endpoint URL         覆盖 DASHSCOPE_ASR_ENDPOINT，默认北京共享网关
  --sample-rate HZ       8000 或 16000，默认 16000
  --pcm                  输入已经是对应采样率的 16 位小端单声道 PCM
  --timeout SECONDS      每个等待阶段超时，默认 30 秒
  --help                 显示帮助

普通音视频通过 ffmpeg 解码；--pcm 模式无需 ffmpeg。
在 .env 填写 DASHSCOPE_API_KEY，脚本自动加载；已有环境变量优先。`;

/** 加载 Skill 自己的配置并执行转写，将原文或 JSON 交给调用者。 */
async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean" },
      json: { type: "boolean" },
      pcm: { type: "boolean" },
      output: { type: "string" },
      env: { type: "string" },
      model: { type: "string" },
      endpoint: { type: "string" },
      "sample-rate": { type: "string" },
      timeout: { type: "string" },
    },
  });
  if (values.help) {
    process.stdout.write(`${help}\n`);
    return;
  }
  if (positionals.length !== 1) throw new Error(`请提供一个本地文件路径。\n${help}`);

  const envPath = resolve(values.env ?? resolve(skillDirectory, ".env"));
  try {
    loadEnvFile(envPath);
  } catch (error) {
    if (error.code !== "ENOENT" || values.env) throw error;
  }
  if (!process.env.DASHSCOPE_API_KEY?.trim()) {
    throw new Error(`缺少 DASHSCOPE_API_KEY，请在 ${envPath} 填写，或设置进程环境变量。`);
  }
  const outputPath = values.output ? resolve(values.output) : undefined;
  if (outputPath) {
    try {
      await stat(outputPath);
      throw new Error(`输出文件已存在：${outputPath}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  const controller = new AbortController();
  const cancel = () => controller.abort(new Error("已取消转写"));
  process.once("SIGINT", cancel);
  process.once("SIGTERM", cancel);
  try {
    const result = await transcribeFile({
      audioPath: resolve(positionals[0]),
      apiKey: process.env.DASHSCOPE_API_KEY,
      endpoint: values.endpoint ?? process.env.DASHSCOPE_ASR_ENDPOINT,
      model: values.model,
      sampleRate: Number(values["sample-rate"] ?? 16000),
      rawPcm: values.pcm ?? false,
      timeoutMs: Number(values.timeout ?? 30) * 1000,
      signal: controller.signal,
    });
    const output = `${values.json ? JSON.stringify(result, null, 2) : result.text}\n`;
    if (outputPath) {
      await writeFile(outputPath, output, { flag: "wx" });
      process.stderr.write(`已保存：${outputPath}\n`);
    } else {
      process.stdout.write(output);
    }
  } catch (error) {
    if (controller.signal.aborted) process.exitCode = 130;
    throw error;
  } finally {
    process.removeListener("SIGINT", cancel);
    process.removeListener("SIGTERM", cancel);
  }
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode ||= 1;
});
