# Screen requirements

## Public site

| Path                   | Screen              | Contents                                                                                         |
| ---------------------- | ------------------- | ------------------------------------------------------------------------------------------------ |
| `/`                    | Home                | Name, title, short introduction, one entry to each section                                       |
| `/engineering`         | Engineering         | Its own hero, self-introduction, technical stack, Engineering projects, link to its contact page |
| `/engineering/contact` | Engineering contact | GitHub, external writing platform, email                                                         |
| `/hobby`               | Hobby               | Its own hero, favourites, Hobby projects, link to its contact page                               |
| `/hobby/contact`       | Hobby contact       | X                                                                                                |
| `/privacy`             | Privacy policy      | What the site and the enquiry form collect, and how to refuse it                                 |

- An unknown address shows a page that says it was not found.
- Home and the two sections each have their own hero. They share no hero component.
- A contact that is not registered leaves no empty card.

## Administrator console

| Path             | Screen       | Contents                                                                     |
| ---------------- | ------------ | ---------------------------------------------------------------------------- |
| `/login`         | Login        | Email address, password                                                      |
| `/dashboard`     | Dashboard    | Counts, recent updates, quick actions                                        |
| `/portfolio`     | Portfolio    | Projects of both sections, each showing its section; filter, reorder, delete |
| `/portfolio/new` | New project  | Project editor                                                               |
| `/portfolio/:id` | Edit project | Project editor                                                               |
| `/profile`       | Profile      | Profile, skills, contact links of both sections                              |
| `/hobby`         | Hobby        | Favourites                                                                   |

- The menu has exactly four items: Dashboard, Portfolio, Profile, Hobby.
- Without a valid session every screen except `/login` leads to `/login`. With one, `/login` leads
  to `/dashboard`.

## States

Every screen that loads data shows that it is loading, that loading failed, and that a list is
empty. Each list has its own empty state.
