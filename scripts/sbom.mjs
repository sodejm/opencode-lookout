import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const path = "sbom/cyclonedx.json";
const action = process.argv[2];
if (!["write", "check"].includes(action)) {
  throw new Error("Usage: node scripts/sbom.mjs write|check");
}

// npm generates a fresh UUID and timestamp on each run; they are optional in
// CycloneDX and do not describe the dependency graph.
const result = spawnSync(
  "npm",
  ["sbom", "--sbom-format", "cyclonedx", "--package-lock-only"],
  {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  },
);
if (result.error || result.status !== 0) {
  throw new Error(`npm sbom failed: ${result.error?.message ?? result.stderr}`);
}
const bom = JSON.parse(result.stdout);
if (
  bom.bomFormat !== "CycloneDX" ||
  !Array.isArray(bom.components) ||
  !Array.isArray(bom.dependencies)
) {
  throw new Error("npm did not generate a CycloneDX dependency graph");
}
delete bom.serialNumber;
delete bom.metadata.timestamp;
const expected = `${JSON.stringify(bom, null, 2)}\n`;
if (action === "write") {
  mkdirSync("sbom", { recursive: true });
  writeFileSync(path, expected);
} else if (readFileSync(path, "utf8") !== expected) {
  throw new Error(
    "CycloneDX SBOM differs from the lockfile; run node scripts/sbom.mjs write with npm 12.2.3",
  );
}
