/** Tells people that the tests on production failed. It needs no installed package. */
import { sendToDiscord } from "./discord.mjs";

const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SHA } = process.env;
const repository = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;

await sendToDiscord(
  [
    "**profile-hub 本番のテストが失敗しました**",
    "公開した後のテストが、最後まで成功しませんでした。前の版には戻していません。",
    `失敗した場面とブラウザ: <${repository}/actions/runs/${GITHUB_RUN_ID}>`,
    `テストに使った版: <${repository}/commit/${GITHUB_SHA}>`,
  ].join("\n"),
);
