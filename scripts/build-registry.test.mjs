import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";

const generator = new URL("./build-registry.mjs", import.meta.url);

async function fixture(context) {
  const root = await mkdtemp(path.join(os.tmpdir(), "personal-skills-registry-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  await Promise.all(["scripts", "mine/example/references", "fork"].map((directory) => mkdir(path.join(root, directory), { recursive: true })));
  await copyFile(generator, path.join(root, "scripts/build-registry.mjs"));
  await writeFile(path.join(root, "README.md"), "# Maintenance\n\nLocal guide.");
  await writeFile(path.join(root, "mine/example/SKILL.md"), "---\nname: example\ndescription: A personal skill\n---\n# Example\n\n[Reference](references/detail.md)\n");
  await writeFile(path.join(root, "mine/example/references/detail.md"), "# Detail\n\nUnique searchable text.\n");
  return root;
}

function generate(root) {
  return spawnSync(process.execPath, [path.join(root, "scripts/build-registry.mjs")], { encoding: "utf8" });
}

test("indexes Markdown once, ignores hidden files, external symlinks and third-party suites, and is deterministic", async (context) => {
  const root = await fixture(context);
  await mkdir(path.join(root, "mine/example/.private"));
  await writeFile(path.join(root, "mine/example/.private/secret.md"), "not indexed");
  await writeFile(path.join(root, "outside.md"), "not indexed either");
  await symlink(path.join(root, "outside.md"), path.join(root, "mine/example/linked.md"));
  await symlink(path.join(root, "mine/example/references"), path.join(root, "mine/example/linked-folder"));
  await mkdir(path.join(root, "npx/obsolete"), { recursive: true });
  await writeFile(path.join(root, "npx/obsolete/skills-lock.json"), "not even valid JSON");
  const first = generate(root);
  assert.equal(first.status, 0, first.stderr);
  const source = await readFile(path.join(root, "registry-data.js"), "utf8");
  const sandbox = {};
  vm.runInNewContext(source, sandbox);
  const registry = sandbox.SKILL_REGISTRY;
  assert.equal(registry.repository, ".");
  assert.equal(registry.skills.length, 1);
  assert.equal(registry.skills[0].documents.length, 2);
  assert.equal(registry.skills[0].documents[0].path, "mine/example/SKILL.md");
  assert.match(registry.skills[0].documents[1].markdown, /Unique searchable text/);
  assert.equal(registry.guides[0].path, "README.md");
  assert.equal(registry.suites, undefined);
  assert.doesNotMatch(source, /not indexed/);
  const second = generate(root);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /unchanged/);
  assert.equal(await readFile(path.join(root, "registry-data.js"), "utf8"), source);
});

test("rejects duplicate names without replacing a previously valid registry", async (context) => {
  const root = await fixture(context);
  assert.equal(generate(root).status, 0);
  const original = await readFile(path.join(root, "registry-data.js"), "utf8");
  await mkdir(path.join(root, "fork/duplicate"));
  await copyFile(path.join(root, "mine/example/SKILL.md"), path.join(root, "fork/duplicate/SKILL.md"));
  const result = generate(root);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /名称重复/);
  assert.equal(await readFile(path.join(root, "registry-data.js"), "utf8"), original);
});

test("rejects a symlinked entrypoint and unsafe names before producing output", async (context) => {
  const root = await fixture(context);
  await mkdir(path.join(root, "fork/linked"));
  await symlink(path.join(root, "mine/example/SKILL.md"), path.join(root, "fork/linked/SKILL.md"));
  assert.match(generate(root).stderr, /必须是源目录中的普通文件/);
  await rm(path.join(root, "fork/linked"), { recursive: true });
  await writeFile(path.join(root, "mine/example/SKILL.md"), "---\nname: unsafe;command\ndescription: Invalid\n---\n# Invalid\n");
  assert.match(generate(root).stderr, /名称不合法/);
});
