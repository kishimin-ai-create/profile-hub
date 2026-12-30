# User interface specification

Both sites are single-page applications with Vite, React and TanStack Router. They fetch data with
TanStack Query through a client that orval generates from the OpenAPI document. The design is the
Figma file `cl17hpDO7KrU9S6WYPvILk`.

## Public site

- The build prerenders `/`, `/engineering`, `/engineering/contact`, `/hobby` and `/hobby/contact`.
- The home page and each section have a hero of their own.
- The footer stays at the bottom of the window on short pages.
- Skills are individual elements. The repository and the demo of a project are separate links, and
  one that is missing leaves no empty link.
- A link that opens a new tab has `rel="noopener"`.
- Google Analytics runs only on the published address, after the consent defaults.

## Administrator console

- One guard at the route definition protects every screen except the login.
- A 401 from the API leads to the login.
- The sidebar has Dashboard, Portfolio, Profile and Hobby.
- The login screen shows that signing in is in progress while the browser stretches the password.
  The console never sends the password itself.
- Errors of the API appear at their field. A form cannot be submitted twice.
- Reordering is possible with the keyboard alone and stays within one section.
- Deleting opens a dialog that says it cannot be undone.

## Design tokens

- Colours have semantic names. The public and the admin theme differ only where that is deliberate.
- The accent for decoration and the accent for text are separate tokens.
- Line height differs for headings, interface text and prose.
- There are at most two container widths, and header and content share a left edge.

## Layout

- Every screen works at desktop and mobile widths. At 375px nothing overflows horizontally.
- The focus indicator is the same and visible everywhere.
