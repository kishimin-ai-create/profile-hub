export type ErrorCode =
  | "invalid_input"
  | "sign_in_failed"
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "too_many_attempts";

export type InvalidField = Readonly<{ field: string; reason: string }>;

/** A failure that the caller may know about. Everything else is unexpected. */
export class ApplicationError extends Error {
  readonly code: ErrorCode;
  readonly fields: readonly InvalidField[];

  /** Names the kind of failure, and the fields when the input is wrong. */
  constructor(code: ErrorCode, message: string, fields: readonly InvalidField[] = []) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}
