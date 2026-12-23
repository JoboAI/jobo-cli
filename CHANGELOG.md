# Changelog

## Unreleased

### Added

- **`jobo search --company-is-agency false`** leaves out jobs posted by recruitment and staffing agencies;
  `true` returns only theirs. `jobo feed` already had it.

### Changed

- **`jobo mcp claude-code` and `jobo mcp codex` print the sign-in setup** of the developer MCP server: one
  command and a browser sign-in, no API key to copy. Signed in, the server also fills your Managed Feed and
  manages your saved feeds. The other coding agents and IDEs keep their API-key setup.

## 0.6.0

Reading only the hiring signals that are new, without reading or paying for any twice.

### Added

- **`jobo signals --sort ORDER`**, with or without `--company-id`: `detected_desc` (the default, newest
  detection day first, and not sent) or `created_asc` (the order Jobo stored the signals in, oldest
  first). Any other value is refused before anything is sent. Every page of one `--max` carries the same
  sort, since a cursor belongs to the order it was issued under.
- After a read in stored order, stderr says where the next run continues: `continue from:
  --created-after VALUE`, the `created_at` of the last signal read exactly as the API sent it. When more
  signals are waiting, it gives the next cursor first, since signals stored before 2026-11-24 share one
  `created_at` per batch and only a cursor continues inside one. In the default order no such value is
  offered: there it is not a safe place to resume. Stdout is unchanged, so JSON, JSONL and CSV stay clean.
- `--sort created_asc` without `--created-after` warns on stderr that the read starts at the oldest
  signal Jobo holds, and that every signal read is billed.

### Changed

- **The recipe for reading only what is new** in `--help`, the README, the docs and the bundled Agent
  Skill: `--sort created_asc --created-after VALUE`, where VALUE is the `created_at` of the last signal
  read, used as it came. Nothing is read or billed twice. The old advice (the newest `created_at` minus
  five minutes, skipping ids already held, and paying again for the overlap) is gone.
- `--created-after` with an exact instant is documented and tested to reach the API as typed: a
  `created_at` has microseconds (`2026-11-24T13:53:55.837281Z`), and a value rounded to milliseconds
  would read and bill again the signals stored in the rest of that millisecond. JSON, JSONL and CSV
  carry `created_at` as the API sent it.

The two sort values are local copies of connector-core's `SIGNAL_SORTS`; a test holds them to
`contracts/signals.json`. Needs the API's `sort` parameter (JoboAI/jobo#1543).

## 0.5.0

Hiring Signals from the command line.

### Added

- **`jobo signals`:** reads `GET /api/signals`, or one company's signals with `--company-id ID`. A
  signal is one event at one company, detected from its job postings: a hiring surge, a first job in a
  country, a leadership search. Every filter of the API is a flag named like its query parameter
  (`--types`, `--domains`, `--functions`, `--job-regions`, `--min-strength`, `--created-after`, …).
  `--types`, `--seniority` and `--company-sizes` are checked before anything is sent and completed by
  the shell completion. With `--company-id`, a filter that endpoint does not take is refused by name.
- **Each signal is billed at ten times the price of a job, and a signal read again is billed again**, so
  `--max N` reads 10 unless you say otherwise, the first stderr line says how many at most, and no page
  asks for more than is still wanted. There is no `--all`. The next cursor is printed when more remain,
  and `--cursor` reads on.
