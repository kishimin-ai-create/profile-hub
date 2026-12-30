import { SECTIONS } from "@profile-hub/types";
import { isSection } from "@profile-hub/utils";

/**
 * Placeholder shell for the public site. It only shows that the toolchain and the
 * shared workspace packages resolve end to end.
 */
export const App = () => {
  const sections = Object.values(SECTIONS).filter(isSection);

  return <p>{`profile-hub — sections: ${sections.join(", ")}`}</p>;
};
