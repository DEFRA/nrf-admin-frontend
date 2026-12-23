import Boom from '@hapi/boom'

import { config } from '#/config/config.js'
import { deleteBlockReasons } from '#/server/common/helpers/can-delete-quote.js'
import { getQuote } from './get-quote.js'

export const quoteController = {
  async handler(request, h) {
    const { reference } = request.params
    const result = await getQuote(reference)

    if (result.quote === null) {
      throw Boom.notFound('Quote not found', {
        message: `No quote found with reference ${reference}`
      })
    }

    const commitmentCertificateUrl = result.quote
      ?.commitmentCertificateCreatedAt
      ? `${config.get('frontend.publicUrl')}/request-to-use/commitment-certificate/${encodeURIComponent(reference)}`
      : null

    return h.view('quote/index', {
      commitmentCertificateUrl,
      deleteBlockReasons,
      pageTitle: `Quote ${reference}`,
      heading: `Quote ${reference}`,
      ...result
    })
  }
}
