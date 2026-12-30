/** Takes the features and the labels, by line, and prints the state and its reason. */
import { judgeRecording } from "./recording-gate.mjs";

const { FEATURES = "", LABELS = "", ADDED } = process.env;
const linesOf = (value) => value.split("\n").filter(Boolean);
const { state, reason } = judgeRecording(linesOf(FEATURES), linesOf(LABELS), ADDED);
console.log(`${state}\n${reason}`);
