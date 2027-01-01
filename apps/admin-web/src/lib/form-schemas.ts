import { SECTIONS } from "@profile-hub/types";
import { z } from "zod";

const addressMessage = "http:// または https:// で始まる URL を入力してください。";
const tooLong = "URL は 2000 文字以内で入力してください。";
const address = z.url({ protocol: /^https?$/, error: addressMessage }).max(2000, tooLong);

/** The same limits as in the API, with reasons in Japanese. */
export const requiredText = (label: string, maximum: number) =>
  z
    .string()
    .trim()
    .min(1, `${label}を入力してください。`)
    .max(maximum, `${label}は ${maximum} 文字以内で入力してください。`);

export const requiredAddress = address;

/** An empty field means that there is no address. */
export const optionalAddress = z
  .string()
  .trim()
  .transform((text) => (text === "" ? null : text))
  .pipe(address.nullable());

const mailAddress = z
  .url({ protocol: /^mailto$/, abort: true })
  .refine((url) => z.email().safeParse(new URL(url).pathname).success);

/** Where a contact link may lead. One reason covers both kinds of address. */
export const linkAddress = z
  .string()
  .trim()
  .max(2000, tooLong)
  .refine((text) => z.union([address, mailAddress]).safeParse(text).success, {
    message: "http://、https:// または mailto: で始まる正しい宛先を入力してください。",
  });

export const requiredSection = z.enum(SECTIONS, "分野を選んでください。");

/** How a list of names stands in its field, with commas as in the Figma file. */
export const joinNames = (names: readonly string[]) => names.join(", ");

const splitNames = (text: string) =>
  text
    .split(/[,、\n]/)
    .map((name) => name.trim())
    .filter((name) => name !== "");

/** A stored name may contain a comma, so names that nobody edited stay as they are. */
export const nameList = (stored: readonly string[]) =>
  z
    .string()
    .transform((text) => (text === joinNames(stored) ? [...stored] : splitNames(text)))
    .pipe(
      z
        .array(z.string())
        .min(1, "技術を 1 つ以上入力してください。")
        .max(50, "技術は 50 個以内で入力してください。")
        .refine((names) => names.every(({ length }) => length <= 50), {
          message: "技術の名前は、それぞれ 50 文字以内で入力してください。",
        }),
    );
