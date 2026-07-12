function pad2(n) {
  return String(n).padStart(2, "0");
}

function escapePdfString(text = "") {
  return String(text)
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)")
    .replaceAll("\r", "")
    .replaceAll("\n", "\\n");
}

function formatPdfDate(date = new Date()) {
  const d = new Date(date);
  return `D:${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
}

/**
 * Minimal, dependency-free PDF generator for simple text documents.
 * Produces a single-page A4 PDF with Helvetica and line wrapping by caller (i.e. pass lines).
 */
export function createSimpleTextPdf({ title = "Document", lines = [] } = {}) {
  const pageWidth = 595.28; // A4 points
  const pageHeight = 841.89;
  const margin = 40;
  const fontSize = 12;
  const lineHeight = 16;

  const safeLines = Array.isArray(lines) ? lines : [];
  const startY = pageHeight - margin - fontSize;

  const contentParts = [];
  contentParts.push("BT");
  contentParts.push(`/F1 ${fontSize} Tf`);
  contentParts.push(`${margin} ${startY} Td`);

  safeLines.forEach((line, idx) => {
    const escaped = escapePdfString(line ?? "");
    if (idx === 0) {
      contentParts.push(`(${escaped}) Tj`);
    } else {
      contentParts.push(`0 -${lineHeight} Td`);
      contentParts.push(`(${escaped}) Tj`);
    }
  });
  contentParts.push("ET");

  const contentStream = contentParts.join("\n");

  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length; // 1-based index
  };

  const now = formatPdfDate(new Date());

  // 1: Catalog
  const catalogId = addObj(`<< /Type /Catalog /Pages 2 0 R >>`);
  // 2: Pages
  const pagesId = addObj(`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`);
  // 3: Page
  const pageId = addObj(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`
  );
  // 4: Font
  const fontId = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);
  // 5: Content stream
  const contentId = addObj(`<< /Length ${new TextEncoder().encode(contentStream).length} >>\nstream\n${contentStream}\nendstream`);
  // 6: Info
  const infoId = addObj(
    `<< /Title (${escapePdfString(title)}) /Creator (Engineering-System-Frontend) /Producer (simplePdf) /CreationDate (${now}) >>`
  );

  // Build final PDF with xref
  const chunks = [];
  chunks.push("%PDF-1.4\n");

  const offsets = [0]; // object 0 placeholder
  let offset = chunks.join("").length;

  objects.forEach((body, idx) => {
    const objNum = idx + 1;
    const objText = `${objNum} 0 obj\n${body}\nendobj\n`;
    offsets[objNum] = offset;
    chunks.push(objText);
    offset += objText.length;
  });

  const xrefStart = offset;
  chunks.push(`xref\n0 ${objects.length + 1}\n`);
  chunks.push(`0000000000 65535 f \n`);
  for (let i = 1; i <= objects.length; i += 1) {
    const off = String(offsets[i] || 0).padStart(10, "0");
    chunks.push(`${off} 00000 n \n`);
  }

  chunks.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  const pdfText = chunks.join("");
  const pdfBytes = new TextEncoder().encode(pdfText);
  return new Blob([pdfBytes], { type: "application/pdf" });
}

