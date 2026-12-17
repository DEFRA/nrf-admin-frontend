# Private beta users

During the private beta, only the developers whose email address is on the private beta users list can use the service. Natural England asks for someone to be added or removed by raising a Jira ticket. These pages let staff keep the list, recording who asked for each change and its Jira ticket.

- [Pages](#pages)
- [What is recorded](#what-is-recorded)
- [Errors](#errors)
- [Result](#result)
- [Source files](#source-files)

## Pages

| Method | Path                              | Purpose                              |
| ------ | --------------------------------- | ------------------------------------ |
| GET    | `/private-beta-users`             | The list                             |
| GET    | `/private-beta-users/add`         | Add a private beta user: the form    |
| POST   | `/private-beta-users/add`         | Add a private beta user: save        |
| GET    | `/private-beta-users/{id}/remove` | Remove a private beta user: the form |
| POST   | `/private-beta-users/{id}/remove` | Remove a private beta user: remove   |

The list has the heading "Private beta users" and a table with one row per user: their email address, who asked for them to be invited, the Jira ticket of that request, the staff member who added them and when. The Jira ticket links to the ticket in Jira, in a new tab. Each row has a "Remove" link.

The add form asks for:

- the person's email address, on any domain
- the requester: the name of the person who asked for the change
- the Jira ticket for the request, such as `NRF2-1234`

The remove form shows the person's details and asks for the requester and the Jira ticket of the request to remove them.

The admin UI does not hold the list. Each page calls nrf-backend, with its `x-api-key`. The backend keeps the list in its own database and answers with the user that was added or removed.

## What is recorded

- Each addition stores the email address, the requester, the Jira ticket, the email address and name of the signed-in staff member, and the time. The admin frontend takes who added the person from the staff member's session, not from the form, and sends it to the backend.
- An email address can be on the list once only, whatever its case.
- Each addition and each removal writes an audit event. It records the staff member's name and email address, the developer's email address, the requester and the Jira ticket.
- A removal deletes the user's row. The request behind it is kept in the audit event only.

## Errors

Each form checks every field and shows all the problems at once, with the page title prefixed "Error: ". Nothing is saved until every field is filled in.

| Field         | Empty                                                   | Wrong format                                                          |
| ------------- | ------------------------------------------------------- | --------------------------------------------------------------------- |
| Email address | "Enter an email address"                                | "Enter an email address in the correct format, like name@example.com" |
| Requester     | "Enter the name of the person who requested the change" | Must be 255 characters or fewer                                       |
| Jira ticket   | "Enter the Jira ticket reference"                       | "Enter a Jira ticket reference in the format NRF2-1234"               |

The lower-case form of a Jira ticket is accepted and saved in upper case.

## Result

After a save, the user is sent back to the list with a banner.

| Outcome                                        | Banner                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Added or removed                               | "Private beta user added." or "Private beta user removed."                    |
| The email address is already on the list       | "There is a problem". "That email address is already on the list."            |
| The user is no longer on the list when removed | "There is a problem". "That email address is no longer on the list."          |
| The backend fails, or cannot be reached        | "There is a problem". "The change was not saved. Check the logs for details." |

If the list cannot be loaded, the list page shows "The list could not be loaded. Check the logs for details." and the remove form shows the 502 page.

## Source files

- [src/server/routes/private-beta-users/](../src/server/routes/private-beta-users/): the pages
- [src/server/common/services/private-beta-users.js](../src/server/common/services/private-beta-users.js): the calls to nrf-backend
- [src/server/common/helpers/auditing/](../src/server/common/helpers/auditing/): the audit events
- [src/server/common/components/jira-ticket-link/](../src/server/common/components/jira-ticket-link/): the link to a ticket in Jira
