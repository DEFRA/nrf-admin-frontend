# nrf-admin-frontend

[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_nrf-admin-frontend&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=DEFRA_nrf-admin-frontend)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_nrf-admin-frontend&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=DEFRA_nrf-admin-frontend)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_nrf-admin-frontend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=DEFRA_nrf-admin-frontend)

nrf-admin-frontend is the internal admin UI for the Nature Restoration Fund (NRF) service. NRF Digital staff use it to:

- look up any quote, with its levy calculation history and the emails sent about it
- delete quotes that were never genuine customer activity
- maintain the levy reference data held by the impact assessor: the base price of each Environmental Delivery Plan (EDP), and the inflation index
- clear the map tile cache of the public frontend
- manage who is invited to the private beta
- load reference data into the impact assessor's database, through an API

It is a Hapi.js app, rendered on the server with Nunjucks and GOV.UK Frontend. It is one of the services in the [nrf-solution](https://github.com/DEFRA/nrf-solution) meta-repo, which runs the whole NRF stack locally.

Staff sign in with Entra ID. The app listens on port 3000. In the local stack it is at http://localhost:3002.

- [Features](#features)
- [Pages and routes](#pages-and-routes)
- [Services it calls](#services-it-calls)
- [Configuration](#configuration)
- [Logs and tracing](#logs-and-tracing)
- [Local development](#local-development)
  - [In the meta-repo](#in-the-meta-repo)
  - [Standalone](#standalone)
  - [Git hooks](#git-hooks)
- [Testing](#testing)
- [Npm scripts](#npm-scripts)
- [Update dependencies](#update-dependencies)
- [Formatting](#formatting)
- [Docker](#docker)
  - [Development image](#development-image)
  - [Production image](#production-image)
  - [Docker Compose](#docker-compose)
- [Dependabot](#dependabot)
- [SonarCloud](#sonarcloud)
- [Licence](#licence)
  - [About the licence](#about-the-licence)

## Features

| Feature            | What it is for                                                                     | Where to read more                                         |
| ------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Quotes             | Looking up a quote, and deleting quotes with an approved email address             | [docs/quotes.md](./docs/quotes.md)                         |
| Base prices        | Adding, changing and deleting the levy base price of an EDP                        | [docs/base-prices.md](./docs/base-prices.md)               |
| Inflation index    | Adding, changing and deleting the RICS CIL Index used to inflation-adjust the levy | [docs/inflation-index.md](./docs/inflation-index.md)       |
| Map tile cache     | Clearing the map tiles cached by the public frontend                               | [docs/map-tile-cache.md](./docs/map-tile-cache.md)         |
| Private beta users | Adding and removing the developers invited to the private beta                     | [docs/private-beta-users.md](./docs/private-beta-users.md) |
| Data sync API      | Starting, undoing and checking a reference-data reload in the impact assessor      | [docs/api.md](./docs/api.md)                               |
| Uploads API        | Uploading files to S3 through CDP Uploader, and checking the virus scan            | [docs/api.md](./docs/api.md)                               |
| Sign-in            | Entra ID sign-in for staff, sessions and CSRF protection                           | [docs/authentication.md](./docs/authentication.md)         |

## Pages and routes

Every route is a Hapi plugin in its own folder under [`src/server/routes/`](./src/server/routes/).

The auth column has three values. "Sign-in" means the route needs a staff member's session and otherwise redirects to `/sign-in`. "None" means the route is open. "Bearer token" means the route needs the API token, see [docs/api.md](./docs/api.md).

| Method    | Path                              | Auth         | Purpose                                       |
| --------- | --------------------------------- | ------------ | --------------------------------------------- |
| GET       | `/`                               | Sign-in      | Quotes list                                   |
| GET       | `/quote/{reference}`              | Sign-in      | Quote detail                                  |
| GET       | `/quote/{reference}/delete`       | Sign-in      | Confirm deleting one quote                    |
| POST      | `/quote/{reference}/delete`       | Sign-in      | Delete one quote                              |
| GET       | `/quotes/delete`                  | Sign-in      | Confirm deleting the selected quotes          |
| POST      | `/quotes/delete`                  | Sign-in      | Delete the selected quotes                    |
| GET       | `/base-prices`                    | Sign-in      | Base price history for each EDP               |
| GET       | `/base-prices/add`                | Sign-in      | Add a base price: form                        |
| POST      | `/base-prices/add`                | Sign-in      | Add a base price: save                        |
| GET       | `/base-prices/{id}`               | Sign-in      | Base price details                            |
| GET       | `/base-prices/{id}/change`        | Sign-in      | Change a base price: form                     |
| POST      | `/base-prices/{id}/change`        | Sign-in      | Change a base price: save                     |
| GET       | `/base-prices/{id}/delete`        | Sign-in      | Confirm deleting a base price                 |
| POST      | `/base-prices/{id}/delete`        | Sign-in      | Delete a base price                           |
| GET       | `/inflation-index`                | Sign-in      | Inflation index for each charging year        |
| GET       | `/inflation-index/history`        | Sign-in      | Record of the inflation indexes added         |
| GET       | `/inflation-index/add`            | Sign-in      | Add an inflation index: form                  |
| POST      | `/inflation-index/add`            | Sign-in      | Add an inflation index: save                  |
| GET       | `/inflation-index/{id}`           | Sign-in      | Inflation index details                       |
| GET       | `/inflation-index/{id}/change`    | Sign-in      | Change an inflation index: form               |
| POST      | `/inflation-index/{id}/change`    | Sign-in      | Change an inflation index: save               |
| GET       | `/inflation-index/{id}/delete`    | Sign-in      | Confirm deleting an inflation index           |
| POST      | `/inflation-index/{id}/delete`    | Sign-in      | Delete an inflation index                     |
| GET       | `/map-tile-cache`                 | Sign-in      | Map tile cache page                           |
| POST      | `/map-tile-cache/clear`           | Sign-in      | Clear the public frontend's map tile cache    |
| GET       | `/private-beta-users`             | Sign-in      | Private beta users list                       |
| GET       | `/private-beta-users/add`         | Sign-in      | Add a private beta user: form                 |
| POST      | `/private-beta-users/add`         | Sign-in      | Add a private beta user: save                 |
| GET       | `/private-beta-users/{id}/remove` | Sign-in      | Confirm removing a private beta user          |
| POST      | `/private-beta-users/{id}/remove` | Sign-in      | Remove a private beta user                    |
| GET       | `/sign-in`                        | None         | Start sign-in                                 |
| GET       | `/sign-out`                       | Sign-in      | Sign out                                      |
| GET, POST | `/auth/callback`                  | None         | Sign-in response from Entra ID                |
| POST      | `/api/data-sync`                  | Bearer token | Start a reference-data reload                 |
| POST      | `/api/data-sync/rollback`         | Bearer token | Undo a reload                                 |
| GET       | `/api/data-sync/{runId}`          | Bearer token | Status of a reload                            |
| POST      | `/api/uploads/initiate`           | Bearer token | Start an upload                               |
| POST      | `/upload-and-scan/{uploadId}`     | Bearer token | Send the file for an upload                   |
| GET       | `/api/uploads/files`              | Bearer token | List the files in the bucket                  |
| GET       | `/api/uploads/{uploadId}/status`  | Bearer token | Virus scan status of an upload                |
| GET       | `/api/uploads/{uploadId}`         | Bearer token | Details of an upload                          |
| GET       | `/health`                         | None         | Health check, used by the platform            |
| GET       | `/about`                          | Sign-in      | Template page, not linked from the navigation |

The header navigation has seven sections: Quotes, Base prices, Inflation index, Map tile cache, Certificate access, Private beta users and SSCL file exchange. "Sign out" is added when the staff member is signed in.

## Services it calls

| Service         | Address                                                  | Credential                                                                                                                                                                | Used for                                                     |
| --------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| nrf-backend     | `NRF_BACKEND_API_URL`                                    | `x-api-key` header set from `BACKEND_API_KEY`                                                                                                                             | Reading and deleting quotes, and the private beta users list |
| nrf-frontend    | `NRF_FRONTEND_API_URL`                                   | `x-api-key` header set from `FRONTEND_API_KEY`                                                                                                                            | Clearing the map tile cache                                  |
| impact assessor | `NRF_IMPACT_ASSESSOR_API_URL`                            | `x-api-key` header set from `IMPACT_ASSESSOR_API_KEY` for base prices and the inflation index, and an `x-data-sync-token` header set from `DATA_SYNC_TOKEN` for data sync | Base prices, the inflation index and data sync               |
| CDP Uploader    | `CDP_UPLOADER_URL`                                       | None                                                                                                                                                                      | The uploads API                                              |
| S3              | `AWS_REGION`, and `AWS_S3_ENDPOINT` for a local emulator | AWS credentials from the environment                                                                                                                                      | Listing uploaded files                                       |
| Entra ID        | `OIDC_WELL_KNOWN_CONFIGURATION_URL`                      | Federated credential from `AZURE_IDENTITY_POOL_ID`                                                                                                                        | Staff sign-in                                                |
| Redis           | `REDIS_HOST`                                             | `REDIS_USERNAME` and `REDIS_PASSWORD`                                                                                                                                     | The sign-in session cache in production                      |

When `HTTP_PROXY` is set, outbound HTTP calls go through that proxy. The cloud platform reaches the internet through a proxy, and the meta-repo's local stack does the same. The proxy is set up in [`src/server/common/helpers/proxy/setup-proxy.js`](./src/server/common/helpers/proxy/setup-proxy.js).

Tracing is covered under [Logs and tracing](#logs-and-tracing).

## Configuration

The table lists the variables that change how the service behaves.

| Variable                                                                                                       | What it controls                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DISABLE_AUTH`                                                                                                 | When `true`, sign-in is skipped and every request is treated as coming from "Local Dev User". The API routes then accept requests without their token. Local development only                                                                                                                                                                                                            |
| `ENVIRONMENT`                                                                                                  | The CDP environment the app runs in, such as `dev` or `prod`. The approved-address rule for deleting quotes applies only when this is `prod`                                                                                                                                                                                                                                             |
| `QUOTE_DELETE_ELIGIBLE_EMAIL_PATTERNS`                                                                         | A comma-separated list of email addresses and `@domain` entries. In production, a quote may be deleted if either its original or its certificate email matches one. nrf-backend has its own variable of the same name, which needs the same value: it decides which quotes with a commitment certificate can still be deleted. An empty list means no quote can be deleted in production |
| `CERTIFICATE_ACCESS_ALLOWED_EMAILS`                                                                            | A comma-separated list of email addresses and `@domain` entries that may be given commitment certificate access. Defaults to `@defra.gov.uk`, `@defra.onmicrosoft.com` and `@naturalengland.org.uk`                                                                                                                                                                                      |
| `NRF_BACKEND_API_URL`, `BACKEND_API_KEY`                                                                       | nrf-backend's address, and the key sent to it                                                                                                                                                                                                                                                                                                                                            |
| `NRF_FRONTEND_API_URL`, `FRONTEND_API_KEY`                                                                     | nrf-frontend's address, and the key sent to it                                                                                                                                                                                                                                                                                                                                           |
| `NRF_FRONTEND_PUBLIC_URL`                                                                                      | nrf-frontend's public address, used for the commitment certificate link                                                                                                                                                                                                                                                                                                                  |
| `NRF_IMPACT_ASSESSOR_API_URL`, `IMPACT_ASSESSOR_API_KEY`, `DATA_SYNC_TOKEN`                                    | The impact assessor's address, the key sent to it, and the token sent on data sync calls                                                                                                                                                                                                                                                                                                 |
| `UPLOAD_API_BEARER_TOKEN`                                                                                      | The token the API routes require. Every API request is rejected while it is empty                                                                                                                                                                                                                                                                                                        |
| `CDP_UPLOADER_URL`, `CDP_UPLOADER_S3_BUCKET`, `CDP_UPLOADER_S3_PATH_PREFIX`, `CDP_UPLOADER_MAX_FILE_SIZE`      | CDP Uploader's address, the bucket and path prefix that uploads go to, and the largest upload allowed, in bytes (104857600 by default)                                                                                                                                                                                                                                                   |
| `AWS_REGION`, `AWS_S3_ENDPOINT`                                                                                | Where the uploads API reads the bucket. `AWS_S3_ENDPOINT` points at a local emulator such as floci                                                                                                                                                                                                                                                                                       |
| `AZURE_CLIENT_ID`, `OIDC_WELL_KNOWN_CONFIGURATION_URL`, `AZURE_IDENTITY_POOL_ID`, `ENTRA_ID_TEAM_ADMIN_EMAILS` | Entra ID sign-in: the app registration, the discovery document, the federated credential, and the email addresses allowed to sign in                                                                                                                                                                                                                                                     |
| `REDIS_HOST`, `REDIS_USERNAME`, `REDIS_PASSWORD`                                                               | Redis, used for the sign-in session cache in production                                                                                                                                                                                                                                                                                                                                  |

The service refuses to start in production without `BACKEND_API_KEY`, `FRONTEND_API_KEY`, `IMPACT_ASSESSOR_API_KEY`, `DATA_SYNC_TOKEN`, `UPLOAD_API_BEARER_TOKEN`, `CDP_UPLOADER_URL`, `CDP_UPLOADER_S3_BUCKET` and `AZURE_IDENTITY_POOL_ID`.

Every setting is defined in [`src/config/config.js`](./src/config/config.js), with a description and its default. That file is the source of truth for the defaults. The settings for each deployed environment are held in [cdp-app-config](https://github.com/DEFRA/cdp-app-config), under `services/nrf-admin-frontend/<environment>/nrf-admin-frontend.env`.

## Logs and tracing

Several error banners tell the user to check the logs. Each failed call is logged at `error` level with the error. The log message starts with:

| Failure                                            | Log message                                                                                                                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The quotes list or the quote page cannot be loaded | `Backend request failed`, then `Failed to fetch quotes from backend`                                                                                                                                                                                    |
| A quote cannot be deleted                          | `Backend delete request failed`, then `Failed to delete quote in backend`                                                                                                                                                                               |
| A base price call fails                            | `Unable to fetch base prices`, `Unable to add base price`, `Unable to change base price` or `Unable to delete base price`, each followed by `failed - url: …, statusCode: …`                                                                            |
| An inflation index call fails                      | `Unable to fetch inflation indexes`, `Unable to fetch the inflation index change history`, `Unable to add inflation index`, `Unable to change inflation index` or `Unable to delete inflation index`, each followed by `failed - url: …, statusCode: …` |
| The map tile cache cannot be cleared               | `Frontend tile cache clear request failed`, then `Failed to clear tile cache`                                                                                                                                                                           |
| A private beta users call fails                    | `Unable to fetch private beta users`, `Unable to add private beta user` or `Unable to remove private beta user`, each followed by `failed - statusCode: …`                                                                                              |
| A data sync call fails                             | `Error triggering data sync`, `Error triggering data sync rollback` or `Error fetching data sync status`, each followed by the address and status code                                                                                                  |
| An upload call fails                               | `Error initiating upload`, `Error proxying upload`, `Error fetching upload status` or `Error fetching upload details`, each followed by the address                                                                                                     |
| The files in the bucket cannot be listed           | `Error listing S3 files`                                                                                                                                                                                                                                |

When a request arrives with an `x-cdp-request-id` header (`TRACING_HEADER`), every log line for that request carries its value as the trace ID. The header is passed on to each service the app calls, so a request can be followed across services.

Logs are written as JSON in production and in a format that is easier to read otherwise (`LOG_FORMAT`). The level is set by `LOG_LEVEL`. Requests for `/health` and static assets are not logged. In production the `Authorization` and `Cookie` request headers and the response headers are removed from what is logged (`LOG_REDACT`).

## Local development

### In the meta-repo

The service normally runs as part of the NRF stack. From the root of [nrf-solution](https://github.com/DEFRA/nrf-solution):

```bash
tilt up
```

The admin UI is at http://localhost:3002 and reloads when its source changes. In the local stack `DISABLE_AUTH` is `true`, so nobody has to sign in.

The nrf-solution [README](https://github.com/DEFRA/nrf-solution/blob/main/README.md) and [running and workflow](https://github.com/DEFRA/nrf-solution/blob/main/docs/running-workflow.md) docs cover the setup, the ports and troubleshooting for the whole stack.

### Standalone

To use the correct version of Node.js, install [nvm](https://github.com/nvm-sh/nvm) and run `nvm use`. The version is the one in `.nvmrc` and in `engines` in `package.json`.

Install the dependencies and start the app:

```bash
npm install
npm run dev
```

`npm run dev` starts the app with nodemon on port 3000. It reloads when `src/server` or `src/config` changes, and it reads a `.env` file in the repository root if there is one. Without the meta-repo's settings, the service addresses and keys in [Configuration](#configuration) have to be provided.

### Git hooks

Install git hooks (optional — also run automatically on `npm install` via the `prepare` script)

```bash
npm run setup:husky
```

The pre-commit hook runs the `git:pre-commit-hook` script (security audit, format check, lint and tests).

## Testing

```bash
npm test
```

Vitest runs the tests in `src/`. They sit next to the code they test:

- `*.test.js` beside a helper or a service tests that unit
- `page.test.js` in a route's folder renders its pages and checks what the user sees
- `accessibility.test.js` in a route's folder runs axe on its pages

Upstream services such as nrf-backend and the impact assessor are stubbed with Mock Service Worker (MSW), so the tests call nothing outside the service. `npm run test:watch` runs the tests again on each change.

## Npm scripts

| Script                        | What it does                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `npm run dev`                 | Start the app with nodemon, reloading on changes                                   |
| `npm start`                   | Build the assets and start the app in production mode                              |
| `npm test`                    | Run the tests once, with a coverage report                                         |
| `npm run test:watch`          | Run the tests again on each change                                                 |
| `npm run lint`                | Run ESLint and Stylelint                                                           |
| `npm run format`              | Format the code with Prettier                                                      |
| `npm run format:check`        | Check that the code is formatted                                                   |
| `npm run security-audit`      | Fail on a moderate or worse vulnerability in the production dependencies           |
| `npm run git:pre-commit-hook` | What the pre-commit hook runs: `security-audit`, `format:check`, `lint` and `test` |

## Update dependencies

To update dependencies use [npm-check-updates](https://github.com/raineorshine/npm-check-updates):

> The following script is a good start. Check out all the options on
> [npm-check-updates](https://github.com/raineorshine/npm-check-updates)

```bash
ncu --interactive --format group
```

## Formatting

#### Windows prettier issue

If you are having issues with formatting of line breaks on Windows update your global git config by running:

```bash
git config --global core.autocrlf false
```

## Docker

### Development image

Build:

```bash
docker build --target development --no-cache --tag nrf-admin-frontend:development .
```

Run:

```bash
docker run -p 3000:3000 nrf-admin-frontend:development
```

### Production image

Build:

```bash
docker build --no-cache --tag nrf-admin-frontend .
```

Run:

```bash
docker run -p 3000:3000 nrf-admin-frontend
```

### Docker Compose

A standalone local environment with:

- Floci, which emulates AWS S3 and SQS
- Redis
- CDP Uploader, with a mocked virus scanner
- MongoDB, which this service does not use
- This service, on port 3000

```bash
docker compose up --build -d
```

The other NRF services are not included. The service expects to reach the impact assessor on the host machine, at `host.docker.internal:8085` unless `NRF_IMPACT_ASSESSOR_API_URL` says otherwise.

The service does not start in this environment as things stand. `compose.yml` runs it in production mode without `FRONTEND_API_KEY` or `AZURE_IDENTITY_POOL_ID`, which the service requires in production. To use the environment, set both in a `compose.override.yml`.

## Dependabot

Dependabot is enabled. The configuration lives in [.github/dependabot.yml](.github/dependabot.yml) and covers
npm dependencies and GitHub Actions, on a weekly schedule.

Minor and patch updates to direct npm dependencies arrive together in one pull request. It is approved and merged automatically once its checks pass. Major updates arrive as separate pull requests and are left for review, as are updates to GitHub Actions. The workflow that does this is [dependabot-auto-merge.yml](.github/workflows/dependabot-auto-merge.yml).

## SonarCloud

Instructions for setting up SonarCloud can be found in [sonar-project.properties](./sonar-project.properties).

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3

### About the licence

The Open Government Licence (OGL) was developed by the Controller of Her Majesty's Stationery Office (HMSO) to enable
information providers in the public sector to license the use and re-use of their information under a common open
licence.

It is designed to encourage use and re-use of information freely and flexibly, with only a few conditions.
