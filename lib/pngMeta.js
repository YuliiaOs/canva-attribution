/* Reads/writes PNG text metadata: legacy tEXt chunks (Title, Description,
   Author, Keywords) plus a proper embedded XMP packet via an iTXt chunk
   (keyword "XML:com.adobe.xmp"), which is what Adobe/most stock tools read. */

const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

function parsePngChunks(bytes) {
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) throw new Error(t('error.invalidPng'));
  }
  const chunks = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = (bytes[offset] << 24 | bytes[offset + 1] << 16 | bytes[offset + 2] << 8 | bytes[offset + 3]) >>> 0;
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    const dataStart = offset + 8;
    const data = bytes.slice(dataStart, dataStart + length);
    chunks.push({ type, data });
    offset = dataStart + length + 4; // skip CRC
    if (type === 'IEND') break;
  }
  return chunks;
}

function buildChunk(type, data) {
  const typeAndData = concatBytes([asciiBytes(type), data]);
  return concatBytes([u32be(data.length), typeAndData, u32be(crc32(typeAndData))]);
}

function buildITxtChunk(keyword, text) {
  const data = concatBytes([
    asciiBytes(keyword), new Uint8Array([0x00]),
    new Uint8Array([0x00]),       // compression flag: 0 = uncompressed
    new Uint8Array([0x00]),       // compression method: 0
    new Uint8Array([0x00]),       // language tag: empty, null-terminated
    new Uint8Array([0x00]),       // translated keyword: empty, null-terminated
    utf8Bytes(text),
  ]);
  return buildChunk('iTXt', data);
}

function textChunkKeyword(chunkData) {
  const nullIdx = chunkData.indexOf(0);
  if (nullIdx === -1) return '';
  return String.fromCharCode(...chunkData.slice(0, nullIdx));
}

/**
 * @param {ArrayBuffer} arrayBuffer original PNG bytes
 * @param {{title:string, description:string, keywords:string[], creator?:string}} meta
 * @returns {Blob} a new PNG with metadata written in
 */
function writePngMetadata(arrayBuffer, meta) {
  const bytes = new Uint8Array(arrayBuffer);
  const chunks = parsePngChunks(bytes);

  const managedKeywords = new Set(['Title', 'Description', 'Author', 'Keywords', 'XML:com.adobe.xmp']);
  const kept = chunks.filter((c) => {
    if (c.type !== 'tEXt' && c.type !== 'iTXt' && c.type !== 'zTXt') return true;
    return !managedKeywords.has(textChunkKeyword(c.data));
  });

  const keywordsStr = (meta.keywords || []).join(', ');
  const newTextChunks = [
    buildITxtChunk('Title', meta.title || ''),
    buildITxtChunk('Description', meta.description || ''),
    buildITxtChunk('Keywords', keywordsStr),
  ];
  if (meta.creator) newTextChunks.push(buildITxtChunk('Author', meta.creator));
  newTextChunks.push(buildITxtChunk('XML:com.adobe.xmp', buildXmpPacket(meta)));

  // Reassemble: signature, IHDR first, then our new text chunks, then
  // everything else in original order (PLTE/IDAT/etc.), IEND last.
  const ihdr = kept.find((c) => c.type === 'IHDR');
  const others = kept.filter((c) => c.type !== 'IHDR');

  const parts = [new Uint8Array(PNG_SIGNATURE)];
  if (ihdr) parts.push(buildChunk(ihdr.type, ihdr.data));
  for (const c of newTextChunks) parts.push(c);
  for (const c of others) parts.push(buildChunk(c.type, c.data));

  return new Blob([concatBytes(parts)], { type: 'image/png' });
}

/**
 * Best-effort read of Title/Description/Keywords tEXt/iTXt chunks.
 */
function readPngMetadata(arrayBuffer) {
  try {
    const bytes = new Uint8Array(arrayBuffer);
    const chunks = parsePngChunks(bytes);
    const result = { title: '', description: '', keywords: [] };
    for (const c of chunks) {
      if (c.type !== 'tEXt' && c.type !== 'iTXt') continue;
      const keyword = textChunkKeyword(c.data);
      if (keyword === 'Title' || keyword === 'Description') {
        const rest = c.data.slice(keyword.length + 1);
        const text = c.type === 'iTXt'
          ? new TextDecoder('utf-8').decode(rest.slice(4)) // skip flags+lang+translated nulls (approx)
          : String.fromCharCode(...rest);
        if (keyword === 'Title') result.title = text.trim();
        else result.description = text.trim();
      } else if (keyword === 'Keywords') {
        const rest = c.data.slice(keyword.length + 1);
        const text = c.type === 'iTXt'
          ? new TextDecoder('utf-8').decode(rest.slice(4))
          : String.fromCharCode(...rest);
        result.keywords = text.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    return result;
  } catch (e) {
    return { title: '', description: '', keywords: [] };
  }
}
