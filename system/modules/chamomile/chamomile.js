// Chamomile, the hyadeOS module loader (modules/chamomile). Runs in the desktop (usrland) and
// loads the modules that are switched on, in the order the server worked out (requirements
// first, see lib/modules.js). Each module's stylesheet is linked, then its script runs and
// registers itself with chamomile.define(). One module failing never stops the others.
//
// The API modules can rely on (window.chamomile):
//   chamomile.version                    "1.0.0"
//   chamomile.define(id, factory)        register the module; factory(api) runs once, and what
//                                        it returns is what other modules get from require()
//   chamomile.require(id)                another loaded module's exports (throws if not loaded)
//   chamomile.isLoaded(id)               true once that module has been defined
//   chamomile.modules                    [{ id, name, version, loaded, error }]
//   chamomile.onReady(fn)                runs fn after every module has loaded (or right away)
// and in factory(api), for that module:
//   api.id, api.manifest, api.require(id), api.onReady(fn)
//   api.toast(title, message)            a desktop notification
//   api.openApp(windowId)                open an app window (e.g. "popup1" = Settings)
//   api.addStyle(css)                    add CSS; returns a function that removes it again
//   api.log(...)                         console output tagged with the module id
(function () {
  'use strict';
  if (window.chamomile) return;
  const VERSION = '1.0.0';
  const defined = new Map();   // id -> { exports }
  const info = new Map();      // id -> { id, name, version, loaded, error }
  const readyFns = [];
  let ready = false;

  const tag = id => `[module ${id}]`;
  function makeApi(manifest) {
    const id = manifest.id;
    return Object.freeze({
      id, manifest: Object.freeze({ ...manifest }),
      require: other => chamomile.require(other),
      onReady: fn => chamomile.onReady(fn),
      toast: (title, message) => { try { window.showNotification(String(title || manifest.name), String(message || ''), '🧩'); } catch (e) { console.warn(tag(id), title, message); } },
      openApp: windowId => { if (typeof window.openPopup === 'function') window.openPopup(String(windowId)); },
      addStyle: css => {
        const el = document.createElement('style');
        el.dataset.module = id;
        el.textContent = String(css);
        document.head.append(el);
        return () => el.remove();
      },
      log: (...args) => console.log(tag(id), ...args)
    });
  }

  const chamomile = {
    version: VERSION,
    get modules() { return [...info.values()].map(m => ({ ...m })); },
    define(id, factory) {
      const record = info.get(id);
      if (!record) { console.warn(`[chamomile] "${id}" is not a module that was asked to load`); return; }
      if (defined.has(id)) { console.warn(`[chamomile] "${id}" was defined twice`); return; }
      try {
        const exports = typeof factory === 'function' ? factory(makeApi(record.manifest)) : factory;
        defined.set(id, { exports: exports === undefined ? {} : exports });
        record.loaded = true;
      } catch (error) {
        record.error = String(error && error.message || error);
        console.error(tag(id), 'failed to start:', error);
      }
    },
    require(id) {
      if (!defined.has(id)) throw new Error(`Module "${id}" is not loaded`);
      return defined.get(id).exports;
    },
    isLoaded: id => defined.has(id),
    onReady(fn) { if (ready) { try { fn(); } catch (e) { console.error(e); } } else readyFns.push(fn); }
  };
  Object.defineProperty(window, 'chamomile', { value: Object.freeze(chamomile), writable: false, configurable: false });

  // Chamomile itself is a module too, so modules can require('chamomile') like any other.
  info.set('chamomile', { id: 'chamomile', name: 'Chamomile module loader', version: VERSION, loaded: true, error: null, manifest: { id: 'chamomile', name: 'Chamomile module loader', version: VERSION } });
  defined.set('chamomile', { exports: chamomile });

  const loadScript = (src, id) => new Promise(resolve => {
    const s = document.createElement('script');
    s.src = src; s.async = false; s.dataset.module = id;
    s.onload = resolve;
    s.onerror = () => { const r = info.get(id); if (r) r.error = 'Its script could not be loaded'; resolve(); };
    document.body.append(s);
  });

  async function boot() {
    let list = [], data = {};
    const sandbox = Array.isArray(window.CHAMOMILE_SANDBOX);
    // A test sandbox (ACode's module template) hands over its own list instead, with where each
    // module's files are (base). The real desktop always asks the server.
    if (sandbox) list = window.CHAMOMILE_SANDBOX;
    else {
      try {
        const res = await fetch('/api/modules', { cache: 'no-store' });
        if (res.ok) { data = await res.json(); list = data.modules || []; }
      } catch (e) { console.warn('[chamomile] could not read the module list', e); }
    }
    // Startup reports (server: lib/module-boot.js): if the desktop never reaches "ok" twice in a
    // row while third-party modules load, safe mode goes on.
    const report = body => { if (!sandbox) fetch('/api/modules/boot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {}); };
    report({ phase: 'start', load: list.filter(m => m.loads).map(m => m.id) });
    const byId = new Map(list.map(m => [m.id, m]));
    const order = list.filter(m => m.loads && m.id !== 'chamomile').sort((a, b) => a.order - b.order);
    for (const m of order) {
      const base = (window.CHAMOMILE_SANDBOX && typeof m.base === 'string') ? m.base : `/modules/${encodeURIComponent(m.id)}/`;
      info.set(m.id, { id: m.id, name: m.name, version: m.version, loaded: false, error: null, manifest: byId.get(m.id) });
      if (m.style) {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = base + m.style.split('/').map(encodeURIComponent).join('/'); link.dataset.module = m.id;
        document.head.append(link);
      }
      if (m.main) {
        await loadScript(base + m.main.split('/').map(encodeURIComponent).join('/'), m.id);
        const r = info.get(m.id);
        if (!r.loaded && !r.error) r.error = 'Its script did not call chamomile.define()';
      } else {
        defined.set(m.id, { exports: {} });   // a style-only module
        info.get(m.id).loaded = true;
      }
    }
    ready = true;
    readyFns.splice(0).forEach(fn => { try { fn(); } catch (e) { console.error('[chamomile] onReady:', e); } });
    setTimeout(() => report({ phase: 'ok', failed: [...info.values()].filter(m => m.error).map(m => m.id) }), 5000);
    if (!sandbox && data.problem) showProblem(data.problem, byId);
    if (!sandbox && data.bootInfo) showBootLog(list);
  }

  // ── What the desktop shows ──
  const css = `
    .chm-log { position: fixed; left: 14px; bottom: 62px; z-index: 2147480900; max-width: min(520px, calc(100vw - 28px)); padding: 12px 16px; border-radius: 16px;
      background: rgba(12, 14, 20, 0.78); -webkit-backdrop-filter: blur(30px); backdrop-filter: blur(30px); box-shadow: 0 16px 40px rgba(0,0,0,.4);
      font: 12px/1.6 ui-monospace, 'JetBrains Mono', Consolas, monospace; color: rgba(255,255,255,.85); cursor: pointer; transition: opacity .5s, translate .5s; }
    .chm-log.out { opacity: 0; translate: 0 10px; pointer-events: none; }
    .chm-log b { color: #fff; }
    .chm-tag { display: inline-block; min-width: 72px; font-weight: 700; }
    .chm-ok { color: #30d158; } .chm-off { color: rgba(255,255,255,.45); } .chm-blocked { color: #ffd60a; } .chm-fail { color: #ff6b5e; } .chm-stub { color: #64d2ff; }
    .chm-why { color: rgba(255,255,255,.5); }
    .chm-prompt { position: fixed; inset: 0; z-index: 2147481000; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,.45); font-family: 'Poppins', sans-serif; }
    .chm-card { width: min(440px, calc(100vw - 32px)); padding: 24px 24px 18px; border-radius: 24px; background: rgba(28,30,38,.96); color: #fff; box-shadow: 0 30px 80px rgba(0,0,0,.55); }
    .chm-card .chm-ico { width: 48px; height: 48px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,159,10,.16); color: #ff9f0a; font-size: 26px; margin-bottom: 12px; }
    .chm-card h3 { margin: 0 0 8px; font-size: 18px; font-weight: 600; }
    .chm-card p { margin: 0 0 8px; font-size: 13px; line-height: 1.55; color: rgba(255,255,255,.75); }
    .chm-card ul { margin: 0 0 12px; padding-left: 18px; font-size: 13px; }
    .chm-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
    .chm-actions button { height: 34px; padding: 0 16px; border: 0; border-radius: 999px; font: 600 13px 'Poppins', sans-serif; cursor: pointer; background: rgba(255,255,255,.1); color: #fff; }
    .chm-actions button.primary { background: var(--m3-accent-active, #0a84ff); color: var(--m3-accent-on-active, #fff); }`;
  function addCss() { if (document.getElementById('chm-css')) return; const s = document.createElement('style'); s.id = 'chm-css'; s.textContent = css; document.head.append(s); }
  const node = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

  // Settings > Lab > Modules > "Show module info at startup": a short boot log of every module.
  function showBootLog(list) {
    addCss();
    const box = node('div', 'chm-log');
    const head = node('div'); head.append(node('b', '', `Chamomile ${VERSION}`), document.createTextNode(` · ${list.length} module${list.length === 1 ? '' : 's'}`));
    box.append(head);
    for (const m of list) {
      const r = info.get(m.id);
      let tag, cls, why = '';
      if (r && r.error) { tag = 'FAIL'; cls = 'chm-fail'; why = r.error; }
      else if (r && r.loaded && m.id !== 'chamomile' && !m.main && !m.style) { tag = 'STUB'; cls = 'chm-stub'; why = 'nothing to load'; }
      else if (r && r.loaded) { tag = 'OK'; cls = 'chm-ok'; }
      else if (m.enabled && m.blockedReason) { tag = 'BLOCKED'; cls = 'chm-blocked'; why = m.blockedReason; }
      else { tag = 'OFF'; cls = 'chm-off'; why = 'switched off'; }
      const line = node('div');
      line.append(node('span', `chm-tag ${cls}`, `[ ${tag} ]`), document.createTextNode(` ${m.name} ${m.version || ''}`));
      if (why) line.append(node('span', 'chm-why', ` — ${why}`));
      box.append(line);
    }
    const close = () => { box.classList.add('out'); setTimeout(() => box.remove(), 600); };
    box.addEventListener('click', close);
    document.body.append(box);
    setTimeout(close, 9000);
  }

  // Safe mode went on because modules kept the desktop from starting: say which, offer Recovery.
  function showProblem(problem, byId) {
    addCss();
    const wrap = node('div', 'chm-prompt'), card = node('div', 'chm-card');
    const ico = node('div', 'chm-ico'); ico.append(node('span', 'material-symbols-outlined', 'extension_off'));
    const list = node('ul');
    (problem.modules || []).forEach(id => list.append(node('li', '', (byId.get(id) || {}).name || id)));
    const actions = node('div', 'chm-actions');
    const recovery = node('button', '', 'Open Recovery');
    const ok = node('button', 'primary', 'OK');
    const dismiss = () => { fetch('/api/modules/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dismissProblem: true }) }).catch(() => {}); wrap.remove(); };
    recovery.onclick = () => { dismiss(); location.href = '/recovery/'; };
    ok.onclick = dismiss;
    actions.append(recovery, ok);
    card.append(ico, node('h3', '', 'A module kept hyadeOS from starting'),
      node('p', '', 'The desktop did not start properly twice in a row while these modules were loading:'), list,
      node('p', '', 'Safe mode is on, so only the built-in modules load. Switch it off in Settings > Lab > Modules or in Recovery once you have removed or updated the module.'), actions);
    wrap.append(card);
    document.body.append(wrap);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
