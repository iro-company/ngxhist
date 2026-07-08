import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { parseLines } from "./logline.ts";
import { bucketByMinute, classTotals, formatTable, formatTotals } from "./histogram.ts";

export type Options = {
  file: string;
  by: "minute" | "status";
  top: number;
  json: boolean;
};

export const USAGE = [
  "usage: ngxhist [logfile] [--by minute|status] [--top N] [--json]",
  "",
  "  logfile      access log path, or - to read stdin (default: -)",
  "  --by         bucket by minute (default) or by status class",
  "  --top N      print only the first N minute rows, 0 means all",
  "  --json       emit JSON instead of a table",
].join("\n");

export function parseArgs(argv: string[]): Options {
  const options: Options = { file: "-", by: "minute", top: 0, json: false };
  const positional: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") {
      options.json = true;
    } else if (arg === "--by") {
      index += 1;
      const value = argv[index];
      if (value !== "minute" && value !== "status") {
        throw new Error("--by expects minute or status");
      }
      options.by = value;
    } else if (arg === "--top") {
      index += 1;
      const value = Number.parseInt(argv[index] ?? "", 10);
      if (!Number.isInteger(value) || value < 0) {
        throw new Error("--top expects a non-negative integer");
      }
      options.top = value;
    } else if (arg.startsWith("-") && arg !== "-") {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length > 1) {
    throw new Error("expected at most one log file");
  }
  if (positional.length === 1) {
    options.file = positional[0];
  }
  return options;
}

function readInput(file: string): string {
  if (file === "-") {
    return readFileSync(0, "utf8");
  }
  return readFileSync(file, "utf8");
}

export function main(argv: string[]): number {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    console.error(USAGE);
    return 2;
  }
  let text: string;
  try {
    text = readInput(options.file);
  } catch (error) {
    console.error(`cannot read ${options.file}: ${(error as Error).message}`);
    return 1;
  }
  const { entries, skipped } = parseLines(text);
  if (entries.length === 0) {
    console.error("no access log lines matched");
    return 1;
  }
  const buckets = bucketByMinute(entries);
  if (options.json) {
    console.log(JSON.stringify({ buckets, totals: classTotals(buckets), skipped }, null, 2));
    return 0;
  }
  if (options.by === "status") {
    console.log(formatTotals(classTotals(buckets)));
  } else {
    console.log(formatTable(buckets, options.top));
  }
  console.error(`entries=${entries.length} minutes=${buckets.length} skipped=${skipped}`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
