import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { resolveDevServerHost } from "./dev-server-host.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("dev server binds loopback unless the wildcard is explicit", () => {
  assert.equal(resolveDevServerHost({}), "127.0.0.1");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "" }), "127.0.0.1");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "   " }), "127.0.0.1");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "localhost" }), "127.0.0.1");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "192.168.1.5" }), "127.0.0.1");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "0.0.0.0" }), "0.0.0.0");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: " 0.0.0.0 " }), "0.0.0.0");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "true" }), "0.0.0.0");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "TRUE" }), "0.0.0.0");
  assert.equal(resolveDevServerHost({ DEV_SERVER_HOST: "::" }), "::");
});

test("npm run dev no longer hardcodes a wildcard host", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.scripts.dev.includes("0.0.0.0"), false);
  assert.equal(pkg.scripts.dev.includes("--host"), false);
  const viteConfig = readFileSync(join(ROOT, "vite.config.ts"), "utf8");
  assert.match(viteConfig, /resolveDevServerHost\(/);
  assert.doesNotMatch(viteConfig, /host:\s*["']0\.0\.0\.0["']/);
});
