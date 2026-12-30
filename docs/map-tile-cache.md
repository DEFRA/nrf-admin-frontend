# Map tile cache

The public frontend (nrf-frontend) keeps the map tiles it serves in Redis, so it does not fetch the same tile twice. A tile stays cached for up to 30 days. This page lets staff empty that cache without waiting for the tiles to expire.

- [Page](#page)
- [What is cleared](#what-is-cleared)
- [Result](#result)
- [Source files](#source-files)

## Page

| Method | Path                    | Purpose                                        |
| ------ | ----------------------- | ---------------------------------------------- |
| GET    | `/map-tile-cache`       | The page, with a "Clear map tile cache" button |
| POST   | `/map-tile-cache/clear` | Empties the cache                              |

The page has the heading "Map tile cache" and one button, "Clear map tile cache".

The admin UI does not hold the cache itself. The button calls `DELETE /admin/tile-cache` on nrf-frontend, with the frontend's `x-api-key`. The frontend deletes the cached tiles and replies with the number it deleted.

## What is cleared

Every tile the frontend has cached in Redis, under keys starting `tile:`:

- EDP boundary and excluded-area vector tiles, cached for 30 days by default
- aerial imagery tiles up to zoom 14, cached for 30 days by default
- sea mask tiles, cached for 1 day by default because they are derived from Ordnance Survey data

Tiles already downloaded by a browser are not affected. By default, the frontend tells browsers to keep:

- an EDP tile for 5 minutes, then check for a new version before showing it again
- a sea mask tile for 1 day
- an aerial imagery tile for 30 days

Some browsers may show an expired sea mask tile (for up to 7 more days) or aerial imagery tile (for up to 30 more days) while they fetch a new copy.

## Result

The user is redirected back to the page with a banner.

| Outcome | Banner                                                                                                 |
| ------- | ------------------------------------------------------------------------------------------------------ |
| Success | "Map tile cache cleared successfully. 42 tiles removed." The number is the count the frontend returned |
| Failure | "There is a problem". "Failed to clear the map tile cache. Check the logs for details."                |

It fails when the frontend cannot be reached or does not answer with a 200.

## Source files

- [src/server/routes/map-tile-cache/](../src/server/routes/map-tile-cache/): the page
- [src/server/common/services/nrf-frontend.js](../src/server/common/services/nrf-frontend.js): the call to nrf-frontend
- [nrf-frontend `src/server/admin/index.js`](https://github.com/DEFRA/nrf-frontend/blob/main/src/server/admin/index.js): the frontend endpoint that is called
- [nrf-frontend `src/server/common/services/tile-cache.js`](https://github.com/DEFRA/nrf-frontend/blob/main/src/server/common/services/tile-cache.js): the cache itself
