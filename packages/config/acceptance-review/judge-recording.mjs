/** Takes the features and the labels, by line, and prints the state and its reason. */
import { judgeRecording } from "./recording-gate.mjs";

const { FEATURES = "", LABELS = "", SENT_AT, ACCEPTED_AT } = process.env;
const linesOf = (value) => value.split("\n").filter(Boolean);
const { state, reason } = judgeRecording({
  features: linesOf(FEATURES),
  labels: linesOf(LABELS),
  sentAt: SENT_AT,
  acceptedAt: ACCEPTED_AT,
});
console.log(`${state}\n${reason}`);
