import { useBlocker } from "@tanstack/react-router";
import { ConfirmDialog } from "./ConfirmDialog";

type UnsavedChangesProps = { hasChanges: boolean };

/** Warns before a change gets lost: inside the console, and when the page is closed or reloaded. */
export const UnsavedChanges = ({ hasChanges }: UnsavedChangesProps) => {
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: () => hasChanges,
    enableBeforeUnload: hasChanges,
    withResolver: true,
  });

  return (
    <ConfirmDialog
      isOpen={status === "blocked"}
      title={"保存していない変更があります"}
      description={"このまま移動すると、変更は失われます。"}
      labels={["編集を続ける", "変更を破棄する"]}
      onAnswer={(isConfirmed) => {
        (isConfirmed ? proceed : reset)?.();
      }}
    />
  );
};
