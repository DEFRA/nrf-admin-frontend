import Joi from 'joi'

import { emailInputField } from '#/server/common/validation/email-input-field.js'
import { jiraTicketField } from '#/server/common/validation/jira-ticket-field.js'
import { requestorField } from '#/server/common/validation/requestor-field.js'

export const addFormPayloadSchema = Joi.object({
  email: emailInputField,
  requestor: requestorField,
  jiraTicket: jiraTicketField
})

export const removeFormPayloadSchema = Joi.object({
  requestor: requestorField,
  jiraTicket: jiraTicketField
})
