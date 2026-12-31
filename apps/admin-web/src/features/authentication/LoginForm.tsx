import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { describeRefusal, useStartSession } from "./use-start-session";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";

const credentialsSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "メールアドレスを入力してください。")
    .pipe(z.email("メールアドレスの形式で入力してください。")),
  password: z.string().min(1, "パスワードを入力してください。"),
});

export const LoginForm = () => {
  const { mutateAsync: startSession, error } = useStartSession();
  const { register, handleSubmit, formState } = useForm({
    defaultValues: { email: "", password: "" },
    resolver: zodResolver(credentialsSchema),
  });
  const { errors, isSubmitting } = formState;
  // The mutation keeps the failure, and the form shows it.
  const submit = handleSubmit((credentials) => startSession(credentials).catch(() => undefined));

  return (
    <form noValidate className={"flex flex-col gap-5"} onSubmit={(event) => void submit(event)}>
      {error && !isSubmitting && (
        <p role={"alert"} className={"text-sm text-danger"}>
          {describeRefusal(error)}
        </p>
      )}

      <TextField
        label={"メールアドレス"}
        type={"email"}
        autoComplete={"username"}
        error={errors.email?.message}
        {...register("email")}
      />

      <TextField
        label={"パスワード"}
        type={"password"}
        autoComplete={"current-password"}
        error={errors.password?.message}
        {...register("password")}
      />

      <Button type={"submit"} disabled={isSubmitting}>
        {isSubmitting ? "ログインしています…" : "ログイン"}
      </Button>
    </form>
  );
};
