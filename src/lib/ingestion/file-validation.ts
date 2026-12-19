import type { FileFormat, IngestionLimits } from "@/types/ingestion";
import { IngestionError } from "./errors";

const mimeTypes: Record<FileFormat, readonly string[]> = {
  csv: ["text/csv", "application/csv", "application/vnd.ms-excel", "text/plain"],
  txt: ["text/plain"],
  json: ["application/json", "text/json", "text/plain"],
  pdf: ["application/pdf"],
};

export function validateFile(file: Pick<File, "name" | "size" | "type">, limits: IngestionLimits): FileFormat {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !Object.hasOwn(mimeTypes, extension)) throw new IngestionError("Unsupported file type. Use CSV, TXT, JSON, or PDF.");
  if (!file.name || file.name.length > 180 || /[\x00-\x1f/\\]/.test(file.name)) throw new IngestionError("Use a filename under 180 characters without control characters or path separators.");
  if (!file.size) throw new IngestionError("This file is empty. Choose a file containing records.");
  if (file.size > limits.maxFileBytes) throw new IngestionError(`File exceeds the ${limits.maxFileBytes / 1024 / 1024} MB limit.`);
  const format = extension as FileFormat;
  const mime = file.type.toLowerCase().split(";")[0];
  if (mime && mime !== "application/octet-stream" && !mimeTypes[format].includes(mime)) {
    throw new IngestionError("The file type does not match its extension. Export the file again in a supported format.");
  }
  return format;
}

export function decodeText(bytes: Uint8Array): string {
  let text: string;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new IngestionError("Text files must use UTF-8 encoding. Export this file as UTF-8 and try again."); }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) throw new IngestionError("This file contains binary or unsupported control characters; use a UTF-8 text export.");
  if (/^\s*(%PDF-|PK\x03\x04|MZ|<!doctype\s+html|<html\b)/i.test(text)) throw new IngestionError("The file contents do not match a supported text export.");
  return text;
}
