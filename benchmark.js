const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  E = require("./engine");
const headers = [
  "length",
  "width",
  "petal_length",
  "petal_width",
  "class",
  "code",
  "id",
];
const clean = fs
  .readFileSync("iris.data", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((line, i) => [
    ...line.split(","),
    i === 1 ? "a" : i < 7 ? " A " : "A",
    String(i),
  ]);
assert.equal(clean.length, 150);
const rows = structuredClone(clean),
  truth = new Set();
function seed(i, c, v) {
  rows[i][c] = v;
  truth.add(i + "," + c);
}
for (let i = 0; i < 20; i++) seed(i * 7, 0, " " + clean[i * 7][0] + " ");
for (let i of [12, 68, 127]) seed(i, 4, clean[i][4].toUpperCase());
for (let i = 0; i < 10; i++) seed(i * 13, 1, "");
for (let i = 0; i < 5; i++) seed(i * 27, 2, "unknown");
const times = [];
let issues;
for (let i = 0; i < 101; i++) {
  const start = performance.now();
  issues = E.inspect(headers, rows);
  times.push(performance.now() - start);
}
const detected = issues.filter((x) => truth.has(x.row + "," + x.col)).length;
const lines = [
  "# Controlled benchmark",
  "",
  "Source: [R. Fisher, Iris (1936), UCI](https://doi.org/10.24432/C56C76), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original iris.data included. Run node benchmark.js in this directory.",
  "",
  "Use all 150 rows as reference, including any source imperfections. Append unique row IDs and a protected synthetic code where case and padding matter. Seed 20 padded measurements, 3 uppercased species, 10 blanks and 5 unknown readings at fixed positions. Compare a single pass accepting all suggestions with a scripted reviewer who knows to preserve codes. Neither policy fills ambiguous measurements. No human participants.",
  "",
  "Both share one detector. Cell precision " +
    detected +
    "/" +
    issues.length +
    " (" +
    ((100 * detected) / issues.length).toFixed(1) +
    "%), recall " +
    detected +
    "/" +
    truth.size +
    " (" +
    ((100 * detected) / truth.size).toFixed(1) +
    "%). Median inspection " +
    times.sort((a, b) => a - b)[50].toFixed(3) +
    " ms over 101 runs, " +
    process.version +
    " " +
    process.platform +
    " " +
    process.arch +
    ", excluding parsing, display and decisions.",
  "",
  "|Policy|Correct fixes|Wrong fixes|Unresolved seeded cells|Findings for manual review|Exact undo|",
  "|---|---:|---:|---:|---:|---|",
];
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="235"><rect width="100%" height="100%" fill="#f3f8f5"/><g font-family="sans-serif" fill="#123e36" font-size="18"><text x="24" y="36" font-weight="bold">What changed?  •  150 Iris records</text>';
for (const review of [false, true]) {
  const copy = structuredClone(rows),
    log = [];
  for (const x of issues)
    if (x.after !== null && (!review || x.col !== 5))
      log.push(E.applyRepair(copy, x));
  const good = log.filter((x) => x.after === clean[x.row][x.col]).length,
    bad = log.length - good;
  const name = review ? "Schema review" : "Accept all",
    y = review ? 125 : 65;
  svg +=
    '<text x="24" y="' +
    (y + 23) +
    '">' +
    name +
    '</text><rect x="180" y="' +
    y +
    '" width="' +
    good * 13 +
    '" height="32" fill="#087662"/><rect x="' +
    (180 + good * 13) +
    '" y="' +
    y +
    '" width="' +
    bad * 13 +
    '" height="32" fill="#be5a11"/><text x="595" y="' +
    (y + 23) +
    '">' +
    good +
    " / " +
    bad +
    "</text>";
  const burden = review ? issues.length : issues.length - log.length;
  for (const x of log.reverse()) E.undoRepair(copy, x);
  assert.deepEqual(copy, rows);
  lines.push(
    ["", name, good, bad, truth.size - good, burden, "Yes", ""].join("|"),
  );
}
fs.writeFileSync(
  "chart.svg",
  svg +
    '<text x="24" y="207">Green = correct fixes   /   Orange = incorrect fixes</text></g></svg>',
);
lines.push(
  "",
  "![Correct and incorrect changes](chart.svg)",
  "",
  "Review burden counts decisions, including unresolved flags. Undo checks all parsed values against the seeded input. Scripted review has privileged schema knowledge. The baseline models one aggressive policy. These constructed errors favor these rules and cannot establish accuracy on other files or actual time saved.",
);
console.log(lines.join("\n"));
fs.writeFileSync("RESULTS.md", lines.join("\n"));
