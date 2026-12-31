import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { type Credentials, describeRefusal, startSession } from "./start-session";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";

const credentialsSchema = z.object({
  email: z
    .email({
      error: ({ input }) =>
        input === ""
          ? "メールアドレスを入力してください。"
          : "メールアドレスの形式で入力してください。",
    })
    .max(254, "メールアドレスは 254 文字以内で入力してください。"),
  password: z.string().min(1, "パスワードを入力してください。"),
});

type LoginFormProps = { onSignedIn: () => Promise<void> };

export const LoginForm = ({ onSignedIn }: LoginFormProps) => {
  const { register, handleSubmit, setError, setFocus, formState } = useForm<Credentials>({
    resolver: zodResolver(credentialsSchema),
  });
  const { errors, isSubmitting } = formState;
  const submit = handleSubmit(async (credentials) => {
    try {
      await startSession(credentials);
      await onSignedIn();
    } catch (error) {
      setError("root", { message: describeRefusal(error) });
      setFocus("password");
    }
  });

  return (
    <form noValidate className={"flex flex-col gap-5"} onSubmit={(event) => void submit(event)}>
      {errors.root && (
        <p role={"alert"} className={"text-sm text-danger"}>
          {errors.root.message}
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
