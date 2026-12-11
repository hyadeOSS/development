// module: a hyadeOS module. Chamomile runs this in the desktop.
// The API: chamomile.define(id, api => { ... }) — see /modules/README.md in hyadeOS.
chamomile.define("module", api => {
    // Shared helpers every module can use.
    const { onElement } = chamomile.require("misc-bugfixes");

    // Example: a small badge on every dock icon, also on the ones that appear later.
    const stop = onElement(".dock-icon", icon => icon.classList.add("module-badge"));

    api.onReady(() => api.toast("module", "Hello from your module!"));
    api.log("started");

    // What other modules get from chamomile.require("module").
    return { stop };
});
