import type { LogEntry } from "./logline.ts";

export const CLASSES = ["2xx", "3xx", "4xx", "5xx", "other"] as const;

export type StatusClass = (typeof CLASSES)[number];

export type Bucket = {
  minute: string;
  total: number;
  classes: Record<StatusClass, number>;
};

export function classify(status: number): StatusClass {
  if (status >= 200 && status <= 299) {
    return "2xx";
  }
  if (status >= 300 && status <= 399) {
    return "3xx";
  }
  if (status >= 400 && status <= 499) {
    return "4xx";
  }
  if (status >= 500 && status <= 599) {
    return "5xx";
  }
  return "other";
}

export function emptyClasses(): Record<StatusClass, number> {
  return { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0, other: 0 };
}

export function bucketByMinute(entries: LogEntry[]): Bucket[] {
  const buckets = new Map<string, Bucket>();
  for (const entry of entries) {
    let bucket = buckets.get(entry.minute);
    if (bucket === undefined) {
      bucket = { minute: entry.minute, total: 0, classes: emptyClasses() };
      buckets.set(entry.minute, bucket);
    }
    bucket.total += 1;
    bucket.classes[classify(entry.status)] += 1;
  }
  return [...buckets.values()].sort((left, right) => left.minute.localeCompare(right.minute));
}

export function classTotals(buckets: Bucket[]): Record<StatusClass, number> {
  const totals = emptyClasses();
  for (const bucket of buckets) {
    for (const name of CLASSES) {
      totals[name] += bucket.classes[name];
    }
  }
  return totals;
}

export function formatTable(buckets: Bucket[], top: number): string {
  const visible = top > 0 ? buckets.slice(0, top) : buckets;
  const head = ["minute", "total", ...CLASSES].map((cell) => cell.padStart(6, " ")).join(" ");
  const rows = visible.map((bucket) => {
    const cells = [
      bucket.minute,
      String(bucket.total),
      ...CLASSES.map((name) => String(bucket.classes[name])),
    ];
    return cells.map((cell) => cell.padStart(6, " ")).join(" ");
  });
  return [head, ...rows].join("\n");
}

export function formatTotals(totals: Record<StatusClass, number>): string {
  return CLASSES.map((name) => `${name} ${totals[name]}`).join("\n");
}
