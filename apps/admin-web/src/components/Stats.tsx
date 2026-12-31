type StatsProps = { values: Record<string, number> };

/** A row of cards with a number each. */
export const Stats = ({ values }: StatsProps) => (
  <dl className={"flex flex-wrap gap-[14px]"}>
    {Object.entries(values).map(([label, value]) => (
      <div
        key={label}
        className={
          "flex min-w-[140px] flex-1 flex-col gap-1.5 rounded-[12px] border border-line bg-white px-[18px] py-4 md:max-w-[190px]"
        }
      >
        <dt className={"text-xs font-semibold text-muted"}>{label}</dt>
        <dd className={"text-[26px] font-bold"}>{value}</dd>
      </div>
    ))}
  </dl>
);
