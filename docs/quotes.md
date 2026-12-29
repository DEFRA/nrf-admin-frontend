# Quotes

The Quotes section is where NRF Digital staff look up any quote, and delete the quotes that were never genuine customer activity.

Both quote pages are read-only views of nrf-backend. Each one calls `GET /quotes`, which returns every quote, with an `x-api-key` header. The detail page does not use the backend's per-quote endpoint. It reads the list and picks out the requested reference.

- [Quotes list](#quotes-list)
- [Quote detail](#quote-detail)
- [Who can delete a quote](#who-can-delete-a-quote)
- [Deleting one quote](#deleting-one-quote)
- [Deleting several quotes](#deleting-several-quotes)
- [Source files](#source-files)

## Quotes list

`GET /`

The page heading is "Quotes". It shows one table of every quote. There is no search, filter or paging.

| Column              | What it shows                                                                          |
| ------------------- | -------------------------------------------------------------------------------------- |
| Quote created       | When the quote was created                                                             |
| Certificate created | When the commitment certificate was created, or blank                                  |
| Reference           | The quote reference, linked to the quote detail page                                   |
| Units               | The number of housing units in the quote, with a comma between the thousands, or blank |
| Amendment           | "Yes" or "No", once request to use is completed                                        |
| Organisation        | The organisation the user completed request to use for, or blank for an individual     |
| User type           | "Agent", "Employee" or "Individual", once request to use is completed                  |
| Original email      | The email address the quote was created with                                           |
| Certificate email   | The Defra ID email of the user who created the commitment certificate, or blank        |

Each column heading is a button that sorts the table by that column, and pressing it again reverses the order. Dates sort by date and housing units by number. The table starts sorted by Quote created, newest first. Sorting happens in the browser, using the MOJ sortable table component.

On a narrow screen the table scrolls sideways. The two email columns come last, so the other columns are seen first.

When there are no quotes the page says "No quotes have been added yet". If the backend call fails, an error summary replaces the table with "An error occurred getting quotes".

### Selecting quotes to delete

When at least one quote on the page can be deleted (see [Who can delete a quote](#who-can-delete-a-quote)), the table gains a checkbox column. Each deletable quote gets a checkbox, and the header gets a "select all" checkbox that ticks all of them. A "Delete selected" button above the table submits the ticked references to the bulk delete confirmation page.

When no quote can be deleted, the checkboxes and the button are not shown.

### Banners

The delete pages redirect back to the list with a `notification` query parameter. The list shows one banner:

| `notification`                                                | Banner                                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `quote-deleted`, with `reference`                             | Success. For example "Quote NRL-000001 was deleted."                                                                                 |
| `quote-delete-not-eligible`                                   | "This quote cannot be deleted because neither its original email nor its certificate email is an approved internal address."         |
| `quote-delete-committed`                                      | "This quote cannot be deleted because it has a commitment certificate."                                                              |
| `quote-delete-error`                                          | "There is a problem". "Failed to delete the quote. Check the logs for details."                                                      |
| `quotes-deleted`, with `deletedCount`                         | Success. For example "3 quotes were deleted."                                                                                        |
| `quotes-delete-partial`, with `deletedCount` and `totalCount` | "There is a problem". For example "2 of 3 selected quotes were deleted. The rest could not be deleted — check the logs for details." |
| `quotes-delete-failed`                                        | "There is a problem". "No quotes were deleted. Check the logs for details."                                                          |
| `quotes-delete-not-eligible`                                  | "No quotes were deleted because neither their original emails nor their certificate emails are approved internal addresses."         |
| `quotes-delete-committed`                                     | "No quotes were deleted because they have commitment certificates."                                                                  |
| `quotes-delete-blocked`                                       | "No quotes were deleted because none of the selected quotes can be deleted."                                                         |
| `quotes-bulk-none-selected`                                   | "There is a problem". "Select at least one quote to delete."                                                                         |

## Quote detail

`GET /quote/{reference}`

The heading is the reference, for example "Quote NRL-000001", with a "Back to quotes" link. An unknown reference gives a 404 page: "No quote found with reference NRL-000001". If the backend call fails, the page shows an error summary instead ("An error occurred getting the quote").

The content is in four tabs.

### Details & dates

| Row                               | What it shows                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| Quote created                     | When the quote was created                                                           |
| Planning application type         | The type as the backend stores it                                                    |
| Boundary type                     | How the boundary was entered, with the filename in brackets for an uploaded boundary |
| Commitment certificate created at | When the commitment certificate was created, or "Not created"                        |

The first three rows appear only when the quote has the value. The commitment certificate row is always shown, so a quote without a certificate reads "Not created".

### Levy

One "Levy calculation history" table for each EDP (Environmental Delivery Plan) that has a levy calculation. Each row is one calculation: the current one and every earlier one, most recently calculated first.

| Column        | What it shows                                                                   |
| ------------- | ------------------------------------------------------------------------------- |
| Calculated    | When the levy was calculated                                                    |
| Journey       | Which journey made the calculation: "Quote journey" or "Request to use journey" |
| Units         | The number of dwellings priced                                                  |
| Model version | The version of the calculation model                                            |

The other five columns hold the amounts of that calculation: Original base charge per unit, Base charge per unit, Original base amount, Provisional amount and Inflation adjusted amount. nrf-backend stores them in `quote_levy_history`, and its [database diagram](https://github.com/DEFRA/nrf-backend/blob/main/docs/quote-database-diagram.md) describes each column.

For a calculation recorded before `provisionalAmount` and `inflationAdjustedAmount` existed, the table uses `amountExcludingVat` and `amountInflationAdjusted` instead.

When no EDP has a calculation, the tab says "No levy calculations have been recorded for this quote."

### Emails sent

A table called "Emails sent", with one row for each email notification record.

| Column             | What it shows                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Send requested     | When the send was requested, or "–"                                                                                                                                            |
| Sent to            | The quote's email address, or "Natural England operations team" for the email telling that team about a new commitment certificate                                             |
| Email type         | Which email was sent, by its label: "Quote results", "Resend quote link", "Retrieve quote link" or "Commitment certificate". A type the admin does not know is shown as stored |
| Notify send status | A status tag (see below). When the record has a Notify status URL, a "(view email)" link follows the tag                                                                       |
| Retry count        | How many times the backend retried the send                                                                                                                                    |

| Record                                           | Tag                          |
| ------------------------------------------------ | ---------------------------- |
| No email type recorded                           | "Not sent" (grey)            |
| No notification ID, so the send to Notify failed | "Notify API error" (red)     |
| Status `delivered`                               | "Delivered" (green)          |
| Status `permanent-failure`                       | "Permanent failure" (red)    |
| Status `technical-failure`                       | "Technical failure" (red)    |
| Status `temporary-failure`                       | "Temporary failure" (yellow) |
| Status `created` or `sending`                    | "Sending" (blue)             |
| Any other status                                 | "Awaiting status" (grey)     |

On this page a notification record with no `notificationId` is treated as a failed send.

When the quote has no email notification records, the tab says "No email has been sent for this quote. The levy calculation did not complete."

### EDPs

For each EDP, the tab shows the EDP's name, its nitrogen and phosphorus totals in kg per year from the impact assessment (or that the assessment has not been received yet) and, where it has catchments, a list of each catchment with its overlap percentage.

When the quote has no EDPs, the tab says "No EDPs have been recorded for this quote."

### Delete link

When the quote can be deleted, a "Delete quote" button under the tabs leads to the confirmation page. When it cannot, the page shows inset text instead, giving the reason: "This quote cannot be deleted because it has a commitment certificate." or "This quote cannot be deleted because neither its original email nor its certificate email is an approved internal address."

## Who can delete a quote

Two rules decide whether a quote can be deleted. The admin UI applies both where it offers a delete and again in each POST handler before anything is sent to the backend.

The backend keeps a quote that has a commitment certificate and no approved internal email address, so that the certificate stays available to the planning authority:

1. The block is on in production.
2. In another environment it is off, so the journey tests and testers can clear their quotes. Setting `QUOTE_DELETE_BLOCK_COMMITTED_QUOTES` to `true` on nrf-backend switches it on there.
3. A quote whose original email or certificate email is on nrf-backend's `QUOTE_DELETE_ELIGIBLE_EMAIL_PATTERNS` list is not kept, so internal test quotes can still be cleared. Set it to the same value on both services.
4. `GET /quotes` returns `deleteEligible` as `false` for a quote the backend keeps. The admin UI reads that and nothing else: it does not know whether the block is on.
5. The backend's delete endpoint refuses such a quote with a 409, so a delete sent by any other route fails as well.

The admin UI's own rule is about who created the quote:

1. Outside production, every quote can be deleted.
2. In production, a quote can be deleted only when its original email or its certificate email matches an entry in `QUOTE_DELETE_ELIGIBLE_EMAIL_PATTERNS`. An entry is either a full email address or a domain suffix starting with `@`, such as `@example.gov.uk`. Matching ignores case.
3. In production, a quote with neither email cannot be deleted.
4. In production, an empty pattern list means no quote can be deleted.

"In production" means `ENVIRONMENT` is `prod`.

When both rules refuse a quote, the commitment certificate is given as the reason.

## Deleting one quote

1. The "Delete quote" button on the quote detail page leads to `GET /quote/{reference}/delete`.
2. The confirmation page repeats the reference and both emails and shows a warning: "Deleting this quote is permanent and cannot be undone." It lists what will be deleted:
   - the quote and its red line boundary
   - the levy (EDP) results for the quote
   - any quote link access tokens
   - email notification records for the quote
3. "Yes, delete this quote" posts to the same path. The handler fetches the quote again and checks that it can still be deleted, then calls `DELETE /quotes/{reference}` on the backend.

Loading the confirmation page fails with a 502 if the backend cannot be reached, a 404 if the quote does not exist, and a 403 if the quote cannot be deleted.

The result is a redirect to the quotes list with a banner:

| Outcome                                                                                         | Banner key                  |
| ----------------------------------------------------------------------------------------------- | --------------------------- |
| Deleted                                                                                         | `quote-deleted`             |
| The backend keeps the quote for its commitment certificate, which it can say by answering 409   | `quote-delete-committed`    |
| The quote is missing or no longer passes the approved-address rule, or the backend answered 403 | `quote-delete-not-eligible` |
| The backend could not be reached, or the delete call failed for another reason                  | `quote-delete-error`        |

## Deleting several quotes

1. Tick quotes on the quotes list and choose "Delete selected". The form is a GET to `/quotes/delete` with the ticked `references`. It accepts up to 100 references, each in the form `NRL-000001`.
2. The confirmation page lists only the selected quotes that can be deleted, with both emails of each. Unknown references are dropped. The selected quotes that cannot be deleted go with the form, so that the result reports them. If nothing can be deleted, the user is sent back to the list: with the commitment certificate as the reason when every quote left out has one, with "No quotes were deleted because none of the selected quotes can be deleted." when commitment certificates and the approved-address rule each left one out, otherwise with "Select at least one quote to delete."
3. As well as the warning and the list above, the confirmation page says: "If any did not have analytics disabled, then audit and Google Analytics events would have been created and will need to be cleaned up or filtered out of reports."
4. "Yes, delete N quotes" posts the references to `/quotes/delete`. The handler fetches the list again and deletes each selected quote that can be. If the list cannot be fetched, nothing is deleted. A quote the backend then keeps, by answering 409, is counted among the quotes that could not be deleted.

One quote failing does not stop the others. The result is a redirect to the quotes list with a banner:

| Outcome                                                                                       | Banner key                   |
| --------------------------------------------------------------------------------------------- | ---------------------------- |
| Every selected quote deleted                                                                  | `quotes-deleted`             |
| Some deleted, others failed or could not be deleted                                           | `quotes-delete-partial`      |
| None deleted, because every quote has a commitment certificate                                | `quotes-delete-committed`    |
| None deleted, because none passed the approved-address rule                                   | `quotes-delete-not-eligible` |
| None deleted, because commitment certificates and the approved-address rule each refused some | `quotes-delete-blocked`      |
| None deleted, for any other reason                                                            | `quotes-delete-failed`       |

Every deletion leaves the same record, whether one quote was deleted on its own or several together. nrf-backend writes an audit event naming the quote by its reference. The event does not say which staff member made the deletion, and the admin UI writes no audit event of its own.

## Source files

- [src/server/routes/home/](../src/server/routes/home/): the quotes list
- [src/server/routes/quote/](../src/server/routes/quote/): the quote detail page
- [src/server/routes/quote/delete/](../src/server/routes/quote/delete/): deleting one quote
- [src/server/routes/quotes/bulk-delete/](../src/server/routes/quotes/bulk-delete/): deleting several quotes
- [src/server/common/helpers/can-delete-quote.js](../src/server/common/helpers/can-delete-quote.js): the approved-address rule, and why a quote cannot be deleted
- [src/server/common/helpers/build-levy-history.js](../src/server/common/helpers/build-levy-history.js): the levy calculation history
- [src/server/common/helpers/email-status-tag.js](../src/server/common/helpers/email-status-tag.js): the Notify status tags
- [src/server/common/services/nrf-backend.js](../src/server/common/services/nrf-backend.js): calls to nrf-backend
