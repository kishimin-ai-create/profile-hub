import { type Section, SECTIONS } from "@profile-hub/types";

export const sections = Object.values(SECTIONS);

export const sectionLabels: Record<Section, string> = {
  engineering: "Engineering",
  hobby: "Hobby",
};
