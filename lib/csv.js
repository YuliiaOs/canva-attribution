/* Builds the Canva-contributor-style metadata CSV for SVG files:
   filename,title,keywords,Artist,locale,description */

/**
 * A sortable, collision-safe file base for repeated exports on the same day,
 * e.g. "canva-20260904-143210".
 */
function timestampSlug() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function csvField(value) {
  const str = String(value == null ? '' : value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * @param {Array<{filename:string, title:string, keywords:string[], description:string}>} rows
 * @param {string} artist
 * @param {string} locale
 * @returns {string} full CSV text (UTF-8, no BOM — caller adds BOM when saving)
 */
function buildMetadataCsv(rows, artist, locale) {
  const header = ['filename', 'title', 'keywords', 'Artist', 'locale', 'description'];
  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push([
      csvField(row.filename),
      csvField(row.title),
      csvField((row.keywords || []).join(', ')),
      csvField(artist || ''),
      csvField(locale || 'en'),
      csvField(row.description || ''),
    ].join(','));
  }
  return lines.join('\r\n');
}
