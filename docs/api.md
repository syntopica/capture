# HTTP API

Every route expects `Authorization: Bearer <token>`. Use
`Content-Type: application/json` when sending JSON. See the
[local example](../README.md#save-the-same-article-twice) to register a token.

The routes put successful results in `data`. They return `error.code` and
`error.message` for errors they handle. They set `Cache-Control: no-store` so a
proxy should not replay an old inbox or an old authentication failure. Check the
HTTP status first. A database failure can return `500` without JSON.

## Save a URL

Send `POST /api/capture`. Only `url` is required.

```json
{
  "url": "https://example.org/article",
  "note": "first",
  "captured_at": "2026-08-04T12:00:00+02:00",
  "capture_source": "ios-shortcut"
}
```

| Field            | What to send                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `url`            | One HTTPS URL. The server trims whitespace around it.                                                            |
| `note`           | Optional text, up to 2,000 UTF-16 code units after trimming. An empty note becomes `null`.                       |
| `captured_at`    | A timestamp such as `2026-08-04T12:00:00+02:00`. The server keeps the offset. Omit it for the server's UTC time. |
| `capture_source` | A label such as `ios-shortcut`. The server keeps the first 64 UTF-16 code units and defaults to `unknown`.       |

A new URL gets `201`. A [matching URL](design.md) gets `200` and the first
`capture_id`. Use `data.already_captured` for the notification on your phone. A
repeat leaves the first URL, note, source, timestamp and handover status intact.

A shortcut once sent a variable label on one line and the URL on the next. A
direct upload to GitHub stored both bad submissions. Here a leading label fails
the HTTPS check with `400` and `INVALID_CAPTURE`. Show the message to the person
sharing the link. Fix the shortcut instead of trying to extract a URL from
arbitrary text.

A URL with inner whitespace, a line break or a control character gets `400` and
`INVALID_CAPTURE`. So does one whose [normalized form](design.md) exceeds 700
characters, or that exceeds 65,535 bytes. The server does not validate the
timestamp format and keeps its first 40 characters, the width of the
[column](../schema.sql).

## Look up a URL

Send `GET /api/have?url=` with the whole address encoded as a query parameter. A
missing or blank value gives `400` and `INVALID_QUERY`. A successful lookup
includes these fields even after another client has taken the link.

```json
{
  "data": {
    "captured": true,
    "capture_id": "01MAWXEV2P12MM2YCRHSK6MX3D",
    "captured_at": "2026-12-27T23:30:32.662Z",
    "state": "captured",
    "clip_dir": null,
    "clip_url": null
  }
}
```

For an unknown URL, `captured` is `false` and the other fields are `null`. If a
lookup fails, still let the user save the link. A retry of the same share is
safe.

## Pick up waiting links

1. Read `GET /api/captures?drained=false`. The `data` array contains
   `capture_id`, `url`, `note`, `capture_source` and `captured_at` for each
   waiting item. Reading leaves them in place.
2. Save each item in your own store. Handle repeated IDs so a crash after saving
   does not create another copy.
3. Send `PATCH /api/captures/<id>` without a body for each item you have saved.
   Read another batch until you get an empty array.

The list accepts a positive integer `limit` up to 200. The default and maximum
are 200. With `drained=true` it returns the items already taken instead. Both
lists are oldest first by instant, whatever offset each client sent, then by ID.
Timestamps that do not parse come last.

For a dashboard, `GET /api/captures/count` returns `schemaVersion` (1), `count`
and `oldestAt` inside `data`. This route compares times in UTC. A bad timestamp
still counts. If none parse, `oldestAt` is `null`.

## Report clip status

A successful PATCH marks the item taken, including when you send a status. It
sets `drained_at` only the first time. The URL stays in MySQL and remains
available to lookups. Taking the URL says nothing about whether anyone saved the
article.

Send either no body or a JSON object. Anything else, including truncated JSON,
gets `400` and `INVALID_STATE`, and the item keeps waiting.

| Optional field | Meaning                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `state`        | One of `captured` (the initial value), `ingested` or `needs-claude`. The last writer wins.                                |
| `clip_dir`     | A path starting with `clips/`, with no `..`. Set [the repository URL](operations.md#clip-links) to get a link in lookups. |

Omitting a field keeps its old value. The reply returns `capture_id`,
`drained: true` and the submitted state. A `null` state in this reply means you
sent no state. Use the lookup to read the stored one.

A missing ID in the database gives `404` and `NOT_FOUND`. An unsupported state,
an invalid directory or a field that is not a string gives `400` and
`INVALID_STATE`. All routes return `401` and `UNAUTHORIZED` for a missing,
invalid or revoked token when the service can check it.
