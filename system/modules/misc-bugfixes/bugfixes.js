// Miscellaneous bugfixes (modules/misc-bugfixes): the helpers every module can build on, so they
// do not each reinvent (and break) the same tricks. Get them with chamomile.require('misc-bugfixes').
//   onElement(selector, fn, root?)   fn(el) for every matching element, now and as they appear;
//                                    returns a function that stops watching
//   patch(object, name, wrap)        replace object[name] with wrap(original); returns unpatch().
//                                    Patches stack safely: unpatching one keeps the others
//   whenIdle(fn)                     run fn when the desktop is not busy
//   debounce(fn, ms)                 fn after ms of quiet
//   safe(fn, label?)                 fn wrapped so an error is logged instead of thrown
chamomile.define('misc-bugfixes', api => {
  const safe = (fn, label = api.id) => function (...args) {
    try { return fn.apply(this, args); } catch (error) { console.error(`[${label}]`, error); return undefined; }
  };

  function onElement(selector, fn, root = document) {
    const seen = new WeakSet();
    const run = safe(fn, `onElement ${selector}`);
    const scan = node => {
      if (!(node instanceof Element)) return;
      if (node.matches(selector) && !seen.has(node)) { seen.add(node); run(node); }
      node.querySelectorAll(selector).forEach(el => { if (!seen.has(el)) { seen.add(el); run(el); } });
    };
    scan(root instanceof Document ? root.documentElement : root);
    const observer = new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(scan)));
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }

  // Each patch is a layer; calling a layer's unpatch removes only that layer.
  const layers = new WeakMap(); // object -> Map(name -> { original, stack: [wrap] })
  function patch(object, name, wrap) {
    if (!object || typeof object[name] !== 'function') throw new Error(`patch: ${name} is not a function`);
    let byName = layers.get(object);
    if (!byName) layers.set(object, byName = new Map());
    let entry = byName.get(name);
    if (!entry) byName.set(name, entry = { original: object[name], stack: [] });
    const rebuild = () => {
      object[name] = entry.stack.reduce((fn, w) => { const next = w(fn); return typeof next === 'function' ? next : fn; }, entry.original);
    };
    const layer = original => wrap(original);
    entry.stack.push(layer);
    rebuild();
    return () => { const i = entry.stack.indexOf(layer); if (i >= 0) { entry.stack.splice(i, 1); rebuild(); } };
  }

  const whenIdle = fn => (window.requestIdleCallback ? requestIdleCallback(() => safe(fn)(), { timeout: 2000 }) : setTimeout(safe(fn), 200));
  const debounce = (fn, ms) => { let t = null; return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); }; };

  // A real fix while we are here: a module that throws from a timer or an event no longer
  // leaves the error unnoticed: it is reported once, with the module it most likely came from.
  window.addEventListener('error', e => {
    const src = String(e.filename || '');
    const m = src.match(/\/modules\/([a-z0-9-]+)\//);
    if (m && m[1] !== api.id) console.error(`[module ${m[1]}] uncaught:`, e.error || e.message);
  });

  return Object.freeze({ onElement, patch, whenIdle, debounce, safe });
});
