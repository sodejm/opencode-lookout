import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const script = resolve("scripts/sbom.mjs");

test("the SBOM check rejects missing, altered, and stale inventories", (t) => {
  const fixture = mkdtempSync(join(tmpdir(), "lookout-sbom-"));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  for (const name of ["package.json", "package-lock.json"])
    copyFileSync(name, join(fixture, name));
  const run = (action) =>
    spawnSync(process.execPath, [script, action], {
      cwd: fixture,
      encoding: "utf8",
    });
  assert.equal(run("check").status, 1, "a missing inventory must fail");
  assert.equal(run("write").status, 0);
  assert.equal(run("check").status, 0, "the generated inventory must pass");
  const sbom = join(fixture, "sbom/cyclonedx.json");
  const original = readFileSync(sbom, "utf8");
  writeFileSync(sbom, original.replace('"CycloneDX"', '"modified"'));
  assert.equal(run("check").status, 1, "an altered inventory must fail");
  writeFileSync(sbom, original);
  const lockPath = join(fixture, "package-lock.json");
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  lock.packages["node_modules/jsonc-parser"].version = "3.3.0";
  writeFileSync(lockPath, JSON.stringify(lock));
  assert.equal(run("check").status, 1, "a changed dependency must fail");
  unlinkSync(sbom);
});
