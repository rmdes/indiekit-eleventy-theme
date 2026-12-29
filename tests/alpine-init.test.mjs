import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

test("no component is started twice: Alpine calls init() by itself", () => {
  const files = execFileSync("git", ["ls-files", "*.njk"], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(files.filter((file) => /x-init=["']init\(\)/.test(readFileSync(file, "utf8"))), []);
});
