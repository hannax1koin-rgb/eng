import { existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);

const candidates = [];
if (process.env.PYTHON) candidates.push([process.env.PYTHON]);

if (process.env.LOCALAPPDATA) {
  for (const entry of [
    "pythoncore-3.14-64",
    "pythoncore-3.13-64",
    "pythoncore-3.12-64",
    "pythoncore-3.11-64",
  ]) {
    candidates.push([join(process.env.LOCALAPPDATA, "Python", entry, "python.exe")]);
  }

  for (const entry of ["Python314", "Python313", "Python312", "Python311"]) {
    candidates.push([join(process.env.LOCALAPPDATA, "Programs", "Python", entry, "python.exe")]);
  }
}

if (process.env.USERPROFILE) {
  const codexPython = join(
    process.env.USERPROFILE,
    ".cache",
    "codex-runtimes",
    "codex-primary-runtime",
    "dependencies",
    "python",
    "python.exe"
  );
  if (existsSync(codexPython)) candidates.push([codexPython]);
}

candidates.push(["python"]);
candidates.push(["python3"]);
candidates.push(["py", "-3"]);

let lastError = null;
for (const candidate of candidates) {
  const [command, ...prefix] = candidate;
  const result = spawnSync(command, [...prefix, ...args], {
    stdio: "inherit",
    shell: false,
  });

  if (result.error && (result.error.code === "ENOENT" || result.error.code === "EPERM")) {
    lastError = result.error;
    continue;
  }

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  process.exit(result.status ?? 0);
}

console.error("No Python executable was found. Install Python 3 or set PYTHON to the Python executable path.");
if (lastError) console.error(lastError.message);
process.exit(1);
