/** notify-criteria.mjs: sends one message about the Japanese criteria of the repository. */
import { sendToDiscord } from "./discord.mjs";
import { criteriaMessage } from "./messages.mjs";
import { readTranslations } from "./translations.mjs";

await sendToDiscord(criteriaMessage(readTranslations(), process.env.PAGE_URL));
