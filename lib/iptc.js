/* Builds a legacy IPTC-IIM block wrapped in a Photoshop "8BIM" resource,
   for embedding into a JPEG APP13 segment. Many stock/asset libraries still
   read IPTC ObjectName / Caption / Keywords / By-line in addition to XMP. */

/**
 * One IPTC dataset: record 2 (Application Record), given tag + UTF-8 text.
 */
function iptcDataset(tag, text) {
  const data = utf8Bytes(text);
  return concatBytes([
    new Uint8Array([0x1C, 0x02, tag]),
    u16be(data.length),
    data,
  ]);
}

/**
 * @param {{title:string, description:string, keywords:string[], creator?:string}} meta
 * @returns {Uint8Array} the raw IPTC-IIM byte stream (record 2 datasets)
 */
function buildIptcBlock(meta) {
  const datasets = [];
  if (meta.title) datasets.push(iptcDataset(0x05, meta.title));       // 2:05 Object Name
  if (meta.description) datasets.push(iptcDataset(0x78, meta.description)); // 2:120 Caption/Abstract
  if (meta.creator) datasets.push(iptcDataset(0x50, meta.creator));   // 2:80 By-line
  for (const kw of (meta.keywords || [])) {
    datasets.push(iptcDataset(0x19, kw));                             // 2:25 Keywords (repeatable)
  }
  return concatBytes(datasets);
}

/**
 * Wraps an IPTC-IIM block as a Photoshop "8BIM" image resource block
 * (resource ID 0x0404 = IPTC-NAA record), the payload expected inside a
 * JPEG APP13 "Photoshop 3.0\0" segment.
 */
function buildPhotoshopIptcResource(iptcBytes) {
  const paddedIptc = (iptcBytes.length % 2 === 0)
    ? iptcBytes
    : concatBytes([iptcBytes, new Uint8Array([0x00])]);

  return concatBytes([
    asciiBytes('8BIM'),
    u16be(0x0404),      // resource ID: IPTC-NAA
    new Uint8Array([0x00, 0x00]), // empty Pascal name, padded to even (1 len byte + 1 pad byte)
    u32be(iptcBytes.length),
    paddedIptc,
  ]);
}
