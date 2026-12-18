import Joi from 'joi'

// Generous: a reference is 15 characters, so one that is too long reaches the
// form's own message instead of a 400 page
const MAX_JIRA_TICKET_INPUT_LENGTH = 50

/** A Jira ticket reference as typed into a form, before the form checks it */
export const jiraTicketField = Joi.string()
  .trim()
  .max(MAX_JIRA_TICKET_INPUT_LENGTH)
  .allow('')
  .default('')
