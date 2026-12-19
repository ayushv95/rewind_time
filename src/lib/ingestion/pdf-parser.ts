import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import type { IngestionLimits } from "@/types/ingestion";
import type { RawRecord } from "./normalize";
import { IngestionError } from "./errors";

// A separate process isolates native PDF dependencies from the Next.js server.
// This fixed program is trusted code; uploaded bytes are received only as data.
const parserProgram = `
console.log = console.warn = console.error = () => {};
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', async () => {
  let parser;
  let output;
  try {
    const config = JSON.parse(input);
    const { PDFParse } = require(config.modulePath);
    parser = new PDFParse({ data: new Uint8Array(Buffer.from(config.bytes, 'base64')), isEvalSupported: false, verbosity: 0, stopAtErrors: true });
    const info = await parser.getInfo();
    if (info.total > config.maxPages) {
      output = { error: 'PDF exceeds the page limit. Split the document and try again.' };
      return;
    }
    const pages = [];
    let chars = 0;
    for (let page = 1; page <= info.total; page++) {
      const result = await parser.getText({ partial: [page], pageJoiner: '' });
      const text = result.pages.map(item => item.text).join('\\n');
      chars += text.length;
      if (chars > config.maxChars || text.length > config.maxRecordChars) {
        output = { error: 'PDF extracted text exceeds the supported limit. Split the document and try again.' };
        return;
      }
      pages.push({ page, text });
    }
    output = { pages };
  } catch {
    output = { error: 'PDF could not be read. It may be corrupted or password-protected. Try an unlocked text-based export.' };
  } finally {
    if (parser) await parser.destroy().catch(() => {});
    process.stdout.write(JSON.stringify(output));
  }
});
`;

type PdfResult = { pages: { page: number; text: string }[]; error?: never } | { error: string; pages?: never };

export async function parsePdf(bytes: Uint8Array, limits: IngestionLimits): Promise<{ records: RawRecord[]; warnings: string[] }> {
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") throw new IngestionError("The PDF signature is missing. Export a valid PDF and try again.");
  const nodeRequire = createRequire(`${process.cwd()}/package.json`);
  const modulePath = nodeRequire.resolve("pdf-parse");
  const result = await new Promise<PdfResult>((resolve, reject) => {
    const child = spawn(process.execPath, ["--max-old-space-size=128", "--input-type=commonjs", "-e", parserProgram], {
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const output: Buffer[] = [];
    let outputBytes = 0;
    const timer = setTimeout(() => {
      reject(new IngestionError("PDF processing timed out. Try a smaller document."));
      child.kill();
    }, limits.timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => {
      outputBytes += chunk.byteLength;
      if (outputBytes > limits.maxTextChars * 6 + 65536) {
        reject(new IngestionError("PDF output exceeded the text limit. Split the document."));
        child.kill();
      } else output.push(chunk);
    });
    // Never forward parser diagnostics, which could contain document content.
    child.stderr.resume();
    child.stdin.on("error", () => {});
    child.once("error", () => { clearTimeout(timer); reject(new IngestionError("PDF processing could not start. Try a text export instead.")); });
    child.once("close", code => {
      clearTimeout(timer);
      if (code !== 0) { reject(new IngestionError("PDF processing stopped or exceeded available resources. Try a smaller text export.")); return; }
      try { resolve(JSON.parse(Buffer.concat(output).toString("utf8")) as PdfResult); }
      catch { reject(new IngestionError("PDF output could not be read. Try a text export instead.")); }
    });
    child.stdin.end(JSON.stringify({ bytes: Buffer.from(bytes).toString("base64"), modulePath, maxPages: Math.min(limits.maxPdfPages, limits.maxRecords), maxChars: limits.maxTextChars, maxRecordChars: limits.maxRecordChars }));
  });
  if (result.error !== undefined) throw new IngestionError(result.error);
  const emptyPages = result.pages.filter(page => !page.text.trim()).length;
  const records = result.pages.filter(page => page.text.trim()).map(({ page, text }): RawRecord => ({
    content: text, fields: {}, sourceLocator: { kind: "pdf", page },
  }));
  if (!records.length) throw new IngestionError("No extractable text was found. Scanned or image-only PDFs need OCR first; OCR is not available here.");
  return { records, warnings: [
    "PDF text is extracted by page. Reading order and tables may not be preserved; dates are left undated for review. Embedded attachments and images are not processed.",
    ...(emptyPages ? [`${emptyPages} page(s) contained no extractable text. Scanned pages need OCR; no text was invented.`] : []),
  ] };
}
