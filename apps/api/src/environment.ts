import { type Administrator, type Session } from "./usecases/authentication";

/** What the guard of the admin space hands to its routes. */
export type ApplicationEnvironment = {
  Variables: { administrator: Administrator; session: Session };
};
