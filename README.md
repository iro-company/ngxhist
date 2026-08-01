# ngxhist

`ngxhist` buckets nginx access log status codes per minute. It exists because reading a
200k line access log to answer "when did the 5xx spike start" is slow, and piping the
whole file into a spreadsheet is slower.

The tool is plain TypeScript on top of `node:fs` — no npm packages, no build step, no
config file. Node 22 runs the sources directly with type stripping.

## Behaviour

- Reads nginx `combined` log lines and keeps `$time_local` and `$status`
- Buckets each request under a `YYYY-MM-DDTHH:MM` key taken from the log timestamp
- Splits every minute into `2xx`, `3xx`, `4xx`, `5xx` and `other`
- Sorts minutes ascending and trims the table with `--top N`
- Counts malformed lines as `skipped` instead of aborting the run
- `--by status` collapses everything into one row per status class
- `--json` prints the buckets, the class totals and the skip count

## Usage

```sh
node --experimental-strip-types src/cli.ts access.log --by minute --top 3
```

```
minute  total   2xx   3xx   4xx   5xx other
2000-10-10T13:55      2      1      0      1      0      0
2000-10-10T13:56      2      0      1      0      1      0
```

Stdin works too, which is handy after a `tail`:

```sh
tail -n 5000 /var/log/nginx/access.log | node --experimental-strip-types src/cli.ts -
```

## Caveats

- Only the `combined` format is recognised; custom `log_format` lines are skipped
- Minute keys use the timestamp as written, so mixed timezones stay mixed
- Everything is held in memory; fine for one file, not for an endless stream
- Exit code is `1` when nothing matched and `2` on bad arguments

## Tests

```sh
node --experimental-strip-types --test tests/histogram.test.ts
```
