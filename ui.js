"use strict";
const E = CellWitness,
  $ = (id) => document.getElementById(id);
const sample = `participant_id,study_group,study_hours,completion_status
P001,Control,4,Complete
P002,Control,5,Complete
P003,Treatment,7,Complete
P004, Treatment ,6,Complete
P005,Treatment,8,Complete
P006,control,4,Complete
P007,Control,,Complete
P008,Treatment,unknown,Pending
P009,Control, 5 ,Complete
P010,Treatment,6,Pending
P010,Treatment,6,Pending
P011,Control,4, Complete `;
let row = 0,
  issue = 0,
  visible = [];
let headers = [],
  rows = [],
  original = [],
  history = [],
  showOriginal = false,
  filename = "sample-research-survey.csv";
const clone = (r) => r.map((x) => x.slice());
const say = (t) => {
  $("notice").textContent = t;
};
function el(tag, txt, cls) {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  if (cls) e.className = cls;
  return e;
}
function load(text, name) {
  const d = E.parseCSV(text);
  row = issue = 0;
  $("query").value = $("kind").value = "";
  headers = d.headers;
  rows = d.rows;
  original = clone(rows);
  history = [];
  showOriginal = false;
  filename = name;
  render();
  say(
    name === "sample-research-survey.csv"
      ? "Sample dataset loaded. All values are fictional."
      : "Loaded locally: " + name,
  );
}
function render() {
  const issues = E.inspect(headers, rows);
  $("datasetName").textContent = filename;
  $("rowCount").textContent = rows.length;
  $("issueCount").textContent = issues.length;
  $("reviewCount").textContent = issues.filter(
    (x) => x.tier === "review",
  ).length;
  $("repairCount").textContent = history.length;
  $("applyAll").disabled = !issues.some((x) => x.tier === "proposed");
  $("undo").disabled = !history.length;
  $("toggle").textContent = showOriginal ? "Show current" : "Show original";
  const q = $("query").value.toLowerCase(),
    kind = $("kind").value;
  const filtered = issues.filter(
    (x) =>
      (!kind || x.type === kind || x.tier === kind) &&
      [headers[x.col], x.before, x.after, x.type, String(x.row + 1)]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  function page(id, list, start, count) {
    start = Math.min(
      start,
      Math.max(0, Math.floor((list.length - 1) / count) * count),
    );
    $(id + "Page").textContent = list.length
      ? start +
        1 +
        "–" +
        Math.min(start + count, list.length) +
        " of " +
        list.length
      : "0 matches";
    $(id + "Prev").disabled = !start;
    $(id + "Next").disabled = start + count >= list.length;
    return start;
  }
  row = page("row", rows, row, 50);
  issue = page("issue", filtered, issue, 15);
  visible = filtered.slice(issue, issue + 15);
  $("applyAll").disabled =
    showOriginal || !visible.some((x) => x.tier === "proposed");
  const t = $("table");
  t.replaceChildren();
  const thead = el("thead"),
    head = el("tr");
  head.append(el("th", "#"));
  headers.forEach((h) => head.append(el("th", h)));
  thead.append(head);
  t.append(thead);
  const body = el("tbody"),
    display = showOriginal ? original : rows;
  const flags = new Set(issues.map((x) => `${x.row}:${x.col}`));
  const changes = new Set(history.map((x) => `${x.row}:${x.col}`));
  display.slice(row, row + 50).forEach((r, i) => {
    i += row;
    const tr = el("tr");
    tr.append(
      el(
        "td",
        String(i + 1),
        !showOriginal && flags.has(`${i}:-1`) ? "flag" : "",
      ),
    );
    r.forEach((v, c) => {
      const k = `${i}:${c}`;
      tr.append(
        el(
          "td",
          v,
          showOriginal
            ? ""
            : flags.has(k)
              ? "flag"
              : changes.has(k)
                ? "changed"
                : "",
        ),
      );
    });
    body.append(tr);
  });
  t.append(body);
  $("tableNote").textContent =
    `Showing ${Math.min(50, rows.length - row)} of ${rows.length} rows · ${showOriginal ? "original data" : "current data"} · amber = flagged; green = repaired.`;
  const f = $("findings");
  f.replaceChildren();
  if (!issues.length)
    f.append(
      el(
        "div",
        "No issues detected by these rules. This is not proof that the data is correct.",
        "empty",
      ),
    );
  const names = {
    whitespace: "Whitespace",
    case: "Case variant",
    missing: "Missing value",
    numeric: "Numeric anomaly",
    duplicate: "Possible duplicate",
  };
  visible.forEach((issue) => {
    const card = el("div", undefined, "finding " + issue.tier);
    card.append(
      el(
        "div",
        issue.tier === "proposed"
          ? "Repair suggestion"
          : "Human review required",
        "kind",
      ),
      el(
        "h3",
        `${names[issue.type]} · row ${issue.row + 1}${issue.col >= 0 ? " · " + headers[issue.col] : ""}`,
      ),
    );
    const value = el("div");
    value.append(el("code", JSON.stringify(issue.before)));
    if (issue.after !== null)
      value.append(
        document.createTextNode(" → "),
        el("code", JSON.stringify(issue.after)),
      );
    card.append(value, el("p", issue.reason));
    if (issue.after !== null) {
      const b = el("button", "Approve this repair", "secondary");
      b.disabled = showOriginal;
      b.onclick = () => {
        try {
          history.push(E.applyRepair(rows, issue));
          render();
          say("Repair approved. You can undo it in change history.");
        } catch (e) {
          say(e.message);
        }
      };
      card.append(b);
    }
    const jump = el("button", "Locate row", "secondary");
    jump.onclick = () => {
      row = Math.floor(issue.row / 50) * 50;
      render();
      const cell =
        $("table").tBodies[0].rows[issue.row - row].cells[issue.col + 1];
      cell.tabIndex = -1;
      cell.focus();
      cell.style.outline = "2px solid #077c68";
      cell.scrollIntoView({ block: "center", inline: "center" });
    };
    card.append(jump);
    f.append(card);
  });
  const log = $("auditLog");
  log.replaceChildren();
  if (!history.length)
    log.append(
      el("div", "No repairs applied. Original values are unchanged.", "empty"),
    );
  history
    .slice()
    .reverse()
    .forEach((e) =>
      log.append(
        el(
          "div",
          `Row ${e.row + 1} · ${headers[e.col]}: ${JSON.stringify(e.before)} → ${JSON.stringify(e.after)} | ${e.reason}`,
          "logentry",
        ),
      ),
    );
}
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("file").addEventListener("change", async (ev) => {
  const f = ev.target.files[0];
  if (!f) return;
  try {
    if (f.size > 5000000)
      throw Error("Prototype supports CSV files up to 5 MB.");
    load(
      new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer()),
      f.name,
    );
  } catch (e) {
    say("Cannot load CSV: " + e.message);
  } finally {
    ev.target.value = "";
  }
});
$("demo").onclick = () => load(sample, "sample-research-survey.csv");
$("toggle").onclick = () => {
  showOriginal = !showOriginal;
  render();
};
$("applyAll").onclick = () => {
  const issues = visible.filter((x) => x.tier === "proposed");
  for (const issue of issues) history.push(E.applyRepair(rows, issue));
  render();
  say(
    `${issues.length} whitespace suggestions approved. Review unresolved findings before exporting.`,
  );
};
$("undo").onclick = () => {
  if (history.length) {
    E.undoRepair(rows, history.pop());
    render();
    say("Last repair reversed.");
  }
};
$("download").onclick = () =>
  download(
    "cellwitness-current.csv",
    E.stringifyCSV(headers, rows),
    "text/csv;charset=utf-8",
  );
$("safeDownload").onclick = () =>
  download(
    "cellwitness-formula-guarded.csv",
    E.stringifyCSV(headers, rows, true),
    "text/csv;charset=utf-8",
  );
$("downloadAudit").onclick = () =>
  download(
    "cellwitness-audit.json",
    JSON.stringify(
      {
        dataset: filename,
        columns: headers,
        coordinateConvention: "zero-based data rows and columns",
        appliedRepairs: history,
        unresolvedIssues: E.inspect(headers, rows),
      },
      null,
      2,
    ),
    "application/json",
  );
for (const id of ["query", "kind"])
  $(id).oninput = () => {
    issue = 0;
    render();
    $("findings").scrollTop = 0;
  };
for (const [direction, k] of [
  ["Next", 1],
  ["Prev", -1],
]) {
  $("row" + direction).onclick = () => {
    row += 50 * k;
    render();
    $("table").parentElement.scrollTop = 0;
  };
  $("issue" + direction).onclick = () => {
    issue += 15 * k;
    render();
    $("findings").scrollTop = 0;
  };
}
load(sample, filename);
