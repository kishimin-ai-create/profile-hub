import { SECTIONS } from "@profile-hub/types";
import { z } from "zod";

/** Only these protocols, because a `javascript:` address in a link would run on the public site. */
export const webAddress = z.url({ protocol: /^https?$/, normalize: true }).max(2000);

const mailAddress = z
  .url({ protocol: /^mailto$/, normalize: true, abort: true })
  .max(2000)
  .refine((url) => z.email().safeParse(new URL(url).pathname).success, "Enter an email address.");
/** Where a contact link may lead. */
export const linkAddress = z.union(
  [webAddress, mailAddress],
  "Enter a web address, or mailto: with an email address.",
);

export const section = z.enum(SECTIONS);
export const displayOrder = z.int().min(0);
export const id = z.int();
export const updatedAt = z.iso.datetime();

/** Text that a person has to enter. */
export const requiredText = (maximum: number) => z.string().trim().min(1).max(maximum);

export const idParameter = z.object({ id: z.coerce.number().int().positive() });
/** Every id of a list, in the new order. */
export const newOrder = z.array(z.int().positive());
