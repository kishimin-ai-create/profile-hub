const rounds = 600_000;
const bits = 256;
const encoder = new TextEncoder();

/** The one spelling of an email address, for looking it up and for the salt. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCodePoint(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/**
 * Turns a password into the key that is sent instead of it. The browser does this work, because
 * the API has too little time for it. The salt comes from the email address, since asking the API
 * for one would tell whether an account exists.
 */
export const stretchPassword = async (email: string, password: string) => {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password.normalize("NFKC")),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const salt = encoder.encode(`profile-hub:${normalizeEmail(email)}`);
  const key = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds },
    material,
    bits,
  );
  return toBase64Url(new Uint8Array(key));
};