- Every record carries `type_label` and a one-sentence `summary` ("17 new jobs this week vs 3.1 a week
  normally"), the wording Jobo's dashboard uses, in a table, JSON, JSONL or CSV. An unknown type is shown
  by its name. Each page prints its usage line: credits charged, wallet, and included signals left.
- `--help`, the README, the docs and the bundled Agent Skill say how to read only what is new: pass the
  newest `created_at` received, minus five minutes, as `--created-after`, and skip ids already held.

### Safety

- **A signals request whose answer was lost is never sent again.** A timeout, a dropped connection or
  a 5xx may have been billed, so the run stops and says to check `jobo usage`; only a `429` is retried.
  Signals read before a failure are written (marked `"partial": true` in JSON) with the cursor to read on
  from. A `402`, `403 account_key_required` and the sandbox `404` each have their own message.

The signals filter list and the summary wording are local copies of connector-core 0.7.0's, which is not
on npm yet; a test holds them to `contracts/signals.json`.

## 0.4.0

Fixes for runs that ended early, or looked finished when they were not.

### Changed

- **`jobo expired` returns every id in the window by default.** It used to stop at 1,000 and exit 0, so
  a store synced from it could keep closed jobs live. `--limit N` (also `--max`) is now an opt-in cap;
  `--all` is still accepted.
- `jobo company` refuses an argument that is not a company id (a GUID), such as `stripe.com`, before
  sending anything, and names `jobo companies` to look the ids up. It used to answer that no company had
  that id.

### Fixed

- **`jobo feed --json`, `--table` or `-o FILE.json` no longer loses jobs when a later batch fails.** The
  cursor file was saved after every batch while the jobs waited to be written at the end, so a `402` or
  `503` part-way left a cursor past jobs that were billed but never written. The jobs fetched before the
  error are now written, with `"partial": true` in the JSON, and only then is the cursor file saved.
- A feed cursor the API will not continue (`409 feed_cursor_restart_required`, `400 invalid_cursor`) no
  longer fails every later run: when it came from `--cursor-file FILE`, the file is moved to `FILE.dead`
  and the next run starts a new scan. The exit code is still 8.
- A closed stderr (the log reader went away) no longer ends the run with exit 0. The run carries on
  without its progress lines and exits with its own code. A closed stdout still stops the run, as before.
- `jobo completion --help` says lookups give up after 4 seconds, as they do; it said 1.5.
- The README and `jobo feed --help` say that a resumed scan can deliver a page again, so jobs appended
  with `--append` should be loaded by job id.

## 0.3.0

`jobo login` signs you in with your Jobo account in the browser, so there is no key to create and paste.

### Added

- **`jobo login`:** opens Jobo's sign-in page (OAuth 2.0 authorization code with PKCE). After you approve,
  an API key for your account comes back to the command on `127.0.0.1` and is saved where `jobo auth`
  saves one, with mode `0600`, next to the account's email. The key is never printed. `--no-browser`
  prints the sign-in URL without opening a browser. The command waits five minutes; Ctrl-C cancels it.
- `JOBO_AUTH_URL` and `--auth-url` point `jobo login` at another sign-in host, for tests.

### Changed

- `jobo auth --show` names the account a sign-in saved.
- `jobo logout` revokes a key that `jobo login` saved: the key stops working and the Jobo CLI is
  disconnected from the account. If Jobo cannot be reached, the key is still removed from the machine and
  the command says to disconnect the CLI under **Developers → API Keys**. A key saved with `jobo auth` is
  only removed from the machine, as before.
- The no-key messages point to `jobo login` first. `jobo auth`, `--api-key` and `JOBO_API_KEY` work as
  before, and `JOBO_API_KEY` still beats a saved sign-in.

## 0.2.0

`jobo mcp` now knows both hosted Jobo MCP servers and sets each client up for the right one.

### Added

- **`jobo mcp perplexity`:** how to add the Jobo MCP server to Perplexity as a custom remote connector.

### Changed

- **`jobo mcp <client>` for coding agents and IDEs** now prints the setup for the developer MCP server
  (`https://dev-mcp.jobo.world/mcp`): free lookups and a request builder, with your API key sent as a
  header. Assistants (ChatGPT, Claude, Perplexity) and Visual Studio still get the job search server, with
  OAuth sign-in. `jobo mcp` lists which server each client is set up for.
- `jobo mcp <client> --json` reports that client's server in `serverUrl` and `serverName`, and the file
  gains a `servers` map.
- Sign-in steps for the job search server say that sign-in starts on the first tool call.

## 0.1.0

First release.

### Added

- **`jobo auth`, `jobo auth --show`, `jobo logout`:** save an API key to
  `$XDG_CONFIG_HOME/jobo/config.json` (mode `0600`), prompted for without echo or read from stdin or
  `--api-key`. The key is verified with a call that is never billed. `JOBO_API_KEY` beats the saved key;
  `--api-key` on any command beats both.
- **`jobo search [query]`:** `POST /api/jobs/search` with every filter of the shared connector contract
  (`@jobo-ai/connector-core` 0.5.0) as a flag, including the `--exclude-` half of each include/exclude
  filter. `--page`, `--page-size` (default 10) and `--max N`, which walks whole pages and never bills
  more than N jobs. A walk that fails part-way still delivers the pages it was billed for (JSONL and CSV
  page by page, JSON marked `"partial": true`), exits with the failure's own code and prints the
  `--page` to resume from. A search that matches nothing names the open-vocabulary filters to check and
  the command that lists their valid values.
- **`jobo job <id>`:** one full listing.
- **`jobo feed`:** `POST /api/jobs/feed` as a cursor-walked JSONL stream. Requires `--max N` or `--all`;
  `--cursor` and `--cursor-file` resume a scan, and the next cursor is printed and saved after every
  batch. `--all` with no filter, `--body` or cursor would sync the whole index: it is refused, with the
  job count and the most it could cost, unless `--yes` is given. `--body` takes inline JSON or `@FILE`.
- **`jobo expired`:** ids of recently expired jobs. A `--since` beyond the API's 7-day window is refused
  before anything is sent.
- **`jobo company <id>`, `jobo companies <query>`:** a company profile, and a name or domain lookup that
  returns the ids `--companies` takes and prints the flag ready to paste.
- **`jobo locations <query>`:** a free place lookup. Each match comes with the value the feed's
  `--locations` takes (`country=…,region=…,city=…`), and the name search's `--location` takes.
- **`jobo geocode <location>`:** resolve a place name ($0.001 per lookup).
- **`jobo filters`, `jobo filters <facet> [query]`, `jobo occupations [query]`:** valid filter values,
  with live job counts. A facet can be spelled as its flag is (`job-categories` for `job_categories`).
  Occupations are searched by name: every word of the query must appear in the occupation's name. The
  API's own facet search matches occupation ids only, so the names are read from the taxonomy.
- **`jobo usage`:** the key in use and its rate-limit position, from a free call.
- **`jobo mcp [client]`:** print how to connect the hosted Jobo MCP server to an AI client. Print-only.
- **`jobo skill install | path | show`:** the bundled `jobo-job-search` Agent Skill.
- **`jobo completion bash | zsh | fish`:** a tab-completion script for each shell. It completes
  commands, flags, the values of fixed lists, facet names and MCP client ids, and looks up live values
  with the saved key: sources, industries and job categories (cached for ten minutes), skills, and
  companies (completed to their domain) and places as they are typed. In a comma-separated value the
  last item is completed. The lookups use free endpoints only, time out after 4 seconds and are
  silent on any failure. The script calls back into `jobo` for its candidates, so it never goes stale.
- **Forgiving input:** an unknown flag, command, subcommand, facet or fixed value is refused with the
  nearest match ("Did you mean --work-model?"). Filter flags work in the singular or the plural on both
  `search` and `feed` (`--work-model`, `--work-models`); `--limit` and `--max` are interchangeable;
  `--query` is `--q`; fixed values are accepted in any case (`Remote`). `--companies` splits a comma
  list of ids or domains and keeps a company name with a comma whole.
- **Output:** a table in a terminal and JSON when piped; `--json`, `--jsonl`, `--csv`, `--table`,
  `--fields`, and `--output FILE` with `--overwrite` or `--append`. With JSON, `--fields` only selects
  keys and leaves every value as the API returned it; a table or CSV formats values for a cell. A run
  that fails before writing anything leaves no output file behind. Data on stdout; usage lines,
  progress, cursors and errors on stderr.
- **Exit codes** for usage errors, authentication, insufficient credits, rate limits, not found, an
  unreachable API and a feed cursor that must be restarted.
