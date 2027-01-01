import { useState } from "react";
import { Button } from "./Button";
import { ConfirmDialog } from "./ConfirmDialog";

type DeleteButtonProps = { name: string; onDelete: () => void };

/** Deletes only after a confirmation, because nothing can be restored. */
export const DeleteButton = ({ name, onDelete }: DeleteButtonProps) => {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <>
      <Button
        appearance={"secondary"}
        aria-label={`「${name}」を削除`}
        onClick={() => {
          setIsAsking(true);
        }}
      >
        {"削除"}
      </Button>
      {isAsking && (
        <ConfirmDialog
          title={`「${name}」を削除しますか？`}
          description={"削除すると元に戻せません。"}
          labels={["キャンセル", "削除する"]}
          onAnswer={(isConfirmed) => {
            setIsAsking(false);
            if (isConfirmed) {
              onDelete();
            }
          }}
        />
      )}
    </>
  );
};
