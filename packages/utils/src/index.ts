import { SECTIONS, type Section } from "@profile-hub/types";

/**
 * Narrows an arbitrary string to a known section. Sections are untrusted input
 * in both applications: a route segment in one, a stored value in the other.
 */
export const isSection = (value: string): value is Section => Object.hasOwn(SECTIONS, value);

export { normalizeEmail, stretchPassword } from "./stretch-password";
