/** upload-youtube.mjs <video directory>: publishes the video and prints its address. */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const directory = process.argv[2];
const { pull_request: pullRequest } = JSON.parse(
  readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"),
);
const { YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN } = process.env;

const request = async (what, url, options) => {
  const response = await fetch(url, options);
  if (!response.ok) {
    // Only the reason: the rest of an answer may repeat a credential.
    const { error } = await response.json().catch(() => ({}));
    throw new Error(
      `${what} failed: ${response.status} ${error?.errors?.[0]?.reason ?? error?.status ?? error}`,
    );
  }
  return response;
};

const token = await request("Signing in to YouTube", "https://oauth2.googleapis.com/token", {
  method: "POST",
  body: new URLSearchParams({
    client_id: YOUTUBE_CLIENT_ID,
    client_secret: YOUTUBE_CLIENT_SECRET,
    refresh_token: YOUTUBE_REFRESH_TOKEN,
    grant_type: "refresh_token",
  }),
});
const { access_token: accessToken } = await token.json();

// YouTube refuses angle brackets, and titles longer than 100 characters.
const clean = (text) => text.replaceAll(/[<>]/g, "");
const title = [...clean(`profile-hub 受け入れテスト #${pullRequest.number} ${pullRequest.title}`)]
  .slice(0, 100)
  .join("");
const description = clean(
  `${pullRequest.html_url}\n\n${readFileSync(join(directory, "chapters.txt"), "utf8")}`,
).slice(0, 1500);

const start = await request(
  "Starting the upload",
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Upload-Content-Type": "video/mp4",
    },
    body: JSON.stringify({
      snippet: { title, description, categoryId: "28" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false },
    }),
  },
);
const uploaded = await request("The upload", start.headers.get("location"), {
  method: "PUT",
  headers: { "Content-Type": "video/mp4" },
  body: readFileSync(join(directory, "acceptance.mp4")),
});
const { id } = await uploaded.json();
console.log(`https://youtu.be/${id}`);
