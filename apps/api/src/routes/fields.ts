import { SECTIONS } from "@profile-hub/types";
import { z } from "zod";

/** Only these protocols, because a `javascript:` address in a link would run on the public site. */
export const webAddress = z.url({ protocol: /^https?$/, normalize: true }).max(2000);

export const section = z.enum(SECTIONS);
export const displayOrder = z.int().min(0);

/** Text that a person has to enter. */
export const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);

export const idParameter = z.object({ id: z.coerce.number().int().positive() });
/** Every id of a list, in the new order. */
export const newOrder = z.array(z.int().positive());
