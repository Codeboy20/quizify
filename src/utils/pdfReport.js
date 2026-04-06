const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const PAGE_MARGIN_X = 48;
const PAGE_TOP = 790;
const LINE_HEIGHT = 18;
const MAX_LINE_LENGTH = 82;

const normalizeText = (text) =>
  String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapePdfText = (text) =>
  normalizeText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const wrapLine = (line, maxLength = MAX_LINE_LENGTH) => {
  const cleanLine = normalizeText(line);

  if (cleanLine.length <= maxLength) {
    return [cleanLine];
  }

  const words = cleanLine.split(' ');
  const wrappedLines = [];
  let currentLine = '';

  words.forEach((word) => {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (nextLine.length > maxLength) {
      if (currentLine) {
        wrappedLines.push(currentLine);
      }

      currentLine = word;
      return;
    }

    currentLine = nextLine;
  });

  if (currentLine) {
    wrappedLines.push(currentLine);
  }

  return wrappedLines;
};

const createPages = (lines) => {
  const pages = [];
  let currentPage = [];

  lines.forEach((line) => {
    const wrappedLines = wrapLine(line);

    wrappedLines.forEach((wrappedLine) => {
      if (currentPage.length === 40) {
        pages.push(currentPage);
        currentPage = [];
      }

      currentPage.push(wrappedLine);
    });
  });

  if (currentPage.length) {
    pages.push(currentPage);
  }

  return pages;
};

const buildContentStream = (lines) => {
  const operations = ['BT', '/F1 12 Tf'];

  lines.forEach((line, index) => {
    const y = PAGE_TOP - index * LINE_HEIGHT;
    operations.push(`1 0 0 1 ${PAGE_MARGIN_X} ${y} Tm (${escapePdfText(line)}) Tj`);
  });

  operations.push('ET');
  return operations.join('\n');
};

const buildPdf = (pages) => {
  const objects = [];
  const pageObjectIds = [];
  let nextObjectId = 4;

  pages.forEach((pageLines) => {
    const contentStream = buildContentStream(pageLines);
    const contentObjectId = nextObjectId++;
    const pageObjectId = nextObjectId++;

    objects[contentObjectId] = `<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream`;
    objects[pageObjectId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`;

    pageObjectIds.push(pageObjectId);
  });

  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  let pdfContent = '%PDF-1.4\n';
  const offsets = [0];

  for (let index = 1; index < objects.length; index += 1) {
    offsets[index] = pdfContent.length;
    pdfContent += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }

  const xrefOffset = pdfContent.length;
  pdfContent += `xref\n0 ${objects.length}\n`;
  pdfContent += '0000000000 65535 f \n';

  for (let index = 1; index < objects.length; index += 1) {
    pdfContent += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }

  pdfContent += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return pdfContent;
};

export const downloadQuizReportPdf = ({ fileName, lines }) => {
  const pages = createPages(lines);
  const pdfString = buildPdf(pages);
  const blob = new Blob([pdfString], { type: 'application/pdf' });
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = downloadUrl;
  anchor.download = fileName;
  anchor.click();

  URL.revokeObjectURL(downloadUrl);
};
