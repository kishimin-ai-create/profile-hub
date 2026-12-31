import { stretchPassword } from "@profile-hub/utils/password";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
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

/** Signs in. The password itself never leaves the browser, only the key made from it. */
export const useStartSession = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: async ({ email, password }: Credentials) =>
      signIn({ email, passwordKey: await stretchPassword(email, password) }),
    onSuccess: () => router.navigate({ to: "/dashboard" }),
    meta: { showsErrors: true },
  });
};
