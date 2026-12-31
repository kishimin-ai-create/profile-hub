import { Button } from "./Button";
import { messageOf } from "@/lib/api-error";

type ErrorMessageProps = { error: unknown; onRetry: () => void };

/** Takes the place of content that could not be loaded. */
export const ErrorMessage = ({ error, onRetry }: ErrorMessageProps) => (
  <div role={"alert"} className={"flex flex-col items-start gap-4 p-6"}>
    <p>{messageOf(error)}</p>
    <Button appearance={"secondary"} onClick={onRetry}>
      {"もう一度読み込む"}
    </Button>
  </div>
);
