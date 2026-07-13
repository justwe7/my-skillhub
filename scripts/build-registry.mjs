#!/usr/bin/env node

import { access, mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(repository, "registry-data.js");
const skillSources = ["fork", "mine"];

function fail(message) {
  throw new Error(message);
}

async function exists(filePath) {
  try {
    await access(filePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function readJson(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    fail(`无法读取 JSON：${path.relative(repository, filePath)}\n${error.message}`);
  }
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

async function scanSkills() {
  const skills = [];
  const names = new Set();

  for (const sourceRoot of skillSources) {
    const entries = await readdir(path.join(repository, sourceRoot), { withFileTypes: true });
    for (const entry of entries.filter((item) => item.isDirectory())) {
      const source = `${sourceRoot}/${entry.name}`;
      const skillFile = `${source}/SKILL.md`;
      const absoluteSkillFile = path.join(repository, skillFile);
      if (!(await exists(absoluteSkillFile))) continue;

      const skill = parseFrontmatter(await readFile(absoluteSkillFile, "utf8"), skillFile);
      if (names.has(skill.name)) fail(`Skill 名称重复：${skill.name}`);
      names.add(skill.name);
      skills.push({ ...skill, source });
    }
  }

  return skills.sort((left, right) => left.name.localeCompare(right.name));
}

async function scanSuites() {
  const suitesRoot = path.join(repository, "npx");
  const entries = await readdir(suitesRoot, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const suites = [];

  for (const entry of entries.filter((item) => item.isDirectory())) {
    const lockFile = `npx/${entry.name}/skills-lock.json`;
    const absoluteLockFile = path.join(repository, lockFile);
    if (!(await exists(absoluteLockFile))) continue;

    const lock = await readJson(absoluteLockFile);
    const members = Object.keys(lock.skills || {}).sort();
    if (!members.length) fail(`${lockFile} 没有 Skill`);

    const origins = [...new Set(Object.values(lock.skills).map((skill) => skill.source).filter(Boolean))];
    if (origins.length !== 1) fail(`${lockFile} 必须只包含一个套件来源`);

    const source = `npx/${entry.name}/.agents/skills`;
    for (const member of members) {
      const skillFile = `${source}/${member}/SKILL.md`;
      const absoluteSkillFile = path.join(repository, skillFile);
      if (!(await exists(absoluteSkillFile))) fail(`${skillFile} 不存在`);
      const frontmatter = parseFrontmatter(await readFile(absoluteSkillFile, "utf8"), skillFile);
      if (frontmatter.name !== member) {
        fail(`${skillFile} 的 name 应为 ${member}，实际为 ${frontmatter.name}`);
      }
    }

    suites.push({
      name: entry.name,
      description: `${origins[0]} Skill 套件，包含 ${members.length} 个子 Skill。`,
      source,
      members
    });
  }

  return suites.sort((left, right) => left.name.localeCompare(right.name));
}

async function scanProfiles() {
  const profiles = [];
  const ids = new Set();
  const entries = await readdir(path.join(repository, "profiles"), { withFileTypes: true });

  for (const entry of entries.filter((item) => item.isDirectory())) {
    const profileFile = `profiles/${entry.name}/profile.json`;
    const absoluteProfileFile = path.join(repository, profileFile);
    if (!(await exists(absoluteProfileFile))) continue;

    const profile = await readJson(absoluteProfileFile);
    for (const field of ["id", "name", "description"]) {
      if (!profile[field]) fail(`${profileFile} 缺少 ${field}`);
    }
    if (ids.has(profile.id)) fail(`Profile id 重复：${profile.id}`);
    ids.add(profile.id);

    const source = `profiles/${entry.name}/AGENTS.md`;
    if (!(await exists(path.join(repository, source)))) fail(`${source} 不存在`);
    profiles.push({ id: profile.id, name: profile.name, description: profile.description, source });
  }

  return profiles.sort((left, right) => left.name.localeCompare(right.name));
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
  const [skills, suites, profiles] = await Promise.all([scanSkills(), scanSuites(), scanProfiles()]);
  const registry = { repository, skills, suites, profiles };
  const serialized = JSON.stringify(registry, null, 2)
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  const content = `// 此文件由 scripts/build-registry.mjs 自动生成，请勿手工修改。\nglobalThis.SKILL_REGISTRY = ${serialized};\n`;
  const changed = await writeAtomic(content);

  console.log(`registry: ${skills.length} skills, ${suites.length} suites, ${profiles.length} profiles`);
  console.log(`registry-data.js: ${changed ? "updated" : "unchanged"}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
