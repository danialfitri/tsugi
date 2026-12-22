/**
 * Test helpers for JPEG metadata. They add real EXIF (camera make and model, orientation, GPS)
 * and XMP segments to a JPEG, and list the segments of a JPEG so a test can prove they are gone.
 */

const ASCII = 2;
const SHORT = 3;
const LONG = 4;
const RATIONAL = 5;

interface Entry {
  tag: number;
  type: number;
  count: number;
  /** Bytes for the value, padded later. Values of 4 bytes or fewer sit in the entry itself. */
  data: Uint8Array;
}

const le16 = (n: number) => new Uint8Array([n & 0xff, (n >> 8) & 0xff]);
const le32 = (n: number) =>
  new Uint8Array([n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff]);

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

const ascii = (tag: number, text: string): Entry => {
  const data = new TextEncoder().encode(`${text}\0`);
  return { tag, type: ASCII, count: data.length, data };
};
const short = (tag: number, value: number): Entry => ({
  tag,
  type: SHORT,
  count: 1,
  data: le16(value),
});
const long = (tag: number, value: number): Entry => ({
  tag,
  type: LONG,
  count: 1,
  data: le32(value),
});
const rationals = (tag: number, values: [number, number][]): Entry => ({
  tag,
  type: RATIONAL,
  count: values.length,
  data: concat(values.flatMap(([n, d]) => [le32(n), le32(d)])),
});

/** Writes one IFD at `start` (offset from the TIFF header), returning its bytes. */
function writeIfd(entries: Entry[], start: number): Uint8Array {
  const sorted = [...entries].sort((a, b) => a.tag - b.tag);
  const tableSize = 2 + sorted.length * 12 + 4;
  let extraOffset = start + tableSize;
  const table: Uint8Array[] = [le16(sorted.length)];
  const extra: Uint8Array[] = [];
  for (const e of sorted) {
    table.push(le16(e.tag), le16(e.type), le32(e.count));
    if (e.data.length <= 4) {
      const inline = new Uint8Array(4);
      inline.set(e.data);
      table.push(inline);
    } else {
      table.push(le32(extraOffset));
      const padded = e.data.length % 2 ? concat([e.data, new Uint8Array(1)]) : e.data;
      extra.push(padded);
      extraOffset += padded.length;
    }
  }
  table.push(le32(0));
  return concat([...table, ...extra]);
}

function segment(marker: number, payload: Uint8Array): Uint8Array {
  return concat([
    new Uint8Array([0xff, marker]),
    new Uint8Array([(payload.length + 2) >> 8, (payload.length + 2) & 0xff]),
    payload,
  ]);
}

export const CAMERA_MAKE = 'TsugiTestCam';
export const CAMERA_MODEL = 'TTC-9000';
export const XMP_MARKER = 'TsugiSecretXmpNote';

/** An EXIF APP1 segment with camera make, model, orientation and a GPS position. */
export function exifSegment(orientation: number): Uint8Array {
  const gps = [
    ascii(0x0001, 'N'),
    rationals(0x0002, [
      [51, 1],
      [30, 1],
      [1234, 100],
    ]),
    ascii(0x0003, 'W'),
    rationals(0x0004, [
      [0, 1],
      [7, 1],
      [3906, 100],
    ]),
  ];
  // IFD0 needs a fixed size before the GPS IFD offset is known, so use a placeholder first.
  const ifd0Entries = (gpsOffset: number) => [
    ascii(0x010f, CAMERA_MAKE),
    ascii(0x0110, CAMERA_MODEL),
    short(0x0112, orientation),
    long(0x8825, gpsOffset),
  ];
  const ifd0Size = writeIfd(ifd0Entries(0), 8).length;
  const gpsOffset = 8 + ifd0Size;
  const tiff = concat([
    new Uint8Array([0x49, 0x49, 0x2a, 0x00]),
    le32(8),
    writeIfd(ifd0Entries(gpsOffset), 8),
    writeIfd(gps, gpsOffset),
  ]);
  return segment(0xe1, concat([new TextEncoder().encode('Exif\0\0'), tiff]));
}

/** An XMP APP1 segment that also repeats the GPS position. */
export function xmpSegment(): Uint8Array {
  const xml = `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:exif="http://ns.adobe.com/exif/1.0/" exif:GPSLatitude="51,30.2N" exif:UserComment="${XMP_MARKER}"/></rdf:RDF></x:xmpmeta>`;
  return segment(0xe1, new TextEncoder().encode(`http://ns.adobe.com/xap/1.0/\0${xml}`));
}

/** Inserts segments straight after the start-of-image marker. */
export function withSegments(jpeg: Uint8Array, segments: Uint8Array[]): Uint8Array {
  if (jpeg[0] !== 0xff || jpeg[1] !== 0xd8) throw new Error('Not a JPEG');
  return concat([jpeg.subarray(0, 2), ...segments, jpeg.subarray(2)]);
}

export interface JpegInfo {
  /** Every marker before the image data, such as 0xe0 (JFIF) or 0xe1 (EXIF or XMP). */
  markers: number[];
  /** The first bytes of each application segment (APP0 to APP15), such as "JFIF" or "ICC_PROFILE". */
  appIds: { marker: number; id: string }[];
  width: number;
  height: number;
}

const u16 = (bytes: Uint8Array, i: number) => ((bytes[i] ?? 0) << 8) | (bytes[i + 1] ?? 0);

function appId(bytes: Uint8Array, i: number, length: number): string {
  const raw = Buffer.from(bytes.subarray(i + 4, i + 4 + Math.min(length - 2, 16))).toString(
    'latin1',
  );
  return raw.split('\0')[0] ?? '';
}

const isApp = (marker: number) => marker >= 0xe0 && marker <= 0xef;
const isFrame = (marker: number) => marker >= 0xc0 && marker <= 0xc3;

/** Lists a JPEG's header segments and reads its size from the frame header. */
export function inspectJpeg(bytes: Uint8Array): JpegInfo {
  if (u16(bytes, 0) !== 0xffd8) throw new Error('Not a JPEG');
  const info: JpegInfo = { markers: [], appIds: [], width: 0, height: 0 };
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1] ?? 0;
    const length = u16(bytes, i + 2);
    info.markers.push(marker);
    if (isApp(marker)) info.appIds.push({ marker, id: appId(bytes, i, length) });
    if (isFrame(marker)) [info.height, info.width] = [u16(bytes, i + 5), u16(bytes, i + 7)];
    if (marker === 0xda) break;
    i += 2 + length;
  }
  return info;
}

/** True if the bytes contain this text anywhere. */
export function containsText(bytes: Uint8Array, text: string): boolean {
  return Buffer.from(bytes).includes(Buffer.from(text, 'latin1'));
}
