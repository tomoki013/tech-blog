// Zero dependencies. Only detect obvious accidental additions. No secret value or diff in the log.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { commit, guard } from "./contract.mjs";

const delta = process.env.GITHUB_EVENT_PATH;
const pr = delta && JSON.parse(readFileSync(delta)).pull_request;
const base = pr?.base?.sha ?? process.argv[2],
  head = pr?.head?.sha ?? process.argv[3];
guard(commit(base) && commit(head) && base !== head, "NO_PR_RANGE");
const run = (...a) =>
  execFileSync("git", a, {
    encoding: "utf8",
    timeout: 10000,
    maxBuffer: 10000000,
    stdio: ["ignore", "pipe", "pipe"],
  });
if (pr)
  guard(
    process.env.GITHUB_EVENT_NAME === "pull_request" &&
      run("rev-parse", "HEAD").trim() === process.env.GITHUB_SHA &&
      run("rev-list", "--parents", "-n", "1", "HEAD").trim() ===
        [process.env.GITHUB_SHA, base, head].join(" "),
    "SHA_DRIFT",
  );
const diff = run(
  "diff",
  "--no-ext-diff",
  "--no-textconv",
  "--no-color",
  "--unified=0",
  base,
  pr ? "HEAD" : head,
);
guard(diff.length > 0 && !/^Binary files .* differ$/m.test(diff), "BINARY_OR_EMPTY_REVIEW");
const deny =
  /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{45,}|AKIA[A-Z0-9]{16}|(?:secret|password|api[_-]?key|token)\s*[:=]\s*["'][A-Za-z0-9._/+=-]{22,}["'])/i;
guard(
  !diff
    .split("\n")
    .some((l) => l.startsWith("+") && !l.startsWith("+++ ") && deny.test(l.slice(1))),
  "SENSITIVE_ADDITION_REVIEW",
);
console.log("Basic added-text signature scan completed");
