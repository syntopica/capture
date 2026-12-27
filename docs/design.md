# How links match

Capture keeps two versions of a link. The original, trimmed URL goes to the
program that picks it up. A second string, `normalized_url`, is the MySQL
primary key. The save and lookup routes both use that key.

## What counts as a duplicate

[normalizeUrl](../src/utils/url/normalizeUrl.ts) drops the fragment and trailing
slashes from the base address and lowercases it, including the path.
[identityQuery](../src/utils/url/identityQuery.ts) decides which query
parameters belong in the key.

- On `youtube.com`, `www.youtube.com` and `m.youtube.com`, only `v` survives. A
  playback time does not change the key.
- On Medium, X, Twitter and `youtu.be`, the path identifies the page. The same
  rule covers paths ending in a dash and 12 lowercase hexadecimal digits, and
  paths shaped like `/p/slug`. These rules discard the query.
- Elsewhere, the key keeps named parameters except
  [known tracking parameters](../src/utils/url/isTrackingParameter.ts). It sorts
  the retained pairs as text. For example, `?id=1` and `?id=2` can identify
  different pages.

The code keeps the case and encoding of retained query values. The
[schema](../schema.sql) uses `utf8mb4_unicode_ci`, so MySQL can still match two
values that differ only by case. Short links with a case-sensitive ID in the
path can collide even before the database comparison.

The TypeScript code is a port of
[the Python function in clips](https://github.com/syntopica/clips/blob/main/tools/capture/capture_url_index_normalize.py).
The index and inbox need byte-for-byte identical keys. Check both
implementations against the [shared cases](../fixtures/url-normalization.json)
and change them together. Audit existing rows for changed keys and collisions
before deploying a change. New code alone cannot update keys already in the
database.

## Who decides clip status

An earlier design kept all progress outside the inbox to avoid maintaining a
second record. A browser extension needed to color its toolbar icon for each tab
without access to the clip store. The API now repeats the last status a client
sent. It never checks a page or decides that processing finished.

In the clips workflow, the clip store records progress first. The client sends
updates after that record reaches `origin/main`. To fix a stale copy, replay the
authoritative records with
[the clips index backfill](https://github.com/syntopica/clips/blob/main/tools/capture/push_index_to_service.py).
There is no ordering check here. A late update can overwrite a newer one.

The handover time is separate. A client saves the URL before it marks it taken.
A crash can make it see the same URL again. A client that checks its own URL
index can skip the duplicate and finish the handover. See
[the API guide](api.md#pick-up-waiting-links).

## Why the inbox saves only URLs

An earlier proposal fetched the page and its assets, extracted content and
committed complete clips through the GitHub Git Data API. The design estimated
about 20 requests for one page with assets. It would have needed a queue, a
worker, repository access and controls on outbound requests. That estimate
describes a discarded design.

Instead, a separate client can collect the article later. If the page disappears
first, the text is lost. Capture never extracts content, saves assets, runs Git
or writes to a `clips/` directory. Its API token grants access to the inbox. It
gives no access to a GitHub repository.

One possible future design would make one GET for raw HTML and process the saved
bytes later, without fetching assets. It would first need protection against
server-side request forgery. An untrusted URL could direct the fetcher to a
local service. Separate hosting accounts can isolate files and database grants
while sharing loopback access. Require authentication on those services or
isolate the fetcher on a separate network before considering that design. Any
client that fetches saved URLs needs its own checks.
