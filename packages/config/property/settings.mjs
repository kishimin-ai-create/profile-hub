const wholeNumber = (name, text) => {
  if (!/^\d+$/.test(text)) {
    throw new Error(`${name} must be a whole number, not "${text}".`);
  }
  return Number(text);
};

/**
 * The same inputs every time, so that a pull request fails only for what it changes. The nightly
 * workflow sets both variables and looks further. A failure prints its seed.
 */
export const settingsFrom = ({ PROPERTY_SEED: seed = "1", PROPERTY_RUNS: runs = "100" }) => ({
  seed: wholeNumber("PROPERTY_SEED", seed),
  numRuns: wholeNumber("PROPERTY_RUNS", runs),
});
