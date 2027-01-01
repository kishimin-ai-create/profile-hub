import {
  Action,
  Cancel,
  Content,
  Description,
  Overlay,
  Portal,
  Root,
  Title,
} from "@radix-ui/react-alert-dialog";
import { Button } from "./Button";

type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  description: string;
  /** What the two buttons say. The first one leaves everything as it is. */
  labels: readonly [cancel: string, confirm: string];
  onAnswer: (isConfirmed: boolean) => void;
};

/** Asks before something that cannot be taken back. */
export const ConfirmDialog = ({
  isOpen,
  title,
  description,
  labels: [cancel, confirm],
  onAnswer,
}: ConfirmDialogProps) => (
  <Root open={isOpen}>
    <Portal>
      <Overlay className={"fixed inset-0 bg-ink/50"} />
      <Content
        className={
          "fixed inset-x-5 top-1/2 mx-auto flex max-w-[430px] -translate-y-1/2 flex-col gap-4 rounded-[14px] border border-line bg-white p-6"
        }
        onEscapeKeyDown={() => {
          onAnswer(false);
        }}
      >
        <Title className={"text-[17px] font-bold break-words"}>{title}</Title>
        <Description className={"text-sm text-muted"}>{description}</Description>
        <div className={"flex flex-wrap justify-end gap-2"}>
          <Cancel asChild>
            <Button
              appearance={"secondary"}
              onClick={() => {
                onAnswer(false);
              }}
            >
              {cancel}
            </Button>
          </Cancel>
          <Action asChild>
            <Button
              onClick={() => {
                onAnswer(true);
              }}
            >
              {confirm}
            </Button>
          </Action>
        </div>
      </Content>
    </Portal>
  </Root>
);
