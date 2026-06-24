export type LogEntry = {
  minute: string;
  status: number;
};

const MONTH_INDEX: Record<string, string> = {
  Jan: "01",
  Feb: "02",
  Mar: "03",
  Apr: "04",
  May: "05",
  Jun: "06",
  Jul: "07",
  Aug: "08",
  Sep: "09",
  Oct: "10",
  Nov: "11",
  Dec: "12",
};

const LINE_RE = /^\S+ \S+ \S+ \[([^\]]+)\] "([^"]*)" (\d{3})(?: |$)/;

export function minuteKey(stamp: string): string | null {
  const parts = stamp.split(":");
  if (parts.length !== 4) {
    return null;
  }
  const datePart = parts[0];
  const hour = parts[1];
  const minute = parts[2];
  const dayBits = datePart.split("/");
  if (dayBits.length !== 3) {
    return null;
  }
  const month = MONTH_INDEX[dayBits[1]];
  if (month === undefined) {
    return null;
  }
  if (!/^\d{2}$/.test(hour) || !/^\d{2}$/.test(minute)) {
    return null;
  }
  return `${dayBits[2]}-${month}-${dayBits[0].padStart(2, "0")}T${hour}:${minute}`;
}

export function parseLine(raw: string): LogEntry | null {
  const match = LINE_RE.exec(raw.trim());
  if (match === null) {
    return null;
  }
  const minute = minuteKey(match[1]);
  if (minute === null) {
    return null;
  }
  const status = Number.parseInt(match[3], 10);
  if (!Number.isInteger(status)) {
    return null;
  }
  return { minute, status };
}

export function parseLines(text: string): { entries: LogEntry[]; skipped: number } {
  const entries: LogEntry[] = [];
  let skipped = 0;
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      continue;
    }
    const entry = parseLine(line);
    if (entry === null) {
      skipped += 1;
      continue;
    }
    entries.push(entry);
  }
  return { entries, skipped };
}
