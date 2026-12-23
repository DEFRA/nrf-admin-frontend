import { applicantTypeText } from './applicant-type.js'
import {
  agentApplicantTypeText,
  individualApplicantTypeText,
  requestToUseAnswers
} from '#/test-utils/fixtures/quotes.js'

describe('applicantTypeText', () => {
  it.each([
    { relationshipType: 'agent', expected: agentApplicantTypeText },
    { relationshipType: 'employee', expected: 'Employee' },
    { relationshipType: null, expected: individualApplicantTypeText }
  ])(
    'labels a $relationshipType relationship as $expected',
    ({ relationshipType, expected }) => {
      expect(
        applicantTypeText({
          ...requestToUseAnswers.organisation,
          relationshipType
        })
      ).toBe(expected)
    }
  )

  it('labels a user with no organisation as an individual', () => {
    expect(applicantTypeText(null)).toBe(individualApplicantTypeText)
  })
})
