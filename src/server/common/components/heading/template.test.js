import { within } from '@testing-library/dom'
import { renderComponent } from '#/test-helpers/component-helpers.js'

describe('Heading Component', () => {
  let heading

  describe('With caption', () => {
    beforeEach(() => {
      const document = renderComponent('heading', {
        text: 'Services',
        caption: 'A page showing available services'
      })
      heading = within(document.body)
    })

    it('Should render app heading component', () => {
      expect(heading.getByTestId('app-heading')).toBeInTheDocument()
    })

    it('Should contain expected heading', () => {
      expect(
        heading.getByRole('heading', { level: 1, name: 'Services' })
      ).toBeInTheDocument()
    })

    it('Should have expected heading caption', () => {
      expect(
        heading.getByText('A page showing available services')
      ).toBeInTheDocument()
    })
  })
})
