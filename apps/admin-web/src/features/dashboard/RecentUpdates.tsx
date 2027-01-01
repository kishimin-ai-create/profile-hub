import type { Update } from "./recent-updates";
import { EmptyMessage } from "@/components/EmptyMessage";

type RecentUpdatesProps = { updates: readonly Update[] };

const time = new Intl.DateTimeFormat("ja-JP", { dateStyle: "medium", timeStyle: "short" });

export const RecentUpdates = ({ updates }: RecentUpdatesProps) => (
  <section aria-label={"最近の更新"} className={"flex flex-col gap-3"}>
    <h2 className={"text-lg font-bold"}>{"最近の更新"}</h2>
    {updates.length === 0 ? (
      <EmptyMessage />
    ) : (
      <ul className={"divide-y divide-line rounded-[14px] border border-line bg-white"}>
        {updates.map(({ key, name, kind, updatedAt }) => (
          <li key={key} className={"flex flex-col gap-1 px-5 py-4 break-words"}>
            <p className={"text-[15px] font-semibold"}>{name}</p>
            <p className={"text-xs text-muted"}>
              {`${kind}・`}
              <time dateTime={updatedAt}>{time.format(new Date(updatedAt))}</time>
            </p>
          </li>
        ))}
      </ul>
    )}
  </section>
);
