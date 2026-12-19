export class IngestionError extends Error {
  constructor(message: string, public readonly status = 422) {
    super(message);
    this.name = "IngestionError";
  }
}

export function safeError(error: unknown): string {
  return error instanceof IngestionError ? error.message : "This file could not be processed. Check its format and try a fresh export.";
}
