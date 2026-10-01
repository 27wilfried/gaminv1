import { existsSync, renameSync } from "node:fs";
import { spawnSync } from "node:child_process";

const envLocal = new URL("../.env.local", import.meta.url);
const envLocalBackup = new URL("../.env.local.dev-backup", import.meta.url);

const hadEnvLocal = existsSync(envLocal);
if (hadEnvLocal) {
  console.log("Moving .env.local aside so .env.production is used for this build...");
  renameSync(envLocal, envLocalBackup);
}

let exitCode = 0;
try {
  const result = spawnSync("npx", ["next", "build"], {
    stdio: "inherit",
    shell: true,
  });
  exitCode = result.status ?? 1;
} finally {
  if (hadEnvLocal) {
    renameSync(envLocalBackup, envLocal);
    console.log("Restored .env.local for local development.");
  }
}

process.exit(exitCode);
