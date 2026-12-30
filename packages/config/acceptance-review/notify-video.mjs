/** notify-video.mjs <video directory> [<YouTube address>]: sends the video of the pull request. */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fits, sendToDiscord } from "./discord.mjs";
import { videoMessages } from "./messages.mjs";

const [, , directory, address] = process.argv;
const { pull_request: pullRequest } = JSON.parse(
  readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
);
const scenes = JSON.parse(readFileSync(join(directory, "scenes.json"), "utf8"));
const file = join(directory, "acceptance.mp4");
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
const run = `<${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}>`;

const attached = address === undefined && fits(file) ? file : undefined;
const where =
  address ??
  (attached
    ? "マージすると YouTube に公開されます。"
    : `大きいので、ここから開いてください: ${run}`);

await sendToDiscord(videoMessages(pullRequest, scenes, where), attached);
