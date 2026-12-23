import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { WebSocketServer } from "ws";
import { transcribeFile } from "./aliyun-asr.mjs";

const execFileAsync = promisify(execFile);
const fixtureDirectory = await mkdtemp(join(tmpdir(), "aliyun-asr-test-"));
const pcmPath = join(fixtureDirectory, "speech.pcm");
const shortPcmPath = join(fixtureDirectory, "short.pcm");
const pcm = Buffer.alloc(6720, 1);
await writeFile(pcmPath, pcm);
await writeFile(shortPcmPath, pcm.subarray(0, 320));
const baseOptions = { audioPath: shortPcmPath, apiKey: "test-only-key", rawPcm: true };

/** 启动仅监听回环地址的模拟服务，测试结束时关闭全部网络资源。 */
async function startService(t, onConnection) {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await once(server, "listening");
  server.on("connection", onConnection);
  t.after(async () => {
    for (const client of server.clients) client.terminate();
    await new Promise((resolve) => server.close(resolve));
  });
  return `ws://127.0.0.1:${server.address().port}`;
}

/** 为模拟任务发送与该任务 ID 对应的服务端事件。 */
function sendEvent(socket, taskId, event, payload = {}, extraHeader = {}) {
  socket.send(JSON.stringify({ header: { task_id: taskId, event, ...extraHeader }, payload }));
}

test("等待 task-started 后分帧发送，并收齐 finish-task 后的最终结果", { timeout: 3000 }, async (t) => {
  const packets = [];
  let started = false;
  let receivedBeforeReady = false;
  let authorization;
  let run;
  const endpoint = await startService(t, (socket, request) => {
    authorization = request.headers.authorization;
    socket.on("message", (data, binary) => {
      if (binary) {
        receivedBeforeReady ||= !started;
        packets.push(Buffer.from(data));
        return;
      }
      const message = JSON.parse(data);
      const taskId = message.header.task_id;
      if (message.header.action === "run-task") {
        run = message;
        setTimeout(() => {
          started = true;
          sendEvent(socket, taskId, "task-started");
        }, 25);
      } else {
        assert.equal(message.header.action, "finish-task");
        assert.equal(taskId, run.header.task_id);
        const sentence = { sentence_id: 1, begin_time: 0, end_time: 100, text: "你好", sentence_end: true };
        sendEvent(socket, taskId, "result-generated", { output: { sentence: { text: "临时", sentence_end: false } } });
        sendEvent(socket, taskId, "result-generated", { output: { sentence: { ...sentence, heartbeat: true } } });
        sendEvent(socket, taskId, "result-generated", { output: { sentence } });
        sendEvent(socket, taskId, "result-generated", { output: { sentence } });
        setTimeout(() => {
          sendEvent(socket, taskId, "result-generated", { output: { sentence: { ...sentence, sentence_id: 2, begin_time: 100, end_time: 200 } } });
          sendEvent(socket, taskId, "task-finished");
        }, 15);
      }
    });
  });
  const result = await transcribeFile({ ...baseOptions, audioPath: pcmPath, endpoint });
  assert.equal(authorization, "Bearer test-only-key");
  assert.equal(receivedBeforeReady, false);
  assert.deepEqual(run.payload.parameters, { format: "pcm", sample_rate: 16000 });
  assert.equal(run.payload.model, "fun-asr-realtime");
  assert.deepEqual(packets.map((packet) => packet.length), [3200, 3200, 320]);
  assert.deepEqual(Buffer.concat(packets), pcm);
  assert.equal(result.text, "你好\n你好");
  assert.deepEqual(result.sentences.map((sentence) => sentence.id), [1, 2]);
  assert.equal(result.sentences[1].endMs, 200);
});

test("缺 Key、无效采样率和不完整 PCM 在建立连接前被拒绝", async () => {
  await assert.rejects(transcribeFile({ ...baseOptions, apiKey: "" }), /DASHSCOPE_API_KEY/);
  await assert.rejects(transcribeFile({ ...baseOptions, sampleRate: 123 }), /sampleRate/);
  const oddPcmPath = join(fixtureDirectory, "odd.pcm");
  await writeFile(oddPcmPath, Buffer.alloc(3));
  await assert.rejects(transcribeFile({ ...baseOptions, audioPath: oddPcmPath }), /16 位样本/);
});

test("task-failed 返回错误码和任务 ID", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data) => {
      const message = JSON.parse(data);
      sendEvent(socket, message.header.task_id, "task-failed", {}, { error_code: "MODEL_NOT_FOUND", error_message: "model unavailable" });
    });
  });
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint }), /MODEL_NOT_FOUND.*taskId=/);
});

test("服务错误中回显的凭据值会被遮盖", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data) => {
      sendEvent(socket, JSON.parse(data).header.task_id, "task-failed", {}, { error_message: "invalid test-only-key" });
    });
  });
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint }), (error) => {
    assert.match(error.message, /\[redacted\]/);
    assert.equal(error.message.includes(baseOptions.apiKey), false);
    return true;
  });
});

