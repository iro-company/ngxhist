import test from "node:test";
import assert from "node:assert/strict";

import { minuteKey, parseLine, parseLines } from "../src/logline.ts";
import { bucketByMinute, classTotals, classify, formatTable } from "../src/histogram.ts";
import { parseArgs } from "../src/cli.ts";

const SAMPLE = [
  '10.0.0.1 - - [10/Oct/2000:13:55:36 -0700] "GET / HTTP/1.0" 200 612',
  '10.0.0.2 - - [10/Oct/2000:13:55:59 -0700] "GET /missing HTTP/1.0" 404 153',
  '10.0.0.3 - - [10/Oct/2000:13:56:02 -0700] "POST /login HTTP/1.0" 302 0',
  '10.0.0.4 - - [10/Oct/2000:13:56:44 -0700] "GET /boom HTTP/1.0" 503 91',
].join("\n");

test("minuteKey keeps the log-local minute", () => {
  assert.equal(minuteKey("10/Oct/2000:13:55:36 -0700"), "2000-10-10T13:55");
  assert.equal(minuteKey("nonsense"), null);
  assert.equal(minuteKey("10/Foo/2000:13:55:36 -0700"), null);
});

test("parseLine rejects lines that are not combined format", () => {
  assert.equal(parseLine("garbage"), null);
  assert.equal(parseLine(""), null);
});

test("parseLines counts skipped rows", () => {
  const result = parseLines(`${SAMPLE}\nnot a log line`);
  assert.equal(result.entries.length, 4);
  assert.equal(result.skipped, 1);
});

test("parseLines ignores blank lines without counting them", () => {
  const result = parseLines(`\n${SAMPLE}\n\n`);
  assert.equal(result.entries.length, 4);
  assert.equal(result.skipped, 0);
  assert.equal(parseLines("").entries.length, 0);
});

test("classify maps status ranges", () => {
  assert.equal(classify(204), "2xx");
  assert.equal(classify(301), "3xx");
  assert.equal(classify(404), "4xx");
  assert.equal(classify(500), "5xx");
  assert.equal(classify(101), "other");
});

test("bucketByMinute groups and sorts minutes", () => {
  const { entries } = parseLines(SAMPLE);
  const buckets = bucketByMinute(entries);
  assert.equal(buckets.length, 2);
  assert.equal(buckets[0].minute, "2000-10-10T13:55");
  assert.equal(buckets[0].total, 2);
  assert.equal(buckets[0].classes["4xx"], 1);
  assert.equal(buckets[1].classes["5xx"], 1);
});

test("classTotals sums every minute", () => {
  const { entries } = parseLines(SAMPLE);
  const totals = classTotals(bucketByMinute(entries));
  assert.equal(totals["2xx"], 1);
  assert.equal(totals["3xx"], 1);
  assert.equal(totals["5xx"], 1);
});

test("formatTable trims rows with top", () => {
  const { entries } = parseLines(SAMPLE);
  const table = formatTable(bucketByMinute(entries), 1);
  assert.equal(table.split("\n").length, 2);
});

test("parseArgs defaults to stdin and minute buckets", () => {
  const options = parseArgs([]);
  assert.equal(options.file, "-");
  assert.equal(options.by, "minute");
  assert.equal(options.json, false);
});

test("parseArgs reads --by, --top and --json", () => {
  const options = parseArgs(["access.log", "--by", "status", "--top", "5", "--json"]);
  assert.equal(options.file, "access.log");
  assert.equal(options.by, "status");
  assert.equal(options.top, 5);
  assert.equal(options.json, true);
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
