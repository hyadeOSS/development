// Which store apps run on the shell's own origin. Apps from the hyadeOS team's GitHub owners,
// and any single repos named below, are trusted; everything else runs isolated (see server.js,
// THIRD-PARTY APP ISOLATION). Trusting a single repo keeps the rest of that owner isolated.
const TRUSTED_APP_OWNERS = new Set(["hyadeoss", "mariowstech"]);
const TRUSTED_APP_REPOS = new Set();

function isThirdPartyApp(installed) {
  if (!installed || !installed.repoUrl) return false; // built into the OS
  const raw = String(installed.repoUrl);
  // Dot segments and encoded separators would make the real path differ from what is read here.
  if (/\\|%2e|%2f|%5c|\/\.\.?(\/|$)/i.test(raw)) return true;
  let url;
  try { url = new URL(raw); } catch (error) { return true; }
  if (url.protocol !== "https:" || !["github.com", "raw.githubusercontent.com"].includes(url.hostname.toLowerCase())) return true;
  const [owner = "", repoPart = ""] = url.pathname.split("/").filter(Boolean).map(part => part.toLowerCase());
  const repo = repoPart.replace(/\.git$/, "");
  if (!owner) return true;
  return !(TRUSTED_APP_OWNERS.has(owner) || (repo && TRUSTED_APP_REPOS.has(`${owner}/${repo}`)));
}

// hyadeOS 3.0 moved ACode to the hyadeOSS org. Installs from before then still have the old
// link saved, which would now make ACode a third-party app: point it at the new repo once.
// Returns true when something changed, so the caller knows to save the config.
const PRE_3_0_ACODE_REPO = /^https:\/\/github\.com\/mariowos\/acode(\.git)?\/?$/i;
function moveAcodeToHyadeOSS(installedApps) {
  let changed = false;
  for (const installed of Array.isArray(installedApps) ? installedApps : []) {
    if (installed && PRE_3_0_ACODE_REPO.test(String(installed.repoUrl || ""))) {
      installed.repoUrl = "https://github.com/hyadeOSS/acode.git";
      changed = true;
    }
  }
  return changed;
}

module.exports = { TRUSTED_APP_OWNERS, TRUSTED_APP_REPOS, isThirdPartyApp, moveAcodeToHyadeOSS };
