/* Reads/writes JPEG metadata: an XMP packet in an APP1 segment plus a
   legacy IPTC-IIM block in an APP13 "Photoshop 3.0" segment. Existing
   EXIF/JFIF/ICC segments are preserved untouched. */

const XMP_SIGNATURE = 'http://ns.adobe.com/xap/1.0/\0';
const PHOTOSHOP_SIGNATURE = 'Photoshop 3.0\0';

function buildApp1XmpSegment(xmpPacket) {
  const payload = concatBytes([asciiBytes(XMP_SIGNATURE), utf8Bytes(xmpPacket)]);
  const length = payload.length + 2; // length field includes itself
  return concatBytes([new Uint8Array([0xFF, 0xE1]), u16be(length), payload]);
}

function buildApp13IptcSegment(meta) {
  const iptcBlock = buildIptcBlock(meta);
  const resource = buildPhotoshopIptcResource(iptcBlock);
  const payload = concatBytes([asciiBytes(PHOTOSHOP_SIGNATURE), resource]);
  const length = payload.length + 2;
  return concatBytes([new Uint8Array([0xFF, 0xED]), u16be(length), payload]);
}

/**
 * @param {ArrayBuffer} arrayBuffer original JPEG bytes
 * @param {{title:string, description:string, keywords:string[], creator?:string}} meta
 * @returns {Blob} a new JPEG with metadata written in
 */
function writeJpegMetadata(arrayBuffer, meta) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
    throw new Error(t('error.invalidJpeg'));
  }

  let offset = 2;
  const front = [];   // APP0 (JFIF), kept first
  const rest = [];     // everything else we keep (EXIF, ICC, DQT, DHT, SOF, COM, ...)
  let tailStart = -1;

  while (offset < bytes.length - 1) {
    if (bytes[offset] !== 0xFF) break; // not a well-formed marker sequence; bail out and treat rest as tail
    const marker = bytes[offset + 1];

    if (marker === 0xDA) { // SOS: header segments are done
      tailStart = offset;
      break;
    }
    if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
      offset += 2; // markers with no length field
      continue;
    }

    const length = (bytes[offset + 2] << 8 | bytes[offset + 3]);
    const segmentEnd = offset + 2 + length;
    const segment = bytes.slice(offset, segmentEnd);

    if (marker === 0xE0) {
      front.push(segment); // APP0 / JFIF
    } else if (marker === 0xE1 && bytesEqual(segment, 4, XMP_SIGNATURE)) {
      // drop: stale XMP APP1, we regenerate it
    } else if (marker === 0xED && bytesEqual(segment, 4, PHOTOSHOP_SIGNATURE)) {
      // drop: stale Photoshop/IPTC APP13, we regenerate it
    } else {
      rest.push(segment);
    }

    offset = segmentEnd;
  }

  if (tailStart === -1) tailStart = offset; // fallback: no SOS found (unusual), keep remainder verbatim
  const tail = bytes.slice(tailStart);

  const xmpSegment = buildApp1XmpSegment(buildXmpPacket(meta));
  const iptcSegment = buildApp13IptcSegment(meta);

  const parts = [new Uint8Array([0xFF, 0xD8]), ...front, xmpSegment, iptcSegment, ...rest, tail];
  return new Blob([concatBytes(parts)], { type: 'image/jpeg' });
}

/**
 * Best-effort read of an existing embedded XMP title/description/subject
 * from a JPEG, used to pre-fill the UI for already-tagged files.
 */
function readJpegMetadata(arrayBuffer) {
  try {
    const bytes = new Uint8Array(arrayBuffer);
    let offset = 2;
    while (offset < bytes.length - 1) {
      if (bytes[offset] !== 0xFF) break;
      const marker = bytes[offset + 1];
      if (marker === 0xDA) break;
      if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) { offset += 2; continue; }
      const length = (bytes[offset + 2] << 8 | bytes[offset + 3]);
      const segmentEnd = offset + 2 + length;
      if (marker === 0xE1 && bytesEqual(bytes, offset + 4, XMP_SIGNATURE)) {
        const xmpBytes = bytes.slice(offset + 4 + XMP_SIGNATURE.length, segmentEnd);
        const xmp = new TextDecoder('utf-8').decode(xmpBytes);
        const title = (xmp.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/) || [])[1] || '';
        const desc = (xmp.match(/<dc:description>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/) || [])[1] || '';
        const subjectMatch = xmp.match(/<dc:subject>[\s\S]*?<rdf:Bag>([\s\S]*?)<\/rdf:Bag>/);
        const keywords = subjectMatch
          ? Array.from(subjectMatch[1].matchAll(/<rdf:li>([\s\S]*?)<\/rdf:li>/g)).map((m) => m[1].trim())
          : [];
        return { title: title.trim(), description: desc.trim(), keywords };
      }
      offset = segmentEnd;
    }
  } catch (e) { /* fall through */ }
  return { title: '', description: '', keywords: [] };
}
