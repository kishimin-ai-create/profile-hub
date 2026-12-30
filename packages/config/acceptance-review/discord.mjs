import { readFileSync, statSync } from "node:fs";

// The largest file a server without boosts accepts.
const maximumFileBytes = 10 * 1024 * 1024;

export const fits = (file) => statSync(file).size <= maximumFileBytes;

/** Sends the messages in order. The file goes with the last one. */
export const sendToDiscord = async (messages, file) => {
  const webhook = process.env.ACCEPTANCE_DISCORD_WEBHOOK_URL;
  if (!webhook) {
    console.log("::warning::ACCEPTANCE_DISCORD_WEBHOOK_URL is not set, so nobody was notified.");
    return;
  }
  for (const [index, content] of messages.entries()) {
    const body = new FormData();
    // Text from GitHub must not be able to mention anyone.
    body.set("payload_json", JSON.stringify({ content, allowed_mentions: { parse: [] } }));
    if (file && index === messages.length - 1) {
      body.set("files[0]", new Blob([readFileSync(file)], { type: "video/mp4" }), "acceptance.mp4");
    }
    const { ok, status } = await fetch(webhook, { method: "POST", body });
    if (!ok) {
      throw new Error(`Discord answered ${status}.`);
    }
    // A webhook accepts five messages in two seconds.
    await new Promise((done) => setTimeout(done, 500));
  }
};
