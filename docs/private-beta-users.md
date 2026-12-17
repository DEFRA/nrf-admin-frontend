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

Each form checks every field before anything is sent, and shows all the problems at once:

- the email address must be an email address, on any domain
- the requester and the Jira ticket are required, and the Jira ticket must be a reference such as `NRF2-1234`, in any case

The wording of each message is in the code and its tests.

## Result

After a save, the user is sent back to the list with a banner. It is a success banner, or a problem banner when the address is already on the list, when it is no longer on the list as they are removed, or when the change could not be saved.

If the list cannot be loaded, the list page shows an error and the remove form shows the 502 page.

## Source files

- [src/server/routes/private-beta-users/](../src/server/routes/private-beta-users/): the pages
- [src/server/common/services/private-beta-users.js](../src/server/common/services/private-beta-users.js): the calls to nrf-backend
- [src/server/common/helpers/auditing/](../src/server/common/helpers/auditing/): the audit events
- [src/server/common/components/jira-ticket-link/](../src/server/common/components/jira-ticket-link/): the link to a ticket in Jira
