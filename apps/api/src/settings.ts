import { z } from "zod";

const origin = z.url({ protocol: /^https?$/ }).transform((address) => new URL(address).origin);

const settingsSchema = z.object({
  JWT_SECRET: z.string().min(32),
  PUBLIC_WEB_ORIGIN: origin,
  ADMIN_WEB_ORIGIN: origin,
});

export type Settings = Readonly<{
  jwtSecret: string;
  allowedOrigins: readonly string[];
  isAdminWebSecure: boolean;
}>;

/** Reads what the environment has to provide, and fails at once when something is missing. */
export const readSettings = (environment: unknown): Settings => {
  const values = settingsSchema.parse(environment);
  return {
    jwtSecret: values.JWT_SECRET,
    allowedOrigins: [values.PUBLIC_WEB_ORIGIN, values.ADMIN_WEB_ORIGIN],
    isAdminWebSecure: values.ADMIN_WEB_ORIGIN.startsWith("https:"),
  };
};
