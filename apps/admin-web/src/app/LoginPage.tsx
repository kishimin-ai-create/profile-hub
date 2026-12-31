import { useNavigate } from "@tanstack/react-router";
import { LoginForm } from "@/features/authentication/LoginForm";

export const LoginPage = () => {
  const navigate = useNavigate();

  return (
    <main className={"flex min-h-dvh items-center justify-center p-5"}>
      <div
        className={
          "flex w-full max-w-[430px] flex-col gap-5 rounded-[18px] border border-line bg-white p-6 md:p-10"
        }
      >
        <p className={"text-lg font-bold"}>{"profile—hub"}</p>
        <h1 className={"text-[28px] font-bold"}>{"管理画面にログイン"}</h1>
        <p className={"text-[13px] text-muted"}>{"管理者アカウントで続行します。"}</p>
        <LoginForm onSignedIn={() => navigate({ to: "/dashboard" })} />
      </div>
    </main>
  );
};
