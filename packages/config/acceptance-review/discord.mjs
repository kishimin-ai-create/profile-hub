import { readFileSync, statSync } from "node:fs";

// The largest file a server without boosts accepts.
const maximumFileBytes = 10 * 1024 * 1024;

export const fits = (file) => statSync(file).size <= maximumFileBytes;

/** Sends a message, or replaces the one with the given ID. Returns the ID of the message. */
export const sendToDiscord = async (content, { file, messageId } = {}) => {
  const webhook = process.env.ACCEPTANCE_DISCORD_WEBHOOK_URL;
  if (!webhook) {
    console.error("::warning::ACCEPTANCE_DISCORD_WEBHOOK_URL is not set, so nobody was notified.");
    return undefined;
  }
  const send = async (id) => {
    const body = new FormData();
    // Text from GitHub must not be able to mention anyone.
    const payload = { content, allowed_mentions: { parse: [] }, attachments: [] };
    if (file) {
      payload.attachments.push({ id: 0, filename: "acceptance.mp4" });
      body.set("files[0]", new Blob([readFileSync(file)], { type: "video/mp4" }), "acceptance.mp4");
    }
    body.set("payload_json", JSON.stringify(payload));
    const url = id ? `${webhook}/messages/${id}` : `${webhook}?wait=true`;
    return fetch(url, { method: id ? "PATCH" : "POST", body });
  };

  const replaced = messageId ? await send(messageId) : undefined;
  // Someone may have deleted the message, and then a new one takes its place.
  const response = replaced && replaced.status !== 404 ? replaced : await send();
  if (!response.ok) {
    throw new Error(`Discord answered ${response.status}.`);
  }
  return (await response.json()).id;
};
