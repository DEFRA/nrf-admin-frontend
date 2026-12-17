import { getSessionCookie } from './session-cookie.js'

const boundary = 'nrf-test-boundary'

/**
 * A multipart form body as a browser sends it. A file field with no data is
 * sent as an empty file part, as when no file is chosen.
 * @param {object} params
 * @param {Record<string, string>} [params.fields]
 * @param {Record<string, Buffer>} [params.files]
 */
export const multipartForm = ({ fields = {}, files = {} }) => ({
  headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
  payload: Buffer.concat([
    ...Object.entries(fields).map(([name, value]) =>
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
      )
    ),
    ...Object.entries(files).flatMap(([name, data]) => [
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${data.length ? 'test.dat' : ''}"\r\nContent-Type: application/octet-stream\r\n\r\n`
      ),
      data,
      Buffer.from('\r\n')
    ]),
    Buffer.from(`--${boundary}--\r\n`)
  ])
})

/**
 * Posts a multipart form, as submitForm does for a urlencoded one.
 * @param {object} params
 * @param {import('@hapi/hapi').Server} params.server
 * @param {string} params.url
 * @param {import('@hapi/hapi').ServerInjectOptions['auth']} [params.auth]
 * @param {Record<string, string>} [params.fields]
 * @param {Record<string, Buffer>} [params.files]
 */
export const submitMultipartForm = async ({
  server,
  url,
  auth,
  fields,
  files
}) => {
  const response = await server.inject({
    method: 'POST',
    url,
    auth,
    ...multipartForm({ fields, files })
  })
  return { response, cookie: getSessionCookie(response) }
}
