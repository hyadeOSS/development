# hyadeOS modules

A module changes or adds to the desktop. People install and switch them in **Settings > Lab > Modules**; Chamomile (`chamomile/`) loads the ones that are on into the desktop, requirements first. Modules run in the desktop with its full access, never on the server.

## A module is a GitHub repository with a `module.json`

```json
{
  "id": "dark-dock",
  "name": "Dark dock",
  "author": "you",
  "version": "1.0.0",
  "description": "Makes the dock darker.",
  "main": "main.js",
  "style": "style.css",
  "requires": []
}
```

- `id`: 2-41 lowercase letters, digits or `-`. It is also the folder name.
- `main` (a `.js` file) and `style` (a `.css` file) are optional and relative to the repository.
- `requires`: ids of other modules that must load first. Every module also needs **Miscellaneous bugfixes** (`misc-bugfixes`): if someone switches it off, your module does not load.

Install it with **Load module** and the repository link, or through the Module Workshop (the `hyadeOSS/module-catalog` repository, a `modules.json` list of manifests with a `repoUrl` each).

## The script

```js
chamomile.define('dark-dock', api => {
  const { onElement } = chamomile.require('misc-bugfixes');
  const removeStyle = api.addStyle('.status-bar-bg { background-color: rgba(0,0,0,.8) !important; }');
  onElement('.dock-icon', el => el.title += ' ✨');
  api.onReady(() => api.toast('Dark dock', 'Ready'));
  return { removeStyle };   // what other modules get from chamomile.require('dark-dock')
});
```

`api`: `id`, `manifest`, `require(id)`, `onReady(fn)`, `toast(title, message)`, `openApp(windowId)`, `addStyle(css)` (returns a remover), `log(...)`.
`chamomile`: `version`, `define`, `require`, `isLoaded(id)`, `modules`, `onReady(fn)`.
`misc-bugfixes`: `onElement(selector, fn)`, `patch(object, name, wrap)` (returns unpatch; patches stack), `whenIdle(fn)`, `debounce(fn, ms)`, `safe(fn)`.

A module that throws is reported and skipped; the others keep loading. Changes apply when the desktop restarts.
