import { Readable } from 'node:stream'

import { HttpResponse } from 'msw'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { config } from '#/config/config.js'
import { captureOn, failWith } from '#/test-utils/msw-capture.js'
import { setupMswServer } from '#/test-utils/setup-msw-server.js'
import {
  initiateUpload,
  proxyUpload,
  getUploadStatus,
  getUploadDetails,
  getCdpUploaderUrl
} from './cdp-uploader.js'

const capture = captureOn(setupMswServer())

const urlSetting = 'cdpUploader.url'
const uploaderUrl = 'http://localhost:7337'
const originalUrl = config.get(urlSetting)
const uploadId = 'u1'
const statusUrl = `${uploaderUrl}/status/${uploadId}`
const unreachable = () => HttpResponse.error()

beforeAll(() => config.set(urlSetting, uploaderUrl))
afterAll(() => config.set(urlSetting, originalUrl))

describe('getCdpUploaderUrl', () => {
  it('returns the configured cdpUploader.url', () => {
    expect(getCdpUploaderUrl()).toBe(uploaderUrl)
  })
})

describe('initiateUpload', () => {
  const initiateUrl = `${uploaderUrl}/initiate`
  const upload = {
    redirect: 'https://r',
    s3Bucket: 'bucket',
    s3Path: 'p',
    metadata: { a: 1 },
    maxFileSize: 10
  }

  it('posts payload and returns ids', async () => {
    const uploadUrl = `/upload-and-scan/${uploadId}`
    const requests = capture('post', initiateUrl, () =>
      HttpResponse.json({ uploadId, uploadUrl: `http://x${uploadUrl}` })
    )

    expect(await initiateUpload(upload)).toEqual({ uploadId, uploadUrl })
    expect(JSON.parse(requests[0].body)).toEqual(upload)
  })

  it('returns an error when the uploader cannot be reached', async () => {
    capture('post', initiateUrl, unreachable)

    expect(await initiateUpload(upload)).toEqual({
      error: 'Unable to initiate upload'
    })
  })
})

describe('proxyUpload', () => {
  const uploadUrl = `${uploaderUrl}/upload-and-scan/${uploadId}`

  it('streams the body and relays the upstream response without following its redirect', async () => {
    const location = `/upload-received/${uploadId}`
    const fileContent = 'the file'
    const forwarded = {
      'content-type': 'multipart/form-data; boundary=x',
      'content-length': String(fileContent.length),
      'x-filename': 'map.geojson'
    }
    const requests = capture(
      'post',
      uploadUrl,
      () => new HttpResponse('moved', { status: 302, headers: { location } })
    )

    const result = await proxyUpload({
      uploadId,
      stream: Readable.from([fileContent]),
      headers: { ...forwarded, authorization: 'Bearer secret' }
    })

    expect(result.statusCode).toBe(302)
    expect(result.headers.location).toBe(location)
    expect(Buffer.concat(await result.stream.toArray()).toString()).toBe(
      'moved'
    )
    const [{ headers, body }] = requests
    expect(body).toBe(fileContent)
    expect(Object.fromEntries(headers)).toMatchObject(forwarded)
    // Only the allow-listed headers are forwarded
    expect(headers.has('authorization')).toBe(false)
  })

  it('returns an error when the uploader cannot be reached', async () => {
    capture('post', uploadUrl, unreachable)

    expect(
      await proxyUpload({ uploadId, stream: Readable.from(['x']) })
    ).toEqual({ error: 'Unable to proxy upload' })
  })
})

describe('getUploadStatus', () => {
  it('returns uploadStatus from payload', async () => {
    capture('get', statusUrl, () =>
      HttpResponse.json({ uploadStatus: 'ready' })
    )

    expect(await getUploadStatus(uploadId)).toEqual({ uploadStatus: 'ready' })
  })

  it('returns an error when the uploader cannot be reached', async () => {
    capture('get', statusUrl, unreachable)

    expect(await getUploadStatus(uploadId)).toEqual({
      uploadStatus: 'error',
      error: 'Unable to check upload status'
    })
  })
})

describe('getUploadDetails', () => {
  it('returns full upstream payload', async () => {
    const details = { uploadStatus: 'ready', form: { file: {} } }
    capture('get', statusUrl, () => HttpResponse.json(details))

    expect(await getUploadDetails(uploadId)).toEqual(details)
  })

  it('returns error shape with statusCode on failure', async () => {
    capture('get', statusUrl, failWith(404, {}))

    expect(await getUploadDetails(uploadId)).toEqual({
      uploadStatus: 'error',
      error: 'Unable to fetch upload details',
      statusCode: 404
    })
  })
})
