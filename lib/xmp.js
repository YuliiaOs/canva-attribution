/* Builds an XMP (Dublin Core) metadata packet, embedded into PNG (iTXt) and
   JPEG (APP1) files. Also reused for escaping text used inside the SVG
   metadata block. */

function xmlEscape(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * @param {{title:string, description:string, keywords:string[], creator?:string}} meta
 * @returns {string} a full XMP packet, ready to embed as text
 */
function buildXmpPacket(meta) {
  const title = xmlEscape(meta.title);
  const description = xmlEscape(meta.description);
  const keywords = (meta.keywords || []).map((k) => `      <rdf:li>${xmlEscape(k)}</rdf:li>`).join('\n');
  const creatorBlock = meta.creator
    ? `    <dc:creator>\n     <rdf:Seq>\n      <rdf:li>${xmlEscape(meta.creator)}</rdf:li>\n     </rdf:Seq>\n    </dc:creator>\n`
    : '';

  const BOM = String.fromCharCode(0xFEFF);
  return `<?xpacket begin="${BOM}" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="CanvaAttributionTool 1.0">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">${title}</rdf:li>
    </rdf:Alt>
   </dc:title>
   <dc:description>
    <rdf:Alt>
     <rdf:li xml:lang="x-default">${description}</rdf:li>
    </rdf:Alt>
   </dc:description>
   <dc:subject>
    <rdf:Bag>
${keywords}
    </rdf:Bag>
   </dc:subject>
${creatorBlock}  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}
