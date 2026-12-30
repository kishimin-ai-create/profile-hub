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
 * The commit status of a pull request. An acceptance counts only in the run of the label that was
 * just added: a label that was already there may belong to the recording of an older commit.
 */
export const judgeRecording = (features, labels, added) => {
  if (labels.includes(RECORDING_CHANGES)) {
    return { state: "failure", reason: `A person asked for changes ("${RECORDING_CHANGES}").` };
  }
  if (features.length === 0) {
    return { state: "success", reason: "This pull request has no recording." };
  }
  return added === RECORDING_OK
    ? { state: "success", reason: "A person watched the recording and accepted it." }
    : { state: "pending", reason: `Watch the recording in Discord, then add "${RECORDING_OK}".` };
};
