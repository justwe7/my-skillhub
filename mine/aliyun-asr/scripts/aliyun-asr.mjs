import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import WebSocket from "ws";

/** 将本地音频分帧发送到百炼 ASR，等待任务结束后返回最终句子；失败时取消音频读取。 */
export async function transcribeFile({
  audioPath,
  apiKey,
  endpoint = "wss://dashscope.aliyuncs.com/api-ws/v1/inference",
  model = "fun-asr-realtime",
  sampleRate = 16000,
  rawPcm = false,
  timeoutMs = 30000,
  signal,
}) {
  if (!apiKey?.trim()) throw new Error("缺少 DASHSCOPE_API_KEY");
  if (![8000, 16000].includes(sampleRate)) throw new Error("sampleRate 只支持 8000 或 16000");
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error("timeoutMs 必须大于 0");
  const file = await stat(audioPath);
  if (!file.isFile() || file.size === 0) throw new Error("音频必须是非空的本地文件");
  if (rawPcm && file.size % 2 !== 0) throw new Error("PCM 字节数必须是 2 的倍数（16 位样本）");
  signal?.throwIfAborted();

  const controller = new AbortController();
  const taskSignal = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
  const frames = readPcmFrames(audioPath, { rawPcm, sampleRate, signal: taskSignal });
  const taskId = randomUUID();
  const sentences = new Map();
  let socket;
  let sender;
  let timer;
  let abortListener;
  let phase = "starting";
  let settled = false;

  try {
    // 在建立付费任务前确认输入可解码，且确有音频样本。
    const first = await frames.next();
    if (first.done) throw new Error("文件中没有可识别的音频流");
    taskSignal.throwIfAborted();
    socket = new WebSocket(endpoint, {
      headers: { Authorization: `Bearer ${apiKey.trim()}` },
      handshakeTimeout: timeoutMs,
      perMessageDeflate: false,
      closeTimeout: 1000,
    });

    return await new Promise((resolve, reject) => {
      const fail = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        controller.abort(error);
        socket.terminate();
        reject(new Error(String(error?.message ?? error).replaceAll(apiKey.trim(), "[redacted]")));
      };
      const armTimeout = (stage) => {
        clearTimeout(timer);
        timer = setTimeout(() => fail(new Error(`${stage}超时（taskId=${taskId}）`)), timeoutMs);
      };
      const send = (data) => new Promise((sent, failed) => {
        socket.send(data, (error) => error ? failed(error) : sent());
      });
      const streamAudio = async () => {
        let frame = first;
        while (!frame.done) {
          taskSignal.throwIfAborted();
          armTimeout("音频传输");
          await send(frame.value);
          await delay(frame.value.length / (sampleRate * 2) * 1000, undefined, { signal: taskSignal });
          frame = await frames.next();
        }
        phase = "finishing";
        armTimeout("等待最终结果");
        await send(JSON.stringify({
          header: { action: "finish-task", task_id: taskId, streaming: "duplex" },
          payload: { input: {} },
        }));
      };

      abortListener = () => fail(taskSignal.reason ?? new Error("已取消转写"));
      taskSignal.addEventListener("abort", abortListener, { once: true });
      armTimeout("连接或启动任务");
      socket.on("error", fail);
      socket.on("unexpected-response", (_request, response) => {
        response.resume();
        fail(new Error(`ASR 握手失败：HTTP ${response.statusCode}（taskId=${taskId}）`));
      });
      socket.on("close", (code) => {
        if (!settled) fail(new Error(`ASR 在任务完成前断开：${code}（taskId=${taskId}）`));
      });
      socket.on("open", () => {
        send(JSON.stringify({
          header: { action: "run-task", task_id: taskId, streaming: "duplex" },
          payload: {
            task_group: "audio",
            task: "asr",
            function: "recognition",
            model,
            parameters: { format: "pcm", sample_rate: sampleRate },
            input: {},
          },
        })).catch(fail);
      });
      socket.on("message", (data, isBinary) => {
        if (settled) return;
        let event;
        try {
          if (isBinary) throw new Error("ASR 返回了非预期的二进制事件");
          event = JSON.parse(data.toString());
        } catch {
          fail(new Error(`ASR 返回了无效事件（taskId=${taskId}）`));
          return;
        }
        if (event?.header?.task_id !== taskId) return;
        switch (event.header.event) {
          case "task-started":
            if (phase !== "starting") return;
            phase = "sending";
            sender = streamAudio().catch(fail);
            break;
          case "result-generated": {
            const sentence = event.payload?.output?.sentence;
            if (sentence?.sentence_end !== true || sentence.heartbeat || typeof sentence.text !== "string") return;
            const id = sentence.sentence_id ?? sentence.begin_time ?? sentences.size;
            sentences.set(id, {
              id,
              startMs: sentence.begin_time ?? null,
              endMs: sentence.end_time ?? null,
              text: sentence.text,
            });
            break;
          }
          case "task-failed":
            fail(new Error(`ASR ${event.header.error_code ?? "任务失败"}：${event.header.error_message ?? "无详情"}（taskId=${taskId}）`));
            break;
          case "task-finished":
            if (phase !== "finishing") {
              fail(new Error(`ASR 在音频发送完毕前结束任务（taskId=${taskId}）`));
              return;
            }
            settled = true;
            clearTimeout(timer);
            socket.close();
            resolve({
              text: [...sentences.values()].map((sentence) => sentence.text).join("\n"),
              sentences: [...sentences.values()],
              taskId,
              model,
              sampleRate,
            });
            break;
        }
      });
      if (taskSignal.aborted) abortListener();
    });
  } finally {
    clearTimeout(timer);
    if (abortListener) taskSignal.removeEventListener("abort", abortListener);
    controller.abort();
    if (socket?.readyState === WebSocket.CONNECTING || socket?.readyState === WebSocket.OPEN) socket.terminate();
    await sender;
    await frames.return();
  }
}

