/* Reads/writes the Dublin-Core RDF metadata block inside an SVG file
   (<metadata><rdf:RDF>...<dc:title>/<dc:description>/<dc:subject>...). */

const NS = {
  svg: 'http://www.w3.org/2000/svg',
  rdf: 'http://www.w3.org/1999/02/22-rdf-syntax-ns#',
  dc: 'http://purl.org/dc/elements/1.1/',
};

/**
 * @param {string} svgText original SVG source
 * @param {{title:string, description:string, keywords:string[], creator?:string}} meta
 * @returns {string} SVG source with metadata written/replaced
 */
function writeSvgMetadata(svgText, meta) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error(t('error.invalidSvg'));
  }

  const root = doc.documentElement;

  // Drop any existing <metadata> element(s) so re-saving doesn't duplicate blocks.
  Array.from(root.getElementsByTagNameNS(NS.svg, 'metadata')).forEach((el) => el.remove());

  const metadataEl = doc.createElementNS(NS.svg, 'metadata');

  const rdfRoot = doc.createElementNS(NS.rdf, 'rdf:RDF');
  rdfRoot.setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:rdf', NS.rdf);

  const description = doc.createElementNS(NS.rdf, 'rdf:Description');
  description.setAttributeNS('http://www.w3.org/2000/xmlns/', 'xmlns:dc', NS.dc);
  description.setAttribute('rdf:about', '');

  // dc:title
  const titleEl = doc.createElementNS(NS.dc, 'dc:title');
  const titleAlt = doc.createElementNS(NS.rdf, 'rdf:Alt');
  const titleLi = doc.createElementNS(NS.rdf, 'rdf:li');
  titleLi.setAttribute('xml:lang', 'x-default');
  titleLi.textContent = meta.title || '';
  titleAlt.appendChild(titleLi);
  titleEl.appendChild(titleAlt);

  // dc:description
  const descEl = doc.createElementNS(NS.dc, 'dc:description');
  const descAlt = doc.createElementNS(NS.rdf, 'rdf:Alt');
  const descLi = doc.createElementNS(NS.rdf, 'rdf:li');
  descLi.setAttribute('xml:lang', 'x-default');
  descLi.textContent = meta.description || '';
  descAlt.appendChild(descLi);
  descEl.appendChild(descAlt);

  // dc:subject (keywords), one <rdf:li> per keyword
  const subjectEl = doc.createElementNS(NS.dc, 'dc:subject');
  const bag = doc.createElementNS(NS.rdf, 'rdf:Bag');
  for (const kw of (meta.keywords || [])) {
    const li = doc.createElementNS(NS.rdf, 'rdf:li');
    li.textContent = kw;
    bag.appendChild(li);
  }
  subjectEl.appendChild(bag);

  description.appendChild(titleEl);
  description.appendChild(descEl);
  description.appendChild(subjectEl);

  if (meta.creator) {
    const creatorEl = doc.createElementNS(NS.dc, 'dc:creator');
    const seq = doc.createElementNS(NS.rdf, 'rdf:Seq');
    const li = doc.createElementNS(NS.rdf, 'rdf:li');
    li.textContent = meta.creator;
    seq.appendChild(li);
    creatorEl.appendChild(seq);
    description.appendChild(creatorEl);
  }

  rdfRoot.appendChild(description);
  metadataEl.appendChild(rdfRoot);

  // <metadata> should be the first child of <svg>, matching common tooling
  // conventions (Illustrator, etc.) and the sample file provided.
  root.insertBefore(metadataEl, root.firstChild);

  const serializer = new XMLSerializer();
  let out = serializer.serializeToString(doc);

  // XMLSerializer sometimes drops the outer xmlns:svg on the root when it's
  // already the default namespace; make sure we didn't lose it.
  if (!/xmlns=/.test(out)) {
    out = out.replace('<svg ', `<svg xmlns="${NS.svg}" `);
  }

  return out;
}

/**
 * Best-effort read of existing title/description/keywords from an SVG's
 * metadata block, used to pre-fill the UI when a file already has data
 * (e.g. re-opening a previously processed file).
 */
function readSvgMetadata(svgText) {
  try {
    const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
    const title = doc.getElementsByTagNameNS(NS.dc, 'title')[0];
    const desc = doc.getElementsByTagNameNS(NS.dc, 'description')[0];
    const subject = doc.getElementsByTagNameNS(NS.dc, 'subject')[0];
    const titleText = title ? (title.querySelector('li')?.textContent || '').trim() : '';
    const descText = desc ? (desc.querySelector('li')?.textContent || '').trim() : '';
    const keywords = subject
      ? Array.from(subject.getElementsByTagNameNS(NS.rdf, 'li')).map((li) => li.textContent.trim()).filter(Boolean)
      : [];
    return { title: titleText, description: descText, keywords };
  } catch (e) {
    return { title: '', description: '', keywords: [] };
  }
}
