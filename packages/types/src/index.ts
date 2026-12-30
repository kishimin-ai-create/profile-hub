/**
 * The two halves of the public site. A contact link belongs to exactly one, so
 * the hobby pages never receive the engineering contact details. A section is a
 * value, so that adding one needs no new table, endpoint, or screen.
 */
export const SECTIONS = {
  engineering: "engineering",
  hobby: "hobby",
} as const;

export type Section = (typeof SECTIONS)[keyof typeof SECTIONS];