/** 解码为 16 位小端单声道 PCM，并按 100 ms 切帧；用流限制长录音的内存占用。 */
async function* readPcmFrames(audioPath, { rawPcm, sampleRate, signal }) {
  const frameBytes = sampleRate / 10 * 2;
  let decoder;
  let decoderDone;
  let source;
  if (rawPcm) {
    source = createReadStream(audioPath, { highWaterMark: frameBytes, signal });
  } else {
    decoder = spawn("ffmpeg", [
      "-nostdin", "-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,pipe", "-i", audioPath,
      "-vn", "-ac", "1", "-ar", String(sampleRate), "-f", "s16le", "pipe:1",
    ], { stdio: ["ignore", "pipe", "pipe"], signal });
    let diagnostic = "";
    decoder.stderr.on("data", (chunk) => { diagnostic = (diagnostic + chunk.toString()).slice(-4096); });
    decoderDone = new Promise((resolve, reject) => {
      decoder.once("error", (error) => reject(error.code === "ENOENT"
        ? new Error("未找到 ffmpeg；请安装 ffmpeg，或使用 --pcm 输入原始 PCM")
        : error));
      decoder.once("close", (code) => code === 0 ? resolve() : reject(new Error(`音频解码失败：${diagnostic.trim() || code}`)));
    });
    // 解码器可能先于 stdout 消费结束失败，延后到读取完毕时交付该错误。
    decoderDone.catch(() => {});
    source = decoder.stdout;
  }

  try {
    let pending = Buffer.alloc(0);
    for await (const chunk of source) {
      pending = Buffer.concat([pending, chunk]);
      while (pending.length >= frameBytes) {
        yield pending.subarray(0, frameBytes);
        pending = pending.subarray(frameBytes);
      }
    }
    await decoderDone;
    if (pending.length % 2 !== 0) throw new Error("PCM 数据包含不完整的 16 位样本");
    if (pending.length > 0) yield pending;
  } finally {
    source.destroy();
    if (decoder && decoder.exitCode === null) decoder.kill();
    await decoderDone?.catch(() => {});
  }
}
