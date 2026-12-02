# Inflation index

The inflation index is the RICS CIL Index, published each autumn and applied from 1 January of the following year. The impact assessor uses it to inflation-adjust the levy. There is one index per charging year, and each one is in force for the whole of its year.

The admin UI is where staff add, change and delete those indexes. As with [base prices](./base-prices.md), the admin UI keeps no data of its own: every change is sent straight to the impact assessor. The impact assessor's [database diagram](https://github.com/DEFRA/nrf-impact-assessor/blob/main/docs/database-diagram.md) describes the stored data and the calculation.

The pages follow the same pattern as the base price pages. This page describes them in full and points out where the two differ.

- [Pages](#pages)
- [Rules](#rules)
- [Form fields](#form-fields)
- [What is recorded and sent](#what-is-recorded-and-sent)
- [Banners](#banners)
- [Source files](#source-files)

## Pages

| Method | Path                           | Purpose                                    |
| ------ | ------------------------------ | ------------------------------------------ |
| GET    | `/inflation-index`             | The index for each charging year           |
| GET    | `/inflation-index/history`     | The record of indexes that have been added |
| GET    | `/inflation-index/add`         | The add form                               |
| POST   | `/inflation-index/add`         | Validates and saves a new index            |
| GET    | `/inflation-index/{id}`        | Details of one index                       |
| GET    | `/inflation-index/{id}/change` | The change form                            |
| POST   | `/inflation-index/{id}/change` | Validates and saves the change             |
| GET    | `/inflation-index/{id}/delete` | A confirmation page                        |
| POST   | `/inflation-index/{id}/delete` | Deletes the index                          |

`{id}` is a UUID, chosen by the impact assessor.

### List

`GET /inflation-index`

The heading is "Inflation index". Under it, the page explains the index ("The RICS CIL Index published each autumn, applied from 1 January of the following year.") and links to the additions record with "View added inflation indexes".

The table, "Inflation index history", has one row per charging year, newest first.

| Column         | What it shows                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------- |
| Charging year  | The year. The current year carries a blue "In force" tag                                        |
| RICS CIL Index | The index as it was entered                                                                     |
| Factor         | The factor the impact assessor derived from the index, to 4 decimal places                      |
| Actions        | "View details" for every row. "Change" and "Delete" only for a charging year that has not begun |

"Add inflation index" appears only when there is still a year left to add (see [Rules](#rules)).

When there are no indexes, the page says "No inflation indexes have been added." If the impact assessor cannot be reached, the page shows an error summary instead: "Inflation indexes could not be loaded. Check the logs for details."

### Additions

`GET /inflation-index/history`

The heading is "Inflation index additions". The page explains: "Every inflation index that has been added, most recent first. The comment entered when it was added is shown with it."

| Column         | What it shows                       |
| -------------- | ----------------------------------- |
| When           | When the index was added            |
| Charging year  | The year                            |
| RICS CIL Index | The index as it was added           |
| Comment        | The comment given when it was added |
| Added by       | The staff member's name and email   |

Only additions are recorded. Changing or deleting an index leaves no entry, and an addition stays listed after its index has been deleted.

When nothing has been added, the page says "No inflation indexes have been added yet." If the impact assessor cannot be reached, the page shows an error summary instead: "The additions history could not be loaded. Check the logs for details."

### Add

`GET` and `POST /inflation-index/add`

The heading is "Add an inflation index". Above the form, a summary shows "Your name" and "Your email". The fields are described under [Form fields](#form-fields).

If every year that can be offered already has an index, opening the form redirects to the list with the `inflation-index-all-years-taken` banner instead.

### Details

`GET /inflation-index/{id}`

A summary list with one row per field: Charging year, RICS CIL Index, Factor, Effective from, Created, Requester, Jira ticket, Comment, Saved by, Saved by (email) and Saved by (Entra ID).

- "Effective from" is the date the index comes into force: 1 January of the charging year.
- Requester and Jira ticket show "–" when the index was saved before those fields existed.
- The Jira ticket links to the ticket in Jira, in a new tab.
- "Saved by (Entra ID)" is the ID the identity provider gives the staff member.

An unknown id gives a 404 page: "No inflation index found with id 1234…". If the impact assessor cannot be reached, the page fails with a 502.

### Change

`GET` and `POST /inflation-index/{id}/change`

The heading is "Change the inflation index". The charging year cannot be changed, so it is shown as a summary row above the form instead of as a field. The other fields are prefilled.

Only an index whose charging year has not begun can be changed. Opening the change page for any other index redirects to the list with the `inflation-index-taken-effect` banner.

### Delete

`GET` and `POST /inflation-index/{id}/delete`

The heading is "Delete this inflation index?", with a warning: "The inflation index will not apply. The existing inflation index will continue to apply." The page shows the charging year, RICS CIL Index, Factor, Effective from and Comment, then a "Yes, delete this inflation index" button and a Cancel link.

As with change, only an index whose charging year has not begun can be deleted.

## Rules

- A new index needs a charging year that has not begun: next year or later.
- There can be only one index per charging year.
- The add form offers the next 10 charging years, leaving out any that already have an index.
- An index can be changed or deleted only before its charging year begins, at 00:00 UTC on 1 January.
- The staff member enters the index number only. The impact assessor works out the factor from it.

## Form fields

| Field          | Label          | Rule                                                                                                               | Message when the rule is broken                                                                                                                          |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chargingYear` | Charging year  | Add form only. One of the years in the drop-down, whose first option is "Select a year"                            | "Select the year the inflation index applies to"                                                                                                         |
| `cilIndex`     | RICS CIL Index | More than 0, at most 4 decimal places. No currency symbol or thousands commas, because the index is a plain number | Empty: "Enter the RICS CIL Index". Otherwise: "Enter a valid RICS CIL Index, like 384.21. It must be more than 0 and have no more than 4 decimal places" |
| `requestor`    | Requester      | Required, up to 255 characters. `<` and `>` are removed                                                            | "Enter the name of the person who requested the change", or "The requestor name must be 255 characters or fewer"                                         |
| `jiraTicket`   | Jira ticket    | In the form `NRF2-1234`. It is saved in upper case                                                                 | "Enter the Jira ticket reference", or "Enter a Jira ticket reference in the format NRF2-1234"                                                            |
| `comment`      | Comment        | Required, up to 500 characters, with a character count on the form. `<` and `>` are removed                        | "Enter a comment", or "The comment must be 500 characters or fewer"                                                                                      |

The last three fields are the same as on the base price forms, with one difference in wording: the Comment hint reads "Say why the inflation index is being saved, for example the RICS publication it follows / who requested the change."

Validation works the same way as on the base price forms: every problem is reported at once, the page title starts with "Error: ", the entered values are kept, and a rejected submission is sent back to the form by a redirect.

## What is recorded and sent

With every add or change, the app adds the signed-in staff member's details to the request. They come from the session, not from the form, so they cannot be typed in: `staffId`, `staffFullName` and `staffEmail`.

All calls go to the impact assessor with an `x-api-key` header:

| Action    | Request                          | Body                                                                                          |
| --------- | -------------------------------- | --------------------------------------------------------------------------------------------- |
| Load      | `GET /inflation-indexes`         | None. Returns every index, newest charging year first                                         |
| Additions | `GET /inflation-indexes/history` | None. Returns the record of additions, most recent first                                      |
| Add       | `POST /inflation-indexes`        | `chargingYear`, `cilIndex`, `requestor`, `jiraTicket`, `comment` and the three `staff` fields |
| Change    | `PATCH /inflation-indexes/{id}`  | The same fields without `chargingYear`                                                        |
| Delete    | `DELETE /inflation-indexes/{id}` | None                                                                                          |

The impact assessor writes the additions record itself when an index is added. The admin UI only reads it.

Every page loads every index with `GET /inflation-indexes` and finds the record by its id locally, because the impact assessor has no endpoint for a single index.

## Banners

After a save or a delete, the user is redirected to `/inflation-index?notification=…`:

| `notification`                    | Banner                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `inflation-index-added`           | Success. "Inflation index added."                                                                          |
| `inflation-index-changed`         | Success. "Inflation index changed."                                                                        |
| `inflation-index-deleted`         | Success. "Inflation index deleted. The existing inflation index will continue to apply."                   |
| `inflation-index-year-exists`     | "There is a problem". "You can't add an inflation index for that year because one already exists."         |
| `inflation-index-all-years-taken` | "There is a problem". "You can't add an inflation index because every year already has one."               |
| `inflation-index-taken-effect`    | "There is a problem". "An inflation index can only be changed or deleted before its charging year begins." |
| `inflation-index-in-use`          | "There is a problem". "The inflation index was not deleted because it has been used to price a quote."     |
| `inflation-index-not-found`       | "There is a problem". "That inflation index no longer exists."                                             |
| `inflation-index-error`           | "There is a problem". "The inflation index was not saved. Check the logs for details."                     |

The banner is chosen from the impact assessor's answer:

| Impact assessor's answer | Add                           | Change                         | Delete                                                                                                                      |
| ------------------------ | ----------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Success                  | `inflation-index-added`       | `inflation-index-changed`      | `inflation-index-deleted`                                                                                                   |
| 409                      | `inflation-index-year-exists` | `inflation-index-taken-effect` | `inflation-index-taken-effect`, or `inflation-index-in-use` if the impact assessor's error code is `inflation_index_in_use` |
| 404                      | `inflation-index-error`       | `inflation-index-not-found`    | `inflation-index-not-found`                                                                                                 |
| Anything else            | `inflation-index-error`       | `inflation-index-error`        | `inflation-index-error`                                                                                                     |

The `inflation-index-all-years-taken` and `inflation-index-taken-effect` banners are also shown when the add, change or delete page is opened at the wrong time. In that case the page redirects to the list instead of showing the form.

## Source files

- [src/server/routes/inflation-index/](../src/server/routes/inflation-index/): the pages, their validation and their banners
- [src/server/common/services/impact-assessor-inflation-index.js](../src/server/common/services/impact-assessor-inflation-index.js): the calls to the impact assessor
- [src/server/common/helpers/validate-cil-index.js](../src/server/common/helpers/validate-cil-index.js): the RICS CIL Index rule. The other fields use the same helpers as the base price forms
