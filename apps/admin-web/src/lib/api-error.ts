import { isAxiosError } from "axios";
import type { Error as ApiError } from "@/models";

const bodyOf = (error: unknown) =>
  isAxiosError<Partial<ApiError> | undefined>(error) ? error.response?.data?.error : undefined;

/** The kind of failure that the API named, if it answered at all. */
export const codeOf = (error: unknown) => bodyOf(error)?.code;

/** The names of the fields that the API refused. */
export const invalidFieldsOf = (error: unknown) =>
  bodyOf(error)?.fields.map(({ field }) => field) ?? [];

/** The session has ended, or there never was one. A failed sign-in is something else. */
export const isUnauthenticated = (error: unknown) => codeOf(error) === "unauthenticated";

/** What to tell a person who can do nothing but try again. */
export const messageOf = (error: unknown) =>
  isAxiosError(error) && error.response === undefined
    ? "サーバーに接続できませんでした。通信環境を確認して、もう一度お試しください。"
    : "サーバーで問題が起きました。時間をおいて、もう一度お試しください。";
