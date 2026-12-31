import { stretchPassword } from "@profile-hub/utils/password";
import { signIn } from "@/api/endpoints/authentication/authentication";
import { codeOf, messageOf } from "@/lib/api-error";

export type Credentials = { email: string; password: string };

const refusals = new Map<string | undefined, string>([
  ["sign_in_failed", "メールアドレスまたはパスワードが違います。"],
  [
    "too_many_attempts",
    "ログインの失敗が続きました。15 分ほど待ってから、もう一度お試しください。",
  ],
]);

/** Says why signing in failed, but never whether the email address is registered. */
export const describeRefusal = (error: unknown) => refusals.get(codeOf(error)) ?? messageOf(error);

/**
 * Sends only the key made from the password, never the password itself. This is no mutation of the
 * query client, because that would keep the password in its cache.
 */
export const startSession = async ({ email, password }: Credentials) => {
  await signIn({ email, passwordKey: await stretchPassword(email, password) });
};
