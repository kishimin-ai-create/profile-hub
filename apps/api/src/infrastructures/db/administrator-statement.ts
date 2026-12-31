import { normalizeEmail, stretchPassword } from "@profile-hub/utils/password";
import { z } from "zod";

import { hashPasswordKey } from "../../usecases/password-hash";

const quote = (text: string) => `'${text.replaceAll("'", "''")}'`;

/** The SQL that registers an administrator. Wrangler runs it, locally or in production. */
export const administratorStatement = async (email: string, password: string) => {
  const address = z.email().parse(normalizeEmail(email));
  const hash = await hashPasswordKey(await stretchPassword(address, password));
  return `INSERT INTO users (email, password_hash) VALUES (${quote(address)}, ${quote(hash)})`;
};
