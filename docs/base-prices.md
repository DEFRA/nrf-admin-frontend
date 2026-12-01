# Base prices

A base price is the levy charged per housing unit under an Environmental Delivery Plan (EDP). Each EDP has a history of base prices, and each one applies from its own effective date and time. The impact assessor prices a quote with the latest price whose effective date and time has passed.

The admin UI is where staff maintain that history. The admin UI keeps no data of its own: every change is sent straight to the impact assessor, which stores it. The impact assessor's [database diagram](https://github.com/DEFRA/nrf-impact-assessor/blob/main/docs/database-diagram.md) describes the stored data.

- [Pages](#pages)
- [Rules](#rules)
- [Form fields](#form-fields)
- [What is recorded and sent](#what-is-recorded-and-sent)
- [Banners](#banners)
- [Source files](#source-files)

## Pages

| Method | Path                       | Purpose                              |
| ------ | -------------------------- | ------------------------------------ |
| GET    | `/base-prices`             | The base price history for each EDP  |
| GET    | `/base-prices/add`         | The add form                         |
| POST   | `/base-prices/add`         | Validates and saves a new base price |
| GET    | `/base-prices/{id}`        | Details of one base price            |
| GET    | `/base-prices/{id}/change` | The change form                      |
| POST   | `/base-prices/{id}/change` | Validates and saves the change       |
| GET    | `/base-prices/{id}/delete` | A confirmation page                  |
| POST   | `/base-prices/{id}/delete` | Deletes the base price               |

### List

`GET /base-prices`

The heading is "Base prices". For each EDP the page shows the EDP's name, an "Add base price" button where one can be added, and a table of that EDP's prices, newest effective date first.

| Column         | What it shows                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| Base price     | The price per unit                                                                                   |
| Effective from | The date and time from which the price applies, shown in UK time                                     |
| Actions        | "View details" for every price. "Change" and "Delete" only for a price that has not taken effect yet |

"Add base price" appears only for the default EDP, which is the only one supported today, and only while that EDP has no price that takes effect in the future.

When an EDP has no prices, the page says "This EDP has no base prices." If the impact assessor cannot be reached, the page shows an error summary instead: "Base prices could not be loaded. Check the logs for details."

### Details

`GET /base-prices/{id}`

A summary list with one row per field: EDP, Base price, Effective from, Created, Requester, Jira ticket, Comment, Saved by, Saved by (email) and Saved by (Entra ID).

- Requester and Jira ticket show "–" when the price was saved before those fields existed.
- The Jira ticket links to the ticket in Jira, in a new tab.
- "Saved by (Entra ID)" is the ID the identity provider gives the staff member.

An unknown id gives a 404 page: "No base price found with id 5".

### Add

`GET` and `POST /base-prices/add`

The heading is "Add a base price". Above the form, a summary shows the EDP, "Your name" and "Your email". The fields are described under [Form fields](#form-fields).

If the EDP already has a price that takes effect in the future, opening the form redirects to the list with the `base-price-future-exists` banner instead.

### Change

`GET` and `POST /base-prices/{id}/change`

The heading is "Change the base price". The form is prefilled with the saved price, and every field can be changed, including the effective date and time.

Only a price that has not taken effect yet can be changed. Opening the change page for any other price redirects to the list with the `base-price-taken-effect` banner.

### Delete

`GET` and `POST /base-prices/{id}/delete`

The heading is "Delete this base price?", with a warning: "The base price will not apply. The existing base price will continue to apply." The page shows the EDP, base price, effective from and comment, then a "Yes, delete this base price" button and a Cancel link.

As with change, only a price that has not taken effect yet can be deleted.

## Rules

- A new base price must take effect in the future.
- The default EDP can have only one price that has not taken effect yet. Once there is one, the list stops offering "Add base price". If two staff members add one at the same moment, the impact assessor rejects the second.
- A price can be changed or deleted only before its effective date and time.
- The effective date and time are entered and displayed in UK local time, and stored as a UTC instant.
- Only the default EDP is supported. The add form does not ask which EDP the price is for.

## Form fields

The add and change forms share the same fields, and every field is required.

| Field                                                            | Label               | Rule                                                                                                            | Message when the rule is broken                                                                                                                                                                    |
| ---------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `basePrice`                                                      | Base price per unit | More than £0, under £100,000,000, and at most 2 decimal places. A leading `£` and thousands commas are accepted | Empty: "Enter the base price". Otherwise: "Enter a valid base price, like 2675 or 2675.50. It must be more than £0, under £100,000,000 and have no more than 2 decimal places"                     |
| `effectiveFrom-day`, `effectiveFrom-month`, `effectiveFrom-year` | Effective from date | A real date                                                                                                     | Empty: "Enter the date the base price takes effect". Partly filled in: "The date must include a day and month", naming the parts that are missing. Not a real date: "The date must be a real date" |
| `effectiveFromTime`                                              | Effective from time | A time on the 24-hour clock in UK time, such as `00:00` or `14:30`                                              | Empty: "Enter the time the base price takes effect". Wrong format: "Enter a time in the 24-hour format, like 00:00 or 14:30"                                                                       |
| `requestor`                                                      | Requester           | Up to 255 characters. `<` and `>` are removed                                                                   | Empty: "Enter the name of the person who requested the change". Too long: "The requestor name must be 255 characters or fewer"                                                                     |
| `jiraTicket`                                                     | Jira ticket         | In the form `NRF2-1234`. It is saved in upper case                                                              | Empty: "Enter the Jira ticket reference". Wrong format: "Enter a Jira ticket reference in the format NRF2-1234"                                                                                    |
| `comment`                                                        | Comment             | Up to 500 characters, with a character count on the form. `<` and `>` are removed                               | Empty: "Enter a comment". Too long: "The comment must be 500 characters or fewer"                                                                                                                  |

The date and time are then checked together:

- The date and time must be later than now, otherwise the date field shows "The date and time must be in the future".
- A time that is skipped when the clocks go forward is rejected against the time field: "That time does not exist because the clocks go forward. Enter a different time".

On the add form the time starts as `00:00`, the start of the day.

The Requester is the person who asked for the change, which can be someone other than the staff member saving it.

### When validation fails

Every problem is reported at once, in an error summary at the top of the page and against each field, and the page title starts with "Error: ". The entered values are kept.

This works with a redirect: the POST stores the submitted values and the errors in the user's session, then redirects to the form. The form reads them back once, so refreshing the page or opening another form does not show them again.

## What is recorded and sent

With every add or change, the app adds the signed-in staff member's details to the request. They come from the session, not from the form, so they cannot be typed in: `staffId`, `staffFullName` and `staffEmail`.

All calls go to the impact assessor with an `x-api-key` header:

| Action | Request                    | Body                                                                                                     |
| ------ | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| Load   | `GET /base-prices`         | None. Returns every EDP with its prices                                                                  |
| Add    | `POST /base-prices`        | `edpId`, `basePrice`, `effectiveFrom`, `requestor`, `jiraTicket`, `comment` and the three `staff` fields |
| Change | `PATCH /base-prices/{id}`  | The same fields without `edpId`                                                                          |
| Delete | `DELETE /base-prices/{id}` | None                                                                                                     |

`effectiveFrom` is sent as an ISO date-time string in UTC.

Every page loads the full history with `GET /base-prices` and finds the record by its id locally, because the impact assessor has no endpoint for a single base price.

## Banners

After a save or a delete, the user is redirected to `/base-prices?notification=…`:

| `notification`             | Banner                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `base-price-added`         | Success. "Base price added."                                                                                                |
| `base-price-changed`       | Success. "Base price changed."                                                                                              |
| `base-price-deleted`       | Success. "Base price deleted."                                                                                              |
| `base-price-future-exists` | "There is a problem". "You can't add a new base price because there is already a base price that has not taken effect yet." |
| `base-price-taken-effect`  | "There is a problem". "A base price can only be changed or deleted before its "effective from" date & time."                |
| `base-price-not-found`     | "There is a problem". "That base price no longer exists."                                                                   |
| `base-price-error`         | "There is a problem". "The base price was not saved. Check the logs for details."                                           |

The banner is chosen from the impact assessor's answer:

| Impact assessor's answer | Add                        | Change or delete                             |
| ------------------------ | -------------------------- | -------------------------------------------- |
| Success                  | `base-price-added`         | `base-price-changed` or `base-price-deleted` |
| 409                      | `base-price-future-exists` | `base-price-taken-effect`                    |
| 404                      | `base-price-error`         | `base-price-not-found`                       |
| Anything else            | `base-price-error`         | `base-price-error`                           |

The `base-price-future-exists` and `base-price-taken-effect` banners are also shown when the add, change or delete page is opened at the wrong time. In that case the page redirects to the list instead of showing the form.

## Source files

- [src/server/routes/base-prices/](../src/server/routes/base-prices/): the pages, their validation and their banners
- [src/server/common/services/impact-assessor-base-prices.js](../src/server/common/services/impact-assessor-base-prices.js): the calls to the impact assessor
- [src/server/common/helpers/validate-price.js](../src/server/common/helpers/validate-price.js), [validate-uk-date-time.js](../src/server/common/helpers/validate-uk-date-time.js), [validate-requestor.js](../src/server/common/helpers/validate-requestor.js), [validate-comment.js](../src/server/common/helpers/validate-comment.js) and [jira-ticket.js](../src/server/common/helpers/jira-ticket.js): the field rules
- [src/server/common/helpers/uk-local-time.js](../src/server/common/helpers/uk-local-time.js): converting between UK local time and UTC
- [src/server/common/helpers/staff-details.js](../src/server/common/helpers/staff-details.js): the signed-in staff member's details
