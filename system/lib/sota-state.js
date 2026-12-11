// sota-installed.json records which app-package (SOTA) versions this machine has. It is local
// state: updates never ship it, so an install can lack it. Then the apps are the ones that came
// with the system: start from the latest published versions and save that, so the next real
// package update is still detected.
const fs = require("fs");

function readSotaState(file, latest) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    try { fs.writeFileSync(file, `${JSON.stringify(latest, null, 2)}\n`, "utf8"); } catch (e) { /* read-only install: use it anyway */ }
    return { ...latest };
  }
}

module.exports = { readSotaState };
