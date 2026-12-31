const algorithm = { name: "HMAC", hash: "SHA-256" };
const encoder = new TextEncoder();

const keyFrom = (salt: Uint8Array<ArrayBuffer>) =>
  // Stryker disable next-line BooleanLiteral: only a caller who exports the key could notice.
  crypto.subtle.importKey("raw", salt, algorithm, false, ["sign", "verify"]);

/**
 * Hashes the key that the browser stretched. One round is enough, because the key already cost
 * the full number of rounds, and it is random enough that nobody can list the possible ones.
 */
export const hashPasswordKey = async (passwordKey: string) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await crypto.subtle.sign("HMAC", await keyFrom(salt), encoder.encode(passwordKey));
  return `${salt.toHex()}.${new Uint8Array(hash).toHex()}`;
};

/** Web Crypto compares in constant time. */
export const isPasswordKeyOf = async (passwordKey: string, stored: string) => {
  const [salt = "", hash = ""] = stored.split(".");
  return crypto.subtle.verify(
    "HMAC",
    await keyFrom(Uint8Array.fromHex(salt)),
    Uint8Array.fromHex(hash),
    encoder.encode(passwordKey),
  );
};
