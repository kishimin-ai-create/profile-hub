import { SECTIONS } from "@profile-hub/types";
import { z } from "zod";

const addressMessage = "http:// または https:// で始まる URL を入力してください。";
const address = z
  .url({ protocol: /^https?$/, error: addressMessage })
  .max(2000, "URL は 2000 文字以内で入力してください。");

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

export const requiredSection = z.enum(SECTIONS, "分野を選んでください。");

/** Names with commas between them, as the Figma file shows them. */
export const nameList = z
  .string()
  .transform((text) =>
    text
      .split(/[,、\n]/)
      .map((name) => name.trim())
      .filter((name) => name !== ""),
  )
  .pipe(
    z
      .array(z.string())
      .min(1, "技術を 1 つ以上入力してください。")
      .max(50, "技術は 50 個以内で入力してください。")
      .refine((names) => names.every(({ length }) => length <= 50), {
        message: "技術の名前は、それぞれ 50 文字以内で入力してください。",
      }),
  );