test("HTTP 401 握手失败不会被当作成功或无限等待", { timeout: 2000 }, async (t) => {
  const server = createServer((_request, response) => response.writeHead(401).end());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint: `ws://127.0.0.1:${server.address().port}` }), /HTTP 401/);
});

test("服务提前结束任务时返回错误", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data) => sendEvent(socket, JSON.parse(data).header.task_id, "task-finished"));
  });
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint }), /音频发送完毕前结束/);
});

test("等待任务启动有有限超时", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, () => {});
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint, timeoutMs: 100 }), /启动任务.*超时/);
});

test("结束输入后等待最终结果也有有限超时", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data, binary) => {
      if (binary) return;
      const message = JSON.parse(data);
      if (message.header.action === "run-task") sendEvent(socket, message.header.task_id, "task-started");
    });
  });
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint, timeoutMs: 100 }), /等待最终结果.*超时/);
});

test("中途断开不会将部分结果作为完整成功返回", { timeout: 2000 }, async (t) => {
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data, binary) => {
      if (binary) return socket.close();
      const message = JSON.parse(data);
      sendEvent(socket, message.header.task_id, "task-started");
    });
  });
  await assert.rejects(transcribeFile({ ...baseOptions, endpoint }), /任务完成前断开/);
});

test("调用方取消会终止发送和会话", { timeout: 2000 }, async (t) => {
  const controller = new AbortController();
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data, binary) => {
      if (binary) return controller.abort(new Error("test cancellation"));
      sendEvent(socket, JSON.parse(data).header.task_id, "task-started");
    });
  });
  await assert.rejects(transcribeFile({ ...baseOptions, audioPath: pcmPath, endpoint, signal: controller.signal }), /test cancellation/);
});

const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
test("ffmpeg 将双声道 8 kHz WAV 实际转换为单声道 16 kHz PCM", { timeout: 5000, skip: !hasFfmpeg }, async (t) => {
  const wavPath = join(fixtureDirectory, "stereo.wav");
  await execFileAsync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=440:sample_rate=8000", "-t", "0.05", "-ac", "2", wavPath]);
  const packets = [];
  const endpoint = await startService(t, (socket) => {
    socket.on("message", (data, binary) => {
      if (binary) return packets.push(Buffer.from(data));
      const message = JSON.parse(data);
      sendEvent(socket, message.header.task_id, message.header.action === "run-task" ? "task-started" : "task-finished");
    });
  });
  const result = await transcribeFile({ ...baseOptions, audioPath: wavPath, rawPcm: false, endpoint });
  assert.equal(Buffer.concat(packets).length, 1600);
  assert.equal(result.text, "");
});

test("无效媒体在发起云任务前失败", { timeout: 3000, skip: !hasFfmpeg }, async () => {
  const invalidPath = join(fixtureDirectory, "invalid.wav");
  await writeFile(invalidPath, "invalid media");
  await assert.rejects(transcribeFile({ ...baseOptions, audioPath: invalidPath, rawPcm: false }), /音频解码失败/);
});

test("CLI 加载指定配置并保持进程环境优先，JSON 输出可解析", { timeout: 3000 }, async (t) => {
  const configPath = join(fixtureDirectory, "config.txt");
  await writeFile(configPath, "DASHSCOPE_API_KEY=file-test-key\n");
  let authorization;
  const endpoint = await startService(t, (socket, request) => {
    authorization = request.headers.authorization;
    socket.on("message", (data, binary) => {
      if (binary) return;
      const message = JSON.parse(data);
      sendEvent(socket, message.header.task_id, message.header.action === "run-task" ? "task-started" : "task-finished");
    });
  });
  const commandArguments = [fileURLToPath(new URL("./transcribe.mjs", import.meta.url)), shortPcmPath, "--pcm", "--json", "--env", configPath, "--endpoint", endpoint];
  const fileEnv = { ...process.env };
  delete fileEnv.DASHSCOPE_API_KEY;
  const fromFile = await execFileAsync(process.execPath, commandArguments, { env: fileEnv });
  assert.equal(authorization, "Bearer file-test-key");
  assert.equal(JSON.parse(fromFile.stdout).sampleRate, 16000);

  const { stdout } = await execFileAsync(process.execPath, commandArguments, {
    env: { ...process.env, DASHSCOPE_API_KEY: "process-test-key" },
  });
  assert.equal(authorization, "Bearer process-test-key");
  assert.equal(JSON.parse(stdout).model, "fun-asr-realtime");

  const outputPath = join(fixtureDirectory, "existing.txt");
  await writeFile(outputPath, "keep this file");
  await assert.rejects(execFileAsync(process.execPath, [fileURLToPath(new URL("./transcribe.mjs", import.meta.url)), shortPcmPath, "--output", outputPath], {
    env: { ...process.env, DASHSCOPE_API_KEY: "process-test-key" },
  }), /输出文件已存在/);
  assert.equal(await readFile(outputPath, "utf8"), "keep this file");
});
