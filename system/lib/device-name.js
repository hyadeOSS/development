// The computer's name (Settings > About > Device name). The display name can be anything
// readable; the hostname (terminal prompt, $HOSTNAME, `hostname`) is a plain slug made from it.
const MAX_LENGTH = 40;
const HOSTNAME_MAX = 32;
const DEFAULT_HOSTNAME = "hyadeos";

// Returns the cleaned name, or null when it is empty, too long or not text.
function cleanDeviceName(value) {
  if (typeof value !== "string") return null;
  const name = value.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim();
  return name && name.length <= MAX_LENGTH ? name : null;
}

function hostnameFor(deviceName) {
  const slug = String(deviceName || "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "") // é -> e
    .toLowerCase()
    .replace(/['’]/g, "")                         // ada's -> adas
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, HOSTNAME_MAX)
    .replace(/^-+|-+$/g, "");
  return slug || DEFAULT_HOSTNAME;
}

module.exports = { cleanDeviceName, hostnameFor, DEFAULT_HOSTNAME, MAX_LENGTH };
