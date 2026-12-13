(function (root) {
  "use strict";
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, "");
    const rows = [];
    let row = [],
      field = "",
      quoted = false,
      after = false;
    const endField = () => {
      row.push(field);
      field = "";
      after = false;
    };
    const endRow = () => {
      endField();
      rows.push(row);
      row = [];
    };
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            quoted = false;
            after = true;
          }
        } else field += ch;
        continue;
      }
      if (after && ch !== "," && ch !== "\n" && ch !== "\r")
        throw Error("Unexpected character after quoted field.");
      if (ch === '"') {
        if (field !== "" || after) throw Error("Unexpected quote in field.");
        quoted = true;
      } else if (ch === ",") endField();
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        endRow();
      } else field += ch;
    }
    if (quoted) throw Error("Unclosed quoted field.");
    if (field !== "" || row.length || after) endRow();
    if (rows.length < 2)
      throw Error("Provide a header and at least one data row.");
    const headers = rows.shift();
    if (
      headers.some((h) => !h.trim()) ||
      new Set(headers).size !== headers.length
    )
      throw Error("Column names must be nonempty and unique.");
    if (rows.some((r) => r.length !== headers.length))
      throw Error(
        "Inconsistent column counts. Check missing delimiters or malformed rows.",
      );
    if (rows.length > 10000 || headers.length > 100)
      throw Error("Prototype limit: 10,000 rows and 100 columns.");
    return { headers, rows };
  }
  function stringifyCSV(headers, rows, protect = false) {
    const encode = (x) => {
      let s = String(x);
      if (
        protect &&
        (/^[\t\r\n]/.test(s) ||
          (/^[\s]*[=+@-]/.test(s) &&
            !/^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?\s*$/.test(s)))
      )
        s = "'" + s;
      return !s || /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [headers, ...rows].map((r) => r.map(encode).join(",")).join("\r\n");
  }
  const isNumeric = (s) =>
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s) &&
    Number.isFinite(Number(s));
  function inspect(headers, rows) {
    const issues = [];
    const add = (type, r, c, before, after, reason, tier) =>
      issues.push({
        id: `${type}:${r}:${c}`,
        type,
        row: r,
        col: c,
        before,
        after,
        reason,
        tier,
      });
    const seen = new Map();
    const profiles = headers.map((_, c) => {
      const freq = new Map();
      let n = 0,
        num = 0;
      for (const r of rows) {
        const v = r[c].trim();
        if (v === "") continue;
        n++;
        if (isNumeric(v)) num++;
        freq.set(v, (freq.get(v) || 0) + 1);
      }
      return { freq, n, num };
    });
    rows.forEach((row, r) => {
      const key = JSON.stringify(row);
      if (seen.has(key))
        add(
          "duplicate",
          r,
          -1,
          "Exact row match",
          null,
          `Matches data row ${seen.get(key) + 1}; duplicates may be intentional.`,
          "review",
        );
      else seen.set(key, r);
      row.forEach((raw, c) => {
        const v = raw.trim(),
          p = profiles[c];
        if (v === "") {
          add(
            "missing",
            r,
            c,
            raw,
            null,
            "Empty value; only the data owner can establish the correct value.",
            "review",
          );
          return;
        }
        if (v !== raw) {
          add(
            "whitespace",
            r,
            c,
            raw,
            v,
            "Leading or trailing whitespace; verify that spacing is not meaningful.",
            "proposed",
          );
          return;
        }
        if (p.n >= 5 && p.num / p.n >= 0.8 && !isNumeric(v)) {
          add(
            "numeric",
            r,
            c,
            raw,
            null,
            "At least 80% of nonempty values in this column are numeric; this may be an exception or typo.",
            "review",
          );
          return;
        }
        if (p.freq.size <= 30 && p.freq.get(v) === 1 && /[a-z]/i.test(v)) {
          const matches = [...p.freq].filter(
            ([k, n]) =>
              k !== v && k.toLowerCase() === v.toLowerCase() && n >= 2,
          );
          if (matches.length === 1)
            add(
              "case",
              r,
              c,
              raw,
              matches[0][0],
              `Case-insensitive match to a label observed ${matches[0][1]} times; capitalization can be meaningful.`,
              "review",
            );
        }
      });
    });
    return issues;
  }
  function applyRepair(rows, issue) {
    if (issue.after === null || issue.col < 0)
      throw Error("No suggested repair for this issue.");
    if (!rows[issue.row] || rows[issue.row][issue.col] !== issue.before)
      throw Error("Stale repair; inspect the current data again.");
    rows[issue.row][issue.col] = issue.after;
    return { ...issue };
  }
  function undoRepair(rows, entry) {
    if (rows[entry.row][entry.col] !== entry.after)
      throw Error("Cannot undo stale repair.");
    rows[entry.row][entry.col] = entry.before;
  }
  const api = { parseCSV, stringifyCSV, inspect, applyRepair, undoRepair };
  if (typeof module !== "undefined") module.exports = api;
  else root.CellWitness = api;
})(globalThis);
