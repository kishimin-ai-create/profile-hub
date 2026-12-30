/** notify-criteria.mjs: sends the criteria of the event's issue, or of the issues on stdin. */
import { readFileSync } from "node:fs";

import { criteriaSection } from "../limits/issue-criteria.mjs";
import { sendToDiscord } from "./discord.mjs";
import { criteriaMessages } from "./messages.mjs";

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const before = event.changes?.body?.from;
const isUnchanged =
  event.action === "edited" &&
  criteriaSection(before ?? event.issue.body) === criteriaSection(event.issue.body);

const fromInput = () => JSON.parse(readFileSync(0, "utf8")).filter((issue) => !issue.pull_request);
const issues = event.issue ? [event.issue] : fromInput();

const messages = issues.flatMap((issue) => criteriaMessages(issue, process.env.PAGE_URL));

await sendToDiscord(isUnchanged ? [] : messages);
