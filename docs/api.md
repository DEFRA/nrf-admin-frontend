# API routes

As well as the pages for staff, the service exposes machine-to-machine routes. They let a client with the bearer token upload files to S3 through CDP Uploader, and start, check and undo a reference-data reload in the impact assessor.

Nothing in the NRF repositories calls these routes. They exist for loading reference data into the impact assessor's database: the files are uploaded to the bucket the impact assessor reads, and a reload then loads them.

- [Authentication](#authentication)
- [Data sync](#data-sync)
- [Uploads](#uploads)
- [Local development](#local-development)
- [Source files](#source-files)

## Authentication

Every route in this page requires a bearer token in the `Authorization` header:

```
Authorization: Bearer <UPLOAD_API_BEARER_TOKEN>
```

- The token is compared in constant time.
- A missing, wrong or malformed token gets a 401.
- While `UPLOAD_API_BEARER_TOKEN` is empty, every request is rejected.
- The token is not checked at all when sign-in is switched off with `DISABLE_AUTH=true`. That setting is for local development only.
- A bearer token is not tied to a staff member or a sign-in session. These routes skip the sign-in and the CSRF check.
- A request that fails validation gets a 400. Unknown fields count as a failure.

Only the errors listed in the tables on this page have a JSON body. The 401 and the validation 400 are HTML error pages.

## Data sync

The impact assessor can reload its reference tables from `pg_dump` files held in S3. These routes call the impact assessor's `/admin/data-sync` endpoints for the caller. The service adds the `x-data-sync-token` (`DATA_SYNC_TOKEN`), so the caller needs neither that token nor access to the impact assessor.

What a reload does is described in the impact-assessor README, under [Reference data reload](https://github.com/DEFRA/nrf-impact-assessor#reference-data-reload).

| Method | Path                      | Purpose                                      |
| ------ | ------------------------- | -------------------------------------------- |
| POST   | `/api/data-sync`          | Start a reload                               |
| POST   | `/api/data-sync/rollback` | Undo the most recent reload, or named tables |
| GET    | `/api/data-sync/{runId}`  | Check the status of a reload                 |

### Start a reload

`POST /api/data-sync?force=false`

The body is a manifest that names, for each table to reload, the S3 key of its dump file and the version to record:

```json
{
  "tables": {
    "nn_catchments": {
      "key": "20260727/nn_catchments.sql.gz",
      "version": "20260727_090000"
    }
  }
}
```

- At least one table is required. Table names can be up to 255 characters.
- `key` is relative to the path prefix the impact assessor is configured with. It is a single key of up to 1024 characters, or, for a dump split into parts, the ordered list of part keys.
- `version` can be up to 255 characters.
- `force` is a query parameter that defaults to `false` and is passed to the impact assessor.

The manifest is sent to the impact assessor unchanged.

| Status | Body                                                    | When                                                                                                           |
| ------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 202    | `{ "runId": "…", "status": "…" }`                       | The reload has started. Check it with the status route                                                         |
| 409    | `{ "error": "A data sync run is already in progress" }` | A reload is already running                                                                                    |
| 400    | `{ "error": "…" }`                                      | The impact assessor rejected the manifest. The error repeats its reason, or reads "Invalid data sync manifest" |
| 502    | `{ "error": "Upstream data sync service unavailable" }` | Any other failure                                                                                              |

### Undo a reload

`POST /api/data-sync/rollback`

The body is optional:

- `{ "tables": ["table_a", "table_b"] }` rolls back those tables.
- An empty body rolls back the tables of the most recent reload.

| Status | Body                                                      | When                                                                                                                                                                                        |
| ------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 200    | `{ "rolledBack": { … }, "skipped": { … } }`               | The rollback ran. `rolledBack` maps each table to the versions it moved between (`from` and `to`), and `skipped` maps each table that was left alone to the reason                          |
| 409    | `{ "error": "A data sync run is currently in progress" }` | A reload is running                                                                                                                                                                         |
| 400    | `{ "error": "…" }`                                        | There is nothing to roll back, or a named table is not one the impact assessor allows. The error repeats its reason, or reads "No reference tables to roll back, or an unknown table named" |
| 502    | `{ "error": "Upstream data sync service unavailable" }`   | Any other failure                                                                                                                                                                           |

### Check a reload

`GET /api/data-sync/{runId}`

`runId` is the value returned when the reload started. It has to be a UUID: any other value gets a 400.

| Status | Body                                                    | When                  |
| ------ | ------------------------------------------------------- | --------------------- |
| 200    | The impact assessor's status payload                    | The reload is known   |
| 404    | `{ "error": "Data sync run not found" }`                | No reload has that id |
| 502    | `{ "error": "Upstream data sync service unavailable" }` | Any other failure     |

The status payload is returned unchanged, so its field names are the impact assessor's, in snake case. The other two data sync routes return camel case.

## Uploads

These routes wrap CDP Uploader so that a client can send a file to S3 and wait for the virus scan. CDP Uploader does the scanning. The service decides which bucket and path a file goes to, so a client can only narrow the path.

An upload takes three requests:

1. Start it with `POST /api/uploads/initiate`, which returns an `uploadId` and an `uploadUrl`.
2. Send the file to the `uploadUrl`, a path on this service.
3. Ask for the scan result with `GET /api/uploads/{uploadId}/status`, until the scan has finished.

| Method | Path                             | Purpose                                        |
| ------ | -------------------------------- | ---------------------------------------------- |
| POST   | `/api/uploads/initiate`          | Start an upload                                |
| POST   | `/upload-and-scan/{uploadId}`    | Send the file                                  |
| GET    | `/api/uploads/{uploadId}/status` | The virus scan status                          |
| GET    | `/api/uploads/{uploadId}`        | Everything CDP Uploader knows about the upload |
| GET    | `/api/uploads/files`             | List the files in the bucket                   |

### Start an upload

`POST /api/uploads/initiate`

| Field         | Required | Rule                                                                                                                                                  |
| ------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `redirect`    | Yes      | A relative path on this service's own origin, such as `/done`. CDP Uploader sends a browser there after an upload                                     |
| `s3SubPath`   | No       | A path under the configured path prefix: letters, digits, `/`, `_` and `-`, up to 200 characters                                                      |
| `metadata`    | No       | An object whose keys are up to 100 characters and whose values are numbers, booleans or strings of up to 1,000 characters. It is stored with the file |
| `maxFileSize` | No       | A whole number of bytes no greater than the configured maximum                                                                                        |

The bucket is always `CDP_UPLOADER_S3_BUCKET`, and the path is `CDP_UPLOADER_S3_PATH_PREFIX` followed by `s3SubPath`. A client cannot choose another bucket.

| Status | Body                                                     | When                              |
| ------ | -------------------------------------------------------- | --------------------------------- |
| 200    | `{ "uploadId": "…", "uploadUrl": "/upload-and-scan/…" }` | The upload has started            |
| 502    | `{ "error": "Upstream upload service unavailable" }`     | CDP Uploader could not be reached |

### Send the file

`POST /upload-and-scan/{uploadId}`

The body is the upload itself, in the format CDP Uploader expects. The service does not parse it: the body is streamed to CDP Uploader untouched, along with only three of the request headers: `content-type`, `content-length` and `x-filename`.

The upload is rejected if it is larger than `CDP_UPLOADER_MAX_FILE_SIZE` (104857600 bytes by default, 100 MB).

`uploadId` is 8 to 128 characters: letters, digits, `_` and `-`.

| Status                                               | Body                                                          | When                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------- |
| 200                                                  | `{ "uploadId": "…", "statusUrl": "/api/uploads/{uploadId}" }` | CDP Uploader accepted the file. The scan result is not known yet    |
| The status CDP Uploader returned, such as 400 or 413 | CDP Uploader's own body                                       | CDP Uploader rejected the file, for example because it is too large |
| 502                                                  | `{ "error": "Upstream upload service unavailable" }`          | CDP Uploader could not be reached                                   |

### Check the virus scan

`GET /api/uploads/{uploadId}/status`

| Status | Body                                                 | When                                                                                       |
| ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 200    | `{ "uploadStatus": "…" }`                            | CDP Uploader answered. The status is the one it reports, or `unknown` when it reports none |
| 502    | `{ "error": "Upstream upload service unavailable" }` | CDP Uploader could not be reached, or did not find the upload                              |

### Get the details of an upload

`GET /api/uploads/{uploadId}`

| Status | Body                                                 | When                  |
| ------ | ---------------------------------------------------- | --------------------- |
| 200    | CDP Uploader's status payload, unchanged             | The upload is known   |
| 404    | `{ "error": "Upload not found" }`                    | No upload has that id |
| 502    | `{ "error": "Upstream upload service unavailable" }` | Any other failure     |

### List the files in the bucket

`GET /api/uploads/files`

This reads the bucket directly with S3, using the AWS credentials in the environment.

| Query parameter | Rule                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `prefix`        | A path under the configured path prefix, with the same rule as `s3SubPath` |
| `maxKeys`       | The most entries to return, from 1 to 1000                                 |
| `token`         | The `nextToken` from an earlier page, to fetch the next one                |

| Status | Body                                                                                                         | When                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| 200    | `{ "files": [ { "key": "…", "size": 123, "lastModified": "…" } ], "isTruncated": false, "nextToken": null }` | S3 answered. `isTruncated` is `true` when more entries follow, and `nextToken` is the token for the next page |
| 502    | `{ "error": "Unable to list files" }`                                                                        | S3 could not be reached                                                                                       |

## Local development

The meta-repo's local stack runs the service with `DISABLE_AUTH=true`, so the API routes accept requests there without a token. They are not configured beyond that: CDP Uploader's address and the bucket are not set, and the impact assessor runs without the data sync endpoints, so the calls fail.

Two ways to configure them yourself:

- Run the service with `npm run dev` and put `UPLOAD_API_BEARER_TOKEN`, the CDP Uploader settings and the impact assessor settings in a `.env` file in the repository root. The API routes need no sign-in.
- Use the service's own [compose.yml](../compose.yml). It sets the token to `local-dev-token` unless `UPLOAD_API_BEARER_TOKEN` is set, and runs floci, Redis and CDP Uploader with a mocked virus scanner. It expects the impact assessor on the host machine, with data sync enabled and the same bucket and path prefix as `CDP_UPLOADER_S3_BUCKET` and `CDP_UPLOADER_S3_PATH_PREFIX`. The service does not start in this environment as things stand, see [Docker Compose](../README.md#docker-compose) in the README.

## Source files

- [src/server/routes/api/data-sync/](../src/server/routes/api/data-sync/): the data sync routes
- [src/server/routes/api/uploads/](../src/server/routes/api/uploads/): the upload routes
- [src/server/common/helpers/auth/bearer-auth.js](../src/server/common/helpers/auth/bearer-auth.js): the bearer token check
- [src/server/common/services/impact-assessor.js](../src/server/common/services/impact-assessor.js): the data sync calls to the impact assessor
- [src/server/common/services/cdp-uploader/cdp-uploader.js](../src/server/common/services/cdp-uploader/cdp-uploader.js): the calls to CDP Uploader
- [src/server/common/services/s3/s3.js](../src/server/common/services/s3/s3.js): the call to S3
