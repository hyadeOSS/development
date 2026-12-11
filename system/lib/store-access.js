// Submitting apps to the Store is a developer tool: it shows only when Developer Options are
// switched on (Settings > Lab) and ACode, the hyadeOS IDE, is installed.
function canPublishApps(config) {
  if (!config || config.developer !== true) return false;
  return Array.isArray(config.installedApps) && config.installedApps.some(app => app && app.appId === "acode");
}

module.exports = { canPublishApps };
