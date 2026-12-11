// Deletes a folder that may hold a git clone. Git keeps its pack files read-only, and some
// Node versions on Windows refuse to delete read-only files ("EPERM, Permission denied"), so
// a refused delete clears the read-only flags and tries again. Short retries also ride out
// antivirus scanners that briefly hold freshly downloaded files.
const fs = require("fs");
const path = require("path");

const RETRY = { recursive: true, force: true, maxRetries: 5, retryDelay: 150 };
const REFUSED = new Set(["EPERM", "EACCES", "EBUSY", "ENOTEMPTY"]);

function makeWritable(target) {
  let stats;
  try { stats = fs.lstatSync(target); } catch (e) { return; }
  if (stats.isSymbolicLink()) return;
  try { fs.chmodSync(target, stats.isDirectory() ? 0o777 : 0o666); } catch (e) { /* best effort */ }
  if (stats.isDirectory()) {
    for (const name of fs.readdirSync(target)) makeWritable(path.join(target, name));
  }
}

function removeTree(target, { rm = fs.rmSync } = {}) {
  try {
    rm(target, RETRY);
  } catch (error) {
    if (!REFUSED.has(error.code)) throw error;
    makeWritable(target);
    rm(target, RETRY);
  }
}

module.exports = { removeTree, makeWritable };
