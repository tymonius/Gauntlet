import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { describe, expect, it } from "vitest";

const DEPLOYED_ENTRYPOINT = "rules-assistant/admin-refinement-worker.js";
const WORKER_RUNTIME_ROOTS = ["rules-assistant/", "packages/rules-arbiter-runtime/"];
const SHARED_ADJUDICATION = ["r13-classification.js", "v071-gate3-c-remediation.js", "v071-answer-verifier.js"];
const read = (path) => readFileSync(path, "utf8");

function rootRuntimeImports(path) {
  const source = read(path);
  const imports = [];
  // Include multiline static imports and exact export-forwarding shims.
  for (const match of source.matchAll(/^\s*(?:import|export)\s+[^;]*?\bfrom\s+["']([^"']+)["']/gm)) {
    const target = match[1];
    if (!target.startsWith(".")) continue;
    const resolved = posix.normalize(posix.join(posix.dirname(path), target));
    if (WORKER_RUNTIME_ROOTS.some(root => resolved.startsWith(root)) && resolved.endsWith(".js")) {
      expect(existsSync(resolved), `${path} imports missing ${resolved}`).toBe(true);
      imports.push(resolved);
    }
  }
  return imports;
}

function reachableRootRuntimeModules() {
  const pending = [DEPLOYED_ENTRYPOINT];
  const seen = new Set();
  while (pending.length) {
    const path = pending.pop();
    if (seen.has(path)) continue;
    seen.add(path);
    pending.push(...rootRuntimeImports(path).filter((dependency) => !seen.has(dependency)));
  }
  return seen;
}

describe("deployed Rules Arbiter root and shared-package runtime source coverage", () => {
  it("traces the real Worker entry through both compatibility fallback branches", () => {
    const files = reachableRootRuntimeModules();
    for (const path of [
      "rules-assistant/worker-entry.js",
      "rules-assistant/worker-v072.js",
      "rules-assistant/worker-v072-candidate.js",
      "rules-assistant/smart-worker.js",
      "rules-assistant/reliable-worker.js",
      "rules-assistant/local-search.js",
      "packages/rules-arbiter-runtime/local-search.js",
      "packages/rules-arbiter-runtime/rules-intelligence.js",
      "packages/rules-arbiter-runtime/rules-openai.js",
      "packages/rules-arbiter-runtime/rules-history.js",
      "packages/rules-arbiter-runtime/rules-persistence.js",
      "packages/rules-arbiter-runtime/rules-plan-enrichment.js",
      "packages/rules-arbiter-runtime/rules-status.js",
      "packages/rules-arbiter-runtime/rules-packets.js",
      "packages/rules-arbiter-runtime/rules-deterministic.js",
      "rules-assistant/source-lookup-review.js",
      "rules-assistant/github-actions-qa-auth.js",
      "rules-assistant/qa-semantic-evaluator.js"
    ]) {
      expect(files.has(path), `${path} must remain traceable from deployed entrypoint`).toBe(true);
    }
    expect(read("rules-assistant/worker-entry.js")).toContain('import smartWorker from "./smart-worker.js"');
    expect(read("rules-assistant/worker-entry.js")).toContain('import reliableWorker from "./reliable-worker.js"');
  });

  it("shares adjudication directly across both v072 Workers and forwards archived v071 imports", () => {
    const current = rootRuntimeImports("rules-assistant/worker-v072.js");
    const candidate = rootRuntimeImports("rules-assistant/worker-v072-candidate.js");
    const archived = rootRuntimeImports("legacy/rules-assistant/v071/worker-v071.js");
    for (const name of SHARED_ADJUDICATION) {
      const implementation = `packages/rules-arbiter-runtime/${name}`;
      const shim = `rules-assistant/${name}`;
      expect(current).toContain(implementation);
      expect(candidate).toContain(implementation);
      expect(archived).toContain(shim);
      expect(read(shim).trim()).toBe(`export * from "../${implementation}";`);
    }
  });

  it("keeps shared runtime modules independent of Worker entrypoints", () => {
    const packageRoot = "packages/rules-arbiter-runtime/";
    for (const name of [...SHARED_ADJUDICATION, "rules-status.js", "rules-history.js", "rules-persistence.js", "local-search.js", "rules-intelligence.js", "rules-packets.js", "rules-deterministic.js", "rules-plan-enrichment.js", "rules-openai.js"]) {
      const source = read(packageRoot + name);
      for (const match of source.matchAll(/^\s*(?:import|export)\s+[^;]*?\bfrom\s+["']([^"']+)["']/gm)) {
        expect(match[1]).toMatch(/^\.\/[^/]+\.js$/);
        expect(existsSync(posix.join(packageRoot, match[1]))).toBe(true);
      }
    }
    expect(read(".github/workflows/rules-arbiter-historical-regression.yml").split("'packages/rules-arbiter-runtime/**'").length - 1).toBe(2);
  });

  it("watches every root and shared-package .js dependency in both independent production workflows", () => {
    const deploy = read(".github/workflows/deploy-rules-arbiter.yml");
    const live = read(".github/workflows/verify-current-live-publication.yml");
    const reachable = reachableRootRuntimeModules();
    expect(deploy).toMatch(/^\s+- "rules-assistant\/\*\.js"$/m);
    expect(deploy).toContain('"packages/rules-arbiter-runtime/**"');
    expect(live).toContain("packages/rules-arbiter-runtime/*.js|");
    expect(live).toContain("      - 'packages/rules-arbiter-runtime/**'");
    expect(deploy).toMatch(/^\s+- "legacy\/rules-assistant\/v071\/\*\*"$/m);
    expect(live).toContain("rules-assistant/*.js|");
    expect(live).toContain("      - 'rules-assistant/**'");
    expect(live).toContain("reason=worker_inputs_changed");
    // Root and package JavaScript scoping cover new shared helpers without listing each name.
    for (const path of reachable) {
      expect(path).toMatch(/^(?:rules-assistant|packages\/rules-arbiter-runtime)\/[^/]+\.js$/);
    }
  });

  it("syntax-checks root modules and runs this regression before deploying", () => {
    const deploy = read(".github/workflows/deploy-rules-arbiter.yml");
    expect(deploy).toContain("for runtime_source in rules-assistant/*.js packages/rules-arbiter-runtime/*.js; do");
    expect(deploy).toContain('node --check "$runtime_source"');
    expect(deploy).toContain("tools/rules-assistant/qa/tests/worker-runtime-trigger-coverage.test.mjs");
    expect(deploy).toContain("Verify production health");
    expect(deploy).toContain("Verify v0.7.2 candidate health and corpus");
    expect(deploy).toContain("Verify frozen v0.7.2 health and corpus");
  });
});
