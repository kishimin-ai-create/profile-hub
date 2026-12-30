# Data requirements

v1 stores exactly these six entities. The
[database specification](../specification/db-specification.md) has the columns.

| Entity       | Role                     | Contents                                                                                      |
| ------------ | ------------------------ | --------------------------------------------------------------------------------------------- |
| `User`       | Administrator account    | Email address, password hash                                                                  |
| `Profile`    | Self-introduction        | Name, title, bio, avatar                                                                      |
| `Skill`      | Technical stack entry    | Name, display order                                                                           |
| `Portfolio`  | Something that was built | Section, name, summary, technologies, optional repository, demo and image URLs, display order |
| `Favourite`  | Hobby subject            | Name, description, link, display order                                                        |
| `SocialLink` | Outbound contact link    | Section, kind, URL, display order                                                             |

## Rules

- `section` is `engineering` or `hobby`, for both `Portfolio` and `SocialLink`.
- The administrator controls `displayOrder`. For `Portfolio` and `SocialLink` it applies within a
  section. Two entries may have the same value.
- A stored row is visible. There is no draft state.
- Deletion removes the row. There is no restore.
- Every row records when it was created and last updated, in UTC.
- `technologies` is a list with at least one entry.
- Public responses never contain anything from `User`.

Authentication also needs to remember failed attempts and revoked sessions between requests. These
are technical records and no content entities
([#8](https://github.com/kishimin-ai-create/profile-hub/issues/8)).
