// This file is exported verbatim with a project-scoped contract. No server or PR-supplied shell.

import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function guard(ok, reason) {
  if (!ok) throw new Error(reason);
}
export const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const commit = (s) => typeof s === "string" && /^[0-9a-f]{40}$/.test(s) && !/^0+$/.test(s);
export function file(dir, relative) {
  const root = realpathSync(dir);
  const name = resolve(root, relative);
  guard(
    name.startsWith(root + "/") && lstatSync(name).isFile() && realpathSync(name) === name,
    "PATH",
  );
  return readFileSync(name);
}
export function git(dir, ...args) {
  const res = spawnSync("git", ["-C", dir, ...args], {
    encoding: "utf8",
    timeout: 15000,
    maxBuffer: 5000000,
    env: {
      LANG: "C",
      PATH: process.env.PATH,
      GIT_CONFIG_GLOBAL: "/dev/null",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_OPTIONAL_LOCKS: "0",
      GIT_TERMINAL_PROMPT: "0",
    },
  });
  guard(res.status === 0, "GIT_" + args[0]);
  return res.stdout.trimEnd();
}
export function fields(entry, doc) {
  guard(
    doc?.version === 1 &&
      entry.name === doc.project?.name &&
      entry.branch === doc.repository?.default_branch &&
      doc.project.type === entry.type &&
      doc.project.owner === entry.owner,
    "MANIFEST_ID",
  );
  const list = doc.checks?.required;
  guard(
    Array.isArray(list) &&
      list.length > 0 &&
      new Set(list).size === list.length &&
      entry.required.length === list.length &&
      entry.required.every((x) => list.includes(x)),
    "REQUIRED_SET",
  );
  guard(!entry.service || doc.production?.enabled === true, "LIVE_DECLARATION");
}
export function verify(dir, contract) {
  guard(
    contract?.version === 1 &&
      contract.job &&
      Array.isArray(contract.steps) &&
      contract.controls &&
      Object.keys(contract.controls).length >= 3,
    "INCOMPLETE_BINDING",
  );
  const raw = file(dir, ".tomokichi/project.yml");
  for (const [name, hash] of Object.entries(contract.controls))
    guard(sha(file(dir, name)) === hash, "CONTROL_DRIFT:" + name);
  guard(sha(raw) === contract.controls[".tomokichi/project.yml"], "MANIFEST_HASH");
  fields(contract, JSON.parse(raw));
  return {
    repo: contract.repo,
    release: contract.release,
    expected: contract.required,
    authority: false,
  };
}
export function evidence(steps, items) {
  guard(
    steps?.length > 0 && new Set(steps).size === steps.length && Array.isArray(items),
    "NO_CHECKS",
  );
  for (const item of steps) {
    const found = items.filter((x) => x.name === item);
    guard(
      found.length === 1 && found[0].status === "completed" && found[0].conclusion === "success",
      "MISSING_FAILED_SKIPPED_OR_REPEATED:" + item,
    );
  }
}
export function range(dir, base, head, merge) {
  guard([base, head, merge].every(commit) && base !== head, "MISSING_SHA");
  const parents = git(dir, "rev-list", "--parents", "-n", "1", merge).split(" ");
  guard(parents.join(" ") === [merge, base, head].join(" "), "MERGE_DRIFT");
  guard(git(dir, "rev-parse", "HEAD") === merge, "WRONG_MERGE");
  git(dir, "diff", "--check", base, merge);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const pr = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")).pull_request;
    const dir = process.cwd(),
      c = JSON.parse(file(dir, ".tomokichi/baseline.json"));
    guard(
      process.env.GITHUB_EVENT_NAME === "pull_request" &&
        pr?.base.repo.full_name === c.repo &&
        String(pr.base.repo.id) === String(c.githubId) &&
        pr.base.ref === c.branch &&
        process.env.GITHUB_REPOSITORY === c.repo,
      "PR_OR_TARGET",
    );
    range(dir, pr.base.sha, pr.head.sha, process.env.GITHUB_SHA);
    console.log(JSON.stringify(verify(dir, c)));
  } catch (err) {
    console.error("HOLD", err.message);
    process.exitCode = 1;
  }
}
