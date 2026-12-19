export class ProviderError extends Error {
  constructor(
    public readonly code:
      | "configuration"
      | "quota"
      | "timeout"
      | "unavailable"
      | "invalid"
      | "refusal",
    message: string,
  ) {
    super(message);
  }
}
export interface AIProvider {
  interpret(context: unknown): Promise<unknown>;
}
