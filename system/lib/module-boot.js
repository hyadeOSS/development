// Catches a module that keeps the desktop from starting. Chamomile reports "start" before it
// loads modules and "ok" once the desktop has run fine for a few seconds. A start while the
// previous one never reached ok means that startup broke; after STRIKES of those in a row, with
// third-party modules loading, safe mode goes on (only the built-in modules load) and the
// modules that were loading are kept as the likely cause, for the desktop and Recovery to show.
// state is config.modules; it is changed in place.
const BUILT_IN = new Set(["chamomile", "misc-bugfixes"]);
const STRIKES = 2;
const ids = list => (Array.isArray(list) ? list.filter(x => typeof x === "string").slice(0, 100) : []);

function recordBoot(state, report) {
  if (!state || !report || (report.phase !== "start" && report.phase !== "ok")) return { problem: false };
  const boot = state.boot || (state.boot = { pending: false, crashes: 0, load: [], failed: [] });
  if (report.phase === "ok") {
    boot.pending = false;
    boot.crashes = 0;
    boot.failed = ids(report.failed);
    return { problem: false };
  }
  const load = ids(report.load);
  const thirdParty = load.filter(id => !BUILT_IN.has(id));
  boot.crashes = boot.pending && thirdParty.length ? (boot.crashes || 0) + 1 : 0;
  boot.pending = true;
  boot.load = load;
  if (boot.crashes >= STRIKES && thirdParty.length) {
    state.safeMode = true;
    state.problem = { modules: thirdParty, at: Date.now() };
    boot.crashes = 0;
    return { problem: true };
  }
  return { problem: false };
}

module.exports = { recordBoot, STRIKES };
