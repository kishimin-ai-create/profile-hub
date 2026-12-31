import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { ErrorMessage } from "@/components/ErrorMessage";
import { PageHeading } from "@/components/PageHeading";

/** Instead of a screen whose guard or data failed. Trying again starts with the guard. */
export const LoadError = ({ error }: ErrorComponentProps) => {
  const router = useRouter();

  return <ErrorMessage error={error} onRetry={() => void router.invalidate()} />;
};

export const NotFound = () => <PageHeading>{"ページが見つかりません"}</PageHeading>;
