import { type DrizzleD1Database } from "drizzle-orm/d1";

import { type ProfileRepository } from "../../usecases/content";
import { profiles } from "./schema";

const columns = {
  name: profiles.name,
  title: profiles.title,
  bio: profiles.bio,
  avatar: profiles.avatar,
};

/** Keeps the one profile in D1. It always has the same id, so there can never be a second one. */
export const createProfileRepository = (database: DrizzleD1Database): ProfileRepository => ({
  read: () => database.select(columns).from(profiles).get(),
  save: (profile) =>
    database
      .insert(profiles)
      .values({ id: 1, ...profile })
      .onConflictDoUpdate({ target: profiles.id, set: { ...profile, updatedAt: new Date() } })
      .returning(columns)
      .get(),
});
