/** notify-features.mjs <feature> ...: sends the acceptance tests of the event's pull request. */
import { readFileSync } from "node:fs";

import { sendToDiscord } from "./discord.mjs";
import { featureMessages } from "./messages.mjs";
import { readTranslations, translatedScenarios } from "./translations.mjs";

const { pull_request: pullRequest } = JSON.parse(
  readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
);
const features = process.argv.slice(2).map((path) => readFileSync(path, "utf8"));

await sendToDiscord(
  featureMessages(pullRequest, features, translatedScenarios(readTranslations())),
);
