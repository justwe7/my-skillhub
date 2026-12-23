#!/usr/bin/env node

import { lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(repository, "registry-data.js");
const skillSources = ["fork", "mine"];

function fail(message) {
  throw new Error(message);
}

function yamlScalar(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      fail(`无法解析 frontmatter 字符串：${trimmed}`);
    }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function parseFrontmatter(markdown, skillFile) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") fail(`${skillFile} 缺少 frontmatter`);

  const end = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (end === -1) fail(`${skillFile} 的 frontmatter 未结束`);

  const values = {};
  for (let index = 1; index < end; index += 1) {
    const match = lines[index].match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (!match) continue;

    const [, key, rawValue = ""] = match;
    if (/^[>|][+-]?$/.test(rawValue)) {
      const block = [];
      while (index + 1 < end && !/^[A-Za-z0-9_-]+:/.test(lines[index + 1])) {
        index += 1;
        block.push(lines[index].replace(/^\s{2}/, ""));
      }
      values[key] = block.join(" ");
    } else {
      values[key] = yamlScalar(rawValue);
    }
  }

  const name = String(values.name || "").trim();
  const description = String(values.description || "").replace(/\s+/g, " ").trim();
  if (!name) fail(`${skillFile} 缺少 name`);
  if (!description) fail(`${skillFile} 缺少 description`);
  return { name, description };
}

/** 收集源目录里的 Markdown，供离线查阅；不跟随软链读取仓库外文件。 */
async function readDocuments(directory) {
  const entries = await readdir(path.join(repository, directory), { withFileTypes: true });
  const documents = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".") || ["node_modules", "vendor", "dist"].includes(entry.name)) continue;
    const documentPath = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      documents.push(...await readDocuments(documentPath));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      documents.push({ path: documentPath, markdown: await readFile(path.join(repository, documentPath), "utf8") });
    }
  }
  return documents.sort((left, right) => {
    const priority = (document) => document.path === `${directory}/SKILL.md` ? 0 : 1;
    return priority(left) - priority(right) || left.path.localeCompare(right.path);
  });
}

/** 以个人源文件为准生成条目，同时校验名称和离线查阅内容。 */
async function scanSkills() {
  const skills = [];
  const names = new Set();

  for (const sourceRoot of skillSources) {
    const entries = await readdir(path.join(repository, sourceRoot), { withFileTypes: true });
    for (const entry of entries.filter((item) => item.isDirectory())) {
      const source = `${sourceRoot}/${entry.name}`;
      const skillFile = `${source}/SKILL.md`;
      const absoluteSkillFile = path.join(repository, skillFile);
      const metadata = await lstat(absoluteSkillFile).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (!metadata) continue;
      if (!metadata.isFile()) fail(`${skillFile} 必须是源目录中的普通文件`);

      const skill = parseFrontmatter(await readFile(absoluteSkillFile, "utf8"), skillFile);
      if (skill.name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skill.name)) fail(`Skill 名称不合法：${skill.name}`);
      if (names.has(skill.name)) fail(`Skill 名称重复：${skill.name}`);
      names.add(skill.name);
      const documents = await readDocuments(source);
      if (!documents.some((document) => document.path === skillFile)) fail(`${skillFile} 必须是源目录中的普通文件`);
      skills.push({ ...skill, source, documents });
    }
  }

  return skills.sort((left, right) => left.name.localeCompare(right.name));
}

async function writeAtomic(content) {
  const current = await readFile(outputPath, "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (current === content) return false;

  await mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.${process.pid}.tmp`;
  try {
    await writeFile(temporaryPath, content, "utf8");
    await rename(temporaryPath, outputPath);
  } finally {
    await unlink(temporaryPath).catch(() => {});
  }
  return true;
}

async function main() {
  const skills = await scanSkills();
  const guides = [{ path: "README.md", markdown: await readFile(path.join(repository, "README.md"), "utf8") }];
  const registry = { repository: ".", skills, guides };
  const serialized = JSON.stringify(registry, null, 2)
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const content = `// 此文件由 scripts/build-registry.mjs 自动生成，请勿手工修改。\nglobalThis.SKILL_REGISTRY = ${serialized};\n`;
  const changed = await writeAtomic(content);

  console.log(`registry: ${skills.length} skills, ${skills.reduce((count, skill) => count + skill.documents.length, 0)} documents`);
  console.log(`registry-data.js: ${changed ? "updated" : "unchanged"}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
