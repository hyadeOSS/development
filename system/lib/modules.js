// hyadeOS modules (Settings > Lab > Modules). A module is a folder in system/modules/<id> with a
// module.json and, optionally, a script (main) and a stylesheet (style) that Chamomile, the
// module loader, puts into the desktop. Modules run in the desktop with its full access; they
// never run on the server.
//  - chamomile (CORE_ID): the loader itself. Always on, cannot be removed.
//  - misc-bugfixes (BASE_ID): shared helpers. Can be switched off; every other module needs it.
const CORE_ID = "chamomile";
const BASE_ID = "misc-bugfixes";
const BUILT_IN = new Set([CORE_ID, BASE_ID]);
const ID_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;
const FILE_RE = /^(?!\/)(?!.*(^|\/)\.\.?(\/|$))[A-Za-z0-9._/-]{1,120}$/; // relative, no ./ or ../ segments

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// The manifest a module ships (module.json), reduced to the fields hyadeOS understands.
function validateManifest(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("module.json is not a manifest object");
  const id = text(raw.id, 41);
  if (!ID_RE.test(id)) throw new Error("module id must be 2-41 lowercase letters, digits or -");
  const name = text(raw.name, 60);
  if (!name) throw new Error("module name is required");
  const out = { id, name, author: text(raw.author, 60), description: text(raw.description, 600), version: text(raw.version, 20) || "0.0.0" };
  for (const [key, ext] of [["main", ".js"], ["style", ".css"]]) {
    if (raw[key] === undefined || raw[key] === "") continue;
    const file = text(raw[key], 120);
    if (!FILE_RE.test(file) || !file.endsWith(ext)) throw new Error(`${key} must be a ${ext} file inside the module`);
    out[key] = file;
  }
  out.requires = Array.isArray(raw.requires) ? [...new Set(raw.requires.map(r => text(r, 41)).filter(r => ID_RE.test(r) && r !== id))].slice(0, 20) : [];
  return out;
}

// Which modules load, in order (requirements first), and why the others that are switched on
// cannot. enabled: { id: true|false }; built-in modules are on unless switched off, others off
// unless switched on. Chamomile always loads first; every other module also needs misc-bugfixes.
function resolveLoadOrder(modules, enabled = {}) {
  const byId = new Map(modules.map(m => [m.id, m]));
  const nameOf = id => (byId.get(id) ? byId.get(id).name : id);
  const isOn = id => id === CORE_ID || (enabled[id] !== undefined ? enabled[id] === true : BUILT_IN.has(id));
  const needs = m => (m.id === CORE_ID ? [] : m.id === BASE_ID ? [CORE_ID] : [...new Set([CORE_ID, BASE_ID, ...m.requires])]);
  const load = [], blocked = {}, state = new Map(); // state: "visiting" | "ok" | "no"
  const ensureLabel = { [BASE_ID]: "Miscellaneous bugfixes" };

  function visit(id, chain) {
    if (state.get(id) === "ok") return true;
    if (state.get(id) === "no") return false;
    const m = byId.get(id);
    if (!m || !isOn(id)) return false;
    if (state.get(id) === "visiting") { blocked[id] = `Its requirements loop back to it (${[...chain, id].map(nameOf).join(" → ")})`; return false; }
    state.set(id, "visiting");
    for (const dep of needs(m)) {
      if (!byId.has(dep)) { blocked[id] = `Needs "${dep}", which is not installed`; state.set(id, "no"); return false; }
      if (!visit(dep, [...chain, id])) {
        if (!blocked[id]) blocked[id] = `Needs ${ensureLabel[dep] || nameOf(dep)}, which is ${isOn(dep) ? "not loading" : "switched off"}`;
        state.set(id, "no"); return false;
      }
    }
    state.set(id, "ok");
    load.push(id);
    return true;
  }
  [CORE_ID, BASE_ID, ...modules.map(m => m.id)].forEach(id => visit(id, []));
  return { load, blocked };
}

module.exports = { validateManifest, resolveLoadOrder, CORE_ID, BASE_ID, BUILT_IN, ID_RE };
