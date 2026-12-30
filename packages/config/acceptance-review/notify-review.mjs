/**
 * notify-review.mjs <video directory> <message ID or ""> [<YouTube address>]
 *
 * Sends the one message about a pull request, or replaces it, and prints its ID.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fits, sendToDiscord } from "./discord.mjs";
import { reviewMessage } from "./messages.mjs";

const [, , directory, messageId, address] = process.argv;
const { pull_request: pullRequest } = JSON.parse(
  readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
);
const scenes = JSON.parse(readFileSync(join(directory, "scenes.json"), "utf8"));
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, PAGE_URL } = process.env;
const run = `<${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}>`;

const video = join(directory, "acceptance.mp4");
const file = !address && fits(video) ? video : undefined;
const where =
  address || (file ? "このコメントに付けました（マージすると YouTube に公開されます）" : run);
const message = reviewMessage(pullRequest, scenes, {
  page: PAGE_URL,
  video: where,
  waits: !address,
});

console.log((await sendToDiscord(message, { file, messageId })) ?? "");
