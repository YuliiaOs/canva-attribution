/* Small binary-buffer helpers shared by the PNG/JPEG metadata writers. */

function u32be(n) {
  const b = new Uint8Array(4);
  b[0] = (n >>> 24) & 0xFF;
  b[1] = (n >>> 16) & 0xFF;
  b[2] = (n >>> 8) & 0xFF;
  b[3] = n & 0xFF;
  return b;
}

function u16be(n) {
  return new Uint8Array([(n >>> 8) & 0xFF, n & 0xFF]);
}

function concatBytes(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function asciiBytes(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xFF;
  return out;
}

function utf8Bytes(str) {
  return new TextEncoder().encode(str);
}

function bytesEqual(a, aStart, bStr) {
  // Compares `bStr` (an ASCII/latin1 string) against `a` starting at aStart.
  if (aStart + bStr.length > a.length) return false;
  for (let i = 0; i < bStr.length; i++) {
    if (a[aStart + i] !== bStr.charCodeAt(i)) return false;
  }
  return true;
}
