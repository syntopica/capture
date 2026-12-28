# Running capture

Start with the [local example](../README.md#install-locally). The package name
is `capture-service`. Install it from the source tree.

## Database access

Use a dedicated database and a user with no access to other databases. Use
[schema.sql](../schema.sql) for a new installation. An existing database needs
the [migrations](../migrations) it has not had yet, in date order. The
[state migration](../migrations/2026-08-04-capture-state.sql) adds `state`,
`state_at` and `clip_dir`. The
[collation migration](../migrations/2026-12-28-normalized-url-case-sensitive.sql)
makes the URL key case-sensitive. The schema already includes both.

Set `DB_NAME`, `DB_USER` and `DB_PASSWORD` in the server environment.
[The example file](../.env.example) lists the settings. For TCP the defaults are
`DB_HOST=127.0.0.1` and `DB_PORT=3306`. A nonempty `DB_SOCKET` takes priority
over both. Keep database files and backups outside the application directory so
replacing the app cannot remove the inbox.

The API reads and writes `captures`. It also reads `capture_tokens` and updates
`last_used_at` on successful authentication, even on a read request. The token
table contains device labels. The `capture_source` on a link comes from the
client, so it cannot prove which device sent it.

## Device tokens

Use the [token script](../scripts/mint-token.mjs) once per device with a short,
distinct label. It prints a random token and an INSERT for its SHA-256 digest.
The script never connects to MySQL. Keep the token in the client and run the
INSERT in the inbox database. You cannot recover the original token from the
table.

To revoke access, identify the device row and set its `revoked_at` to the
current UTC time. The next request with that token should return `401`. Other
devices keep working. If you lose the token, revoke the old row and issue a new
token.

The shortcut needs no GitHub credentials. A repository token in a shortcut can
spread to every synced copy and grant access well beyond the inbox. Protect
backups too. They contain the original URLs and notes, even though the device
tokens are hashed.

## Clip links

Set `CLIPS_REPOSITORY_URL` to the GitHub repository URL without a trailing slash
only if the clip directories stay there on `main`. The lookup route joins that
value, `/tree/main/` and `clip_dir`. It returns `null` for `clip_url` when
either part is missing.

Leave it empty for a temporary store that moves clips elsewhere. The API does
not check whether the link works. Opening it uses the reader's own GitHub
session.

## Development checks

The [package scripts](../package.json) define the checks. The `check` script
runs type checking, linting, formatting checks, tests, duplicate detection and
Knip. The `test` script runs Vitest with coverage. For a Markdown change, the
formatting check in [the commit hook](../lefthook.yml) runs Prettier on the
changed files.

The database suites skip when `DB_NAME` is empty. CI runs them against a MariaDB
container. To include them locally, load the connection settings for a
disposable database into the test process environment. Do not rely on Next.js
loading `.env.local` for Vitest. The tests insert and delete rows. Never point
them at an inbox you use.

The [duplicate test](../src/services/captures/recordCapture.integration.test.ts)
covers a detail that a mock can miss. With `CLIENT_FOUND_ROWS`, mysql2 reported
`affectedRows: 1` for both an insert and a duplicate. The API used to report
both as new. It now compares the proposed ID with the ID it reads back.

The local example skips lifecycle scripts. A normal install can also install
Lefthook's Git hooks. The demo sets `NEXT_TELEMETRY_DISABLED=1` for the
development server. See [Next.js telemetry](https://nextjs.org/telemetry) for
what the framework collects by default.

## Hosting on cPanel or Enhance

The [build:cpanel script](../scripts/build-cpanel.sh) replaces `.next/` and
`cpanel-build/`. It assembles the Next.js standalone server, static files,
traced dependencies and lockfiles. It fails if it finds a native `.node` binary
in the bundled dependencies. The [Next.js configuration](../next.config.ts)
disables image optimization and excludes its native packages.

Use the contents of `cpanel-build/` as the application and `server.js` as the
startup file under Passenger on cPanel. The bundle includes its dependencies.
Check the bundle for environment files before uploading it. Supply the server's
own settings separately.

**Preserve host files when replacing the application.** A sync with deletion
enabled can erase the server's `.env`, `.env.*`, startup scripts and other
host-managed files. The upload command printed by the build script deletes
nothing and skips `.env*`. Do not add `--delete` to it.

Check the database socket with your host. A cPanel setup may use
`/var/lib/mysql/mysql.sock` for local grants. An Enhance site can run a
persistent app in a container with MariaDB at `/run/mysqld/mysqld.sock` and
refuse TCP on `127.0.0.1`. Paths depend on the host.

After a move, check the count route with a valid token. A missing token returns
`401` before the route touches MySQL. A wrong socket can still make every
authenticated request fail with `500`.
