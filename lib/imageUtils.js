/* Image-related helpers for the AI request only: base64 encoding and
   rasterization/downscaling. The Anthropic API caps an image's base64
   payload at 10 MB, and SVG isn't an accepted image type at all — so
   every image sent to the AI is rendered to a size-capped JPEG here.
   The original file (SVG, PNG, or JPEG) is never touched by this: it's
   only used to build the request, the saved/downloaded file is always
   built from the untouched original bytes. */

const ANTHROPIC_MAX_IMAGE_BASE64_CHARS = 10 * 1024 * 1024; // hard API limit (10,485,760)
const SAFE_IMAGE_BASE64_CHARS = 9.5 * 1024 * 1024;         // leave a margin under it

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(t('error.imageLoadFailed')));
    img.src = url;
  });
}

function canvasToJpegBase64(img, maxEdge, quality) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  // White backdrop: handles transparent PNG/SVG areas, and JPEG has no alpha anyway.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);
  return canvas.toDataURL('image/jpeg', quality).split(',')[1];
}

/**
 * @param {{kind:'svg', svgText:string}|{kind:'raster', url:string}} source
 * @returns {Promise<{base64:string, mediaType:'image/jpeg'}>}
 */
async function prepareImageForAi(source) {
  let img;
  if (source.kind === 'svg') {
    const blob = new Blob([source.svgText], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    try {
      img = await loadImageFromUrl(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else {
    img = await loadImageFromUrl(source.url);
  }

  // Progressively shrink until the base64 payload fits comfortably under
  // the API's 10 MB cap. 1568px is Anthropic's own recommended long edge
  // for vision quality/cost, so the first attempt is rarely downgraded.
  const attempts = [[1568, 0.85], [1200, 0.8], [1000, 0.75], [800, 0.7], [600, 0.6], [420, 0.5]];
  let base64 = null;
  for (const [edge, quality] of attempts) {
    base64 = canvasToJpegBase64(img, edge, quality);
    if (base64.length <= SAFE_IMAGE_BASE64_CHARS) break;
  }
  return { base64, mediaType: 'image/jpeg' };
}
