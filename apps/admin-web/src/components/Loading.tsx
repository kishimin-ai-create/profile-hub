/** Says that something is on its way, also to assistive technology. */
export const Loading = () => (
  <p role={"status"} className={"p-6 text-muted"}>
    {"読み込んでいます…"}
  </p>
);
