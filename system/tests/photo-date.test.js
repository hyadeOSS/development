// Run: node --test system/tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const { readTakenDate, dateFromName } = require("../lib/photo-date.js");

test("date-from-phone-file-names", () => {
  const ymd = d => d && [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()];
  assert.deepEqual(ymd(dateFromName("IMG-20261128-WA0035(1).jpg")), [2026, 11, 28, 12, 0]); // WhatsApp: day only, noon
  assert.deepEqual(ymd(dateFromName("IMG_20250714_183005.jpg")), [2025, 7, 14, 18, 30]);
  assert.deepEqual(ymd(dateFromName("Screenshot_2024-03-09-21-15-02.png")), [2024, 3, 9, 21, 15]);
  assert.deepEqual(ymd(dateFromName("PXL_20230102_101112345.jpg")), [2023, 1, 2, 10, 11]);
  assert.equal(dateFromName("holiday.jpg"), null);
  assert.equal(dateFromName("IMG_99999999.jpg"), null);       // not a date
  assert.equal(dateFromName("IMG_18000101_000000.jpg"), null); // implausible year
});

// A minimal JPEG: SOI, an APP1 Exif block (TIFF in the given byte order) with IFD0 pointing
// at an Exif IFD that holds DateTimeOriginal (0x9003), then EOI.
function exifJpeg(date, { bigEndian = false, tag = 0x9003 } = {}) {
  const tiff = Buffer.alloc(8 + 2 + 12 + 4 + 2 + 12 + 4 + 20);
  const u16 = (v, o) => bigEndian ? tiff.writeUInt16BE(v, o) : tiff.writeUInt16LE(v, o);
  const u32 = (v, o) => bigEndian ? tiff.writeUInt32BE(v, o) : tiff.writeUInt32LE(v, o);
  tiff.write(bigEndian ? "MM" : "II", 0, "ascii"); u16(42, 2); u32(8, 4);
  // IFD0 at 8: one entry, ExifIFD pointer (0x8769) -> 26
  u16(1, 8); u16(0x8769, 10); u16(4, 12); u32(1, 14); u32(26, 18); u32(0, 22);
  // Exif IFD at 26: one entry, the date (ASCII, 20 bytes) at offset 44
  u16(1, 26); u16(tag, 28); u16(2, 30); u32(20, 32); u32(44, 36); u32(0, 40);
  tiff.write(date + "\0", 44, "ascii");
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "binary"), tiff]);
  const len = Buffer.alloc(2); len.writeUInt16BE(payload.length + 2);
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), len, payload, Buffer.from([0xff, 0xd9])]);
}

test("reads-date-taken-little-endian", () => {
  const d = readTakenDate(exifJpeg("2023:07:14 18:30:05"));
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()], [2023, 6, 14, 18, 30]);
});

test("reads-date-taken-big-endian", () => {
  const d = readTakenDate(exifJpeg("2019:12:31 23:59:59", { bigEndian: true }));
  assert.equal(d.getFullYear(), 2019);
  assert.equal(d.getMonth(), 11);
});

test("no-date-gives-null", () => {
  assert.equal(readTakenDate(exifJpeg("2023:07:14 18:30:05", { tag: 0x1234 })), null);
  assert.equal(readTakenDate(Buffer.from("not a jpeg")), null);
  assert.equal(readTakenDate(Buffer.from([0xff, 0xd8, 0xff])), null); // cut short
  assert.equal(readTakenDate(exifJpeg("0000:00:00 00:00:00")), null);  // cameras write this when unset
});
