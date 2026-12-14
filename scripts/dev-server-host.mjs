/**
 * Bind address for the Vite dev server.
 *
 * Loopback unless the process explicitly opts into a wildcard. GHSA-p4f5-76q4-ffq7
 * (CVE-2026-140097) is reachable when a dev server is on the network, and this
 * repo used to pass `--host 0.0.0.0` for the Grok app-builder live preview.
 *
 * That preview still needs the wildcard: its proxy dials this container from
 * outside, so 127.0.0.1 is not enough. Turn it back on only for that path:
 *
 *   DEV_SERVER_HOST=0.0.0.0 npm run dev
 *
 * Accepted wider values are `0.0.0.0`, `::`, and `true` (Vite's all-interfaces
 * flag, stored as `0.0.0.0`). Unset, empty, and every other value stay on
 * 127.0.0.1 so a typo cannot publish the server.
 */

const LOOPBACK_HOST = "127.0.0.1";

/**
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {"127.0.0.1" | "0.0.0.0" | "::"}
 */
export function resolveDevServerHost(env = process.env) {
  const requested = String(env?.DEV_SERVER_HOST ?? "")
    .trim()
    .toLowerCase();
  if (requested === "0.0.0.0" || requested === "true") return "0.0.0.0";
  if (requested === "::") return "::";
  return LOOPBACK_HOST;
}
