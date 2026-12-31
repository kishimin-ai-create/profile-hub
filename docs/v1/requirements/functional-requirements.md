# Functional requirements

profile-hub is the personal site of one person. It consists of a public site, an administrator
console and an API. The site is in Japanese only.

## Public reading

- Everything on the public site is readable without signing in.
- **Engineering** and **Hobby** are separate sections. No screen combines their content, and the
  home page only leads to each of them.
- Engineering shows the self-introduction, the technical stack and the Engineering projects.
- Hobby shows the favourites and the Hobby projects. A favourite is an interest and a project is
  something that was built, so they are separate lists.
- A project appears only in its own section, and so does a contact link.
- Lists follow the order that the administrator chose.
- Each section has its own contact page. Engineering leads to GitHub, the external writing platform
  and email. Hobby leads to X.
- Every page ends with a link to the enquiry form, which is a Google Form, and a link to the privacy
  policy ([#311](https://github.com/kishimin-ai-create/profile-hub/issues/311)).

## Management

Only the administrator can do any of this.

| Subject       | Operations                                                                |
| ------------- | ------------------------------------------------------------------------- |
| Profile       | Read, update                                                              |
| Skills        | List, create, update, delete, reorder                                     |
| Contact links | List, create, update, delete, reorder; each belongs to a section          |
| Projects      | List, filter by section, create, update, delete, reorder within a section |
| Favourites    | List, create, update, delete, reorder                                     |

- Whatever is saved is public. There is no draft state.
- Deletion is permanent and has to be confirmed.
- Reordering works with the keyboard alone, and reordering one section leaves the other unchanged.
- Leaving an editor with unsaved changes gives a warning.

## Authentication

- One kind of administrator signs in with an email address and a password, and signs out again.
- A failed sign-in does not reveal whether the account exists.
- Repeated failures pause further attempts.
- A command creates the administrator. Nobody can sign up on the site.

## Not in v1

Uploading and storing images is v2 work. In v1 an image is an external URL.
