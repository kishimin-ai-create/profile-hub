/** notify-criteria.mjs <issue number> ...: sends the Japanese criteria of the issues. */
import { sendToDiscord } from "./discord.mjs";
import { criteriaMessages } from "./messages.mjs";
import { readTranslations } from "./translations.mjs";

const translations = readTranslations();
const messages = process.argv
  .slice(2)
  .map(Number)
  .filter((number) => translations.has(number))
  .flatMap((number) => criteriaMessages(number, translations.get(number), process.env.PAGE_URL));

await sendToDiscord(messages);
