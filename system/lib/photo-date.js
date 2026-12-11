// When a photo was taken: the camera's own date inside a JPEG (EXIF DateTimeOriginal, else
// DateTime). Reads only the start of the file; anything unexpected gives null, and the caller
// falls back to the file's date.
const DATE_ORIGINAL = 0x9003, DATE_TIME = 0x0132, EXIF_IFD = 0x8769;

function readTakenDate(buf) {
  try {
    if (!buf || buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
    let pos = 2;
    while (pos + 4 <= buf.length && buf[pos] === 0xff) {
      const marker = buf[pos + 1];
      const size = buf.readUInt16BE(pos + 2);
      if (marker === 0xda || marker === 0xd9) return null; // image data: no Exif before it
      if (marker === 0xe1 && buf.toString("binary", pos + 4, pos + 10) === "Exif\0\0") {
        return parseTiff(buf.subarray(pos + 10, pos + 2 + size));
      }
      pos += 2 + size;
    }
  } catch (e) { /* malformed: no date */ }
  return null;
}

function parseTiff(t) {
  const le = t.toString("ascii", 0, 2) === "II";
  const u16 = o => le ? t.readUInt16LE(o) : t.readUInt16BE(o);
  const u32 = o => le ? t.readUInt32LE(o) : t.readUInt32BE(o);
  const entries = ifd => {
    const out = new Map();
    const n = u16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      out.set(u16(e), { type: u16(e + 2), count: u32(e + 4), value: e + 8 });
    }
    return out;
  };
  const text = entry => {
    if (!entry || entry.type !== 2) return null;
    const at = entry.count > 4 ? u32(entry.value) : entry.value;
    return t.toString("ascii", at, at + Math.min(entry.count, 32)).replace(/\0.*$/, "");
  };
  const ifd0 = entries(u32(4));
  let found = null;
  if (ifd0.has(EXIF_IFD)) found = text(entries(u32(ifd0.get(EXIF_IFD).value)).get(DATE_ORIGINAL));
  if (!found) found = text(ifd0.get(DATE_TIME));
  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(found || "");
  if (!m || m[1] === "0000") return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Phones put the date in the file name (IMG-20261128-WA0035.jpg, IMG_20250714_183005.jpg,
// Screenshot_2024-03-09-21-15-02.png, PXL_20230102_101112345.jpg). Used when a file has no
// camera date, so photos sent or copied over (which get a new file date) still sort by the day
// they were taken. A date without a time is put at noon.
function dateFromName(name) {
  const m = /(?:^|[^0-9])((?:19|20)\d{2})[-_.]?(\d{2})[-_.]?(\d{2})(?:[-_ T.]?(\d{2})[-_.:]?(\d{2})[-_.:]?(\d{2})\d{0,3})?(?!\d)/.exec(String(name || ""));
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const [h, mi, s] = m[4] ? [+m[4], +m[5], +m[6]] : [12, 0, 0];
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
  const date = new Date(y, mo - 1, d, h, mi, s);
  return date.getMonth() === mo - 1 ? date : null; // 31 Feb and the like
}

module.exports = { readTakenDate, dateFromName };
