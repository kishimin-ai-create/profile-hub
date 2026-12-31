/** The labels a person sets on a pull request after watching its recording. */
export const RECORDING_OK = "recording: ok";
export const RECORDING_CHANGES = "recording: changes";

const runsUnderEveryFeature = /^(acceptance\/steps|apps|packages\/(types|ui|utils))\//;

/** The features a pull request changes, or all of them if it changes what they run on. */
export const featuresToShow = (changed, existing) => {
  const own = existing.filter((feature) => changed.includes(feature));
  const changesBelow = changed.some((path) => runsUnderEveryFeature.test(path));
  return own.length === 0 && changesBelow ? existing : own;
};

/**
 * The commit status of a pull request. The times are ISO strings, or empty. An acceptance counts
 * only after the recording of this very commit was sent, because before that people see an older one.
 */
export const judgeRecording = ({ features, labels, sentAt, acceptedAt }) => {
  if (labels.includes(RECORDING_CHANGES)) {
    return { state: "failure", reason: `A person asked for changes ("${RECORDING_CHANGES}").` };
  }
  if (features.length === 0) {
    return { state: "success", reason: "This pull request has no recording." };
  }
  if (!sentAt) {
    return { state: "pending", reason: "The recording of this commit is not in Discord yet." };
  }
  return labels.includes(RECORDING_OK) && acceptedAt > sentAt
    ? { state: "success", reason: "A person watched the recording and accepted it." }
    : { state: "pending", reason: `Watch the recording in Discord, then add "${RECORDING_OK}".` };
};
