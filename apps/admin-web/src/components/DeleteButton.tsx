import {
  Action,
  Cancel,
  Content,
  Description,
  Overlay,
  Portal,
  Root,
  Title,
  Trigger,
} from "@radix-ui/react-alert-dialog";
import { Button } from "./Button";

type DeleteButtonProps = { name: string; onDelete: () => void };

/** Deletes only after a confirmation, because nothing can be restored. */
export const DeleteButton = ({ name, onDelete }: DeleteButtonProps) => (
  <Root>
    <Trigger asChild>
      <Button appearance={"secondary"} aria-label={`「${name}」を削除`}>
        {"削除"}
      </Button>
    </Trigger>
    <Portal>
      <Overlay className={"fixed inset-0 bg-ink/50"} />
      <Content
        className={
          "fixed inset-x-5 top-1/2 mx-auto flex max-w-[430px] -translate-y-1/2 flex-col gap-4 rounded-[14px] border border-line bg-white p-6"
        }
      >
        <Title className={"text-[17px] font-bold break-words"}>
          {`「${name}」を削除しますか？`}
        </Title>
        <Description className={"text-sm text-muted"}>{"削除すると元に戻せません。"}</Description>
        <div className={"flex justify-end gap-2"}>
          <Cancel asChild>
            <Button appearance={"secondary"}>{"キャンセル"}</Button>
          </Cancel>
          <Action asChild>
            <Button onClick={onDelete}>{"削除する"}</Button>
          </Action>
        </div>
      </Content>
    </Portal>
  </Root>
);
