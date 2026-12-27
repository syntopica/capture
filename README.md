<p align="center"><img src="https://raw.githubusercontent.com/syntopica/capture/main/docs/images/hero.png" width="100%" alt="A white robot takes scattered links from a phone and files them in neat rows in an inbox"></p>

# capture

**Save links from your phone to a self-hosted URL inbox that spots duplicates.**

[![CI](https://github.com/syntopica/capture/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/syntopica/capture/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/syntopica/capture)](https://github.com/syntopica/capture/blob/main/LICENSE)
[![Node.js in CI: 22](https://img.shields.io/badge/Node.js%20in%20CI-22-339933)](https://github.com/syntopica/capture/blob/main/.github/workflows/ci.yml)

You send yourself an article from a chat. A week later you save it from a
newsletter. At your desk, you open two different links and land on the same
page.

Send the link to capture from your phone. The reply tells you right away if it's
new. A script on your computer can collect the links you haven't processed yet.

If you only want a reading list, use your browser's bookmarks. Choose capture if
you want to connect your own shortcut or script to an inbox you run.

<p align="center"><img src="https://raw.githubusercontent.com/syntopica/capture/main/docs/images/how-it-works.png" width="100%" alt="Share a link from the phone, record it in the inbox, collect it on the computer"></p>

## Install locally

Start in the root of a fresh
[copy of capture](https://github.com/syntopica/capture). Use Node.js 22 (CI) or
26 (this demo), pnpm 12.28.0, MySQL server and client, Bash and curl 7.82 or
newer.

Create an empty MySQL database and user, both named `capture_demo`. Give the
user access to that database, including permission to create tables. The install
skips Git hooks and other setup scripts.

```bash
pnpm install --frozen-lockfile --ignore-scripts
mysql -u capture_demo -p capture_demo < schema.sql
cp .env.example .env.local
```

In `.env.local`, set `DB_NAME` and `DB_USER` to `capture_demo` and fill in
`DB_PASSWORD`. Match the host and port to your server, or set `DB_SOCKET` to its
socket path. Leave `CLIPS_REPOSITORY_URL` empty.

## Save the same article twice

Create a demo token. The script prints it once, followed by an SQL statement.
Keep the token private.

```bash
node scripts/mint-token.mjs demo
```

Open MySQL, paste **only the INSERT** from the script and press Enter. After
MySQL confirms one row, type `\q` to leave.

```bash
mysql -u capture_demo -p capture_demo
```

Start the development server on your computer. Leave this terminal open.

```bash
NEXT_TELEMETRY_DISABLED=1 pnpm dev --hostname 127.0.0.1 --port 31873
```

In a second Bash terminal, paste the token when prompted. Input stays hidden.

```bash
read -rs -p 'Capture token: ' token
```

Send the link once with a tracking tag and once without it.

```bash
printf '\n'
for url in 'https://example.org/guide?utm_source=chat' 'https://example.org/guide'; do
  printf 'Authorization: Bearer %s\n' "$token" |
    curl -sS -H @- --json "{\"url\":\"$url\"}" -w ' HTTP %{http_code}\n' \
      http://127.0.0.1:31873/api/capture
done
unset token
```

This run used an empty inbox. Your ID will differ.

```text
{"data":{"capture_id":"01MAWXEV2P12MM2YCRHSK6MX3D","already_captured":false}} HTTP 201
{"data":{"capture_id":"01MAWXEV2P12MM2YCRHSK6MX3D","already_captured":true}} HTTP 200
```

Both replies have the same ID. The tracking tag makes no difference to the
match. The inbox still holds the first URL, including its tag. Press Ctrl+C in
the server terminal when you finish.

## Send a link from your phone

Use a server your phone can reach over HTTPS. The local demo listens only on
your computer. Give your phone its own token.

1. Set up a shortcut that accepts a URL from the share menu.
2. Send a `POST` to `/api/capture` with `Authorization: Bearer <token>` and
   `Content-Type: application/json`. Put the shared URL in the JSON field `url`.
3. Show "Saved" for `201` and "Already saved" for `200`. On a validation error,
   show `error.message`.

See the [API guide](https://github.com/syntopica/capture/blob/main/docs/api.md)
for optional fields.

## What you get

- **One entry per matching URL.** Sharing it again keeps the first note, time
  and ID. It won't put a finished item back in the inbox.
- **A lookup before you save.** Check a URL and see the last clip status a
  client reported.
- **A list for your script.** Read up to 200 waiting links per request. Mark
  each one taken after you store it.
- **A backlog count.** Check how many links are waiting and the oldest known
  time in UTC without downloading the list.
- **A token per device.** Revoke one in MySQL without restarting the server or
  changing other tokens.

## Status and limits

Capture is an early Next.js API at
[version 0.1.0](https://github.com/syntopica/capture/blob/main/package.json). CI
runs on Ubuntu. The demo ran on macOS with MySQL. The repository includes
packaging for Linux cPanel hosts.

You supply the phone shortcut and the program that reads the inbox. There is no
mobile app, browser extension or web interface here. All tokens share one inbox.
Use separate instances if people need private lists.

Capture never downloads articles. If you need a copy even when the page
disappears, save the page itself when you find it.

URL matching can merge different pages. It ignores case in paths, and the
supplied MySQL schema can treat `?id=AbC` and `?id=abc` as equal. Avoid capture
if those differences matter to you.

## Privacy and safety

Your client sends the full URL, optional note and other fields to your server.
It writes them to MySQL, which may be on another machine. Anyone with a valid
token can read waiting links and notes, add links and mark them taken. The
database stores a SHA-256 digest of each token and records its last use.

The API never visits the URL or writes to GitHub. Avoid links with secrets in
them. Lookup URLs can appear in server logs. Use HTTPS beyond the local demo.
The demo turns off Next.js telemetry.

Save each link before you mark it taken. Even a
[PATCH with broken JSON](https://github.com/syntopica/capture/blob/main/docs/api.md#report-clip-status)
can remove it from the waiting list.

## Where it fits in Syntopica

Capture works alone with MySQL and any client that can send HTTP requests.
[clips](https://github.com/syntopica/clips) can collect the waiting URLs and
report clip status back. If you use [Brain](https://github.com/syntopica/brain),
clips can turn that material into wiki pages.

## Documentation

| Guide                                                                                | What it covers                                                              |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| [HTTP API](https://github.com/syntopica/capture/blob/main/docs/api.md)               | Request fields, replies, retries and clip status                            |
| [Running capture](https://github.com/syntopica/capture/blob/main/docs/operations.md) | Database access, token revocation, development checks and hosting           |
| [How links match](https://github.com/syntopica/capture/blob/main/docs/design.md)     | Duplicate rules, compatibility with clips and why the inbox saves only URLs |

## Contributing

Read
[CONTRIBUTING.md](https://github.com/syntopica/.github/blob/main/CONTRIBUTING.md).
Report bugs in [Issues](https://github.com/syntopica/capture/issues). For
security problems, follow
[SECURITY.md](https://github.com/syntopica/.github/blob/main/SECURITY.md) and
use the
[private report form](https://github.com/syntopica/capture/security/advisories/new).

## License

[MIT](https://github.com/syntopica/capture/blob/main/LICENSE)
