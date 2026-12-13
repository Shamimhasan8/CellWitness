# CellWitness

[Open the workbench](https://adilshamim8.github.io/CellWitness/) · [Benchmark](RESULTS.md) · [Mobile view](mobile.png)

A space in a survey label can split a group. In a fixed-width identifier, the same space can carry meaning. CellWitness puts that decision in the hands of the person who knows the dataset.

## Try it in a minute

1. Open index.html beside engine.js and ui.js, or use the live link. The fictional survey has seven findings.
2. Search for study_group. Locate row 4 and approve the trim. Leave lowercase control alone unless the codebook confirms it.
3. Compare the original. Switch back and undo. Clear search and approve the three trims if appropriate.
4. Export a CSV and JSON audit. Inspect four unresolved questions. Rows in the UI start at one. Audit offsets start at zero.

![Survey review](review.png)

## How decisions work

The parser handles quoted delimiters, embedded newlines and doubled quotes. Profiles use trimmed nonempty observations. Numeric exceptions require at least five observations and 80% numeric values. A singleton spelling may match one repeated case variant in a column with at most 30 distinct labels. Exact duplicate rows and blanks stay unchanged. Trimming takes priority over other checks on the same cell. Every approval triggers a fresh scan. A changed cell can reveal another issue.

The counts describe rows, current rule findings, findings requiring judgment and active edits. An edit can be undone in reverse order. The audit is a snapshot of active edits and open issues. It excludes undone actions. Reloading or replacing the data clears the session.

UTF-8 comma-separated files only, up to 5 MB, 10,000 rows and 100 columns. Large files may stall the tab. Values are compared as strings. CSV quoting and line endings may change. Standard export can preserve dangerous spreadsheet formulas. Guarded export alters some text and offers limited protection. Audit files can contain private values. The app makes no dataset uploads. For offline use download the three app files first.

## Evidence and iteration

Run Node 24 from the project folder with `node --test test.js` and `node benchmark.js`. For the browser checks install Chrome and run `npm install --no-save playwright @ffmpeg-installer/ffmpeg` then `node browser.cjs`. This writes screenshots and a captioned MP4 in the parent folder. Supply a URL as argument to test without recording.

Developer checks only. The supplied preview stopped at row 100 and finding 200. Pagination, search and Locate row now reach row 230 in a test fixture. Batch trims are scoped to the visible results page. Original view disables approvals. Invalid UTF-8 is rejected before replacing data. Quoted empty fields preserve a final single-column blank. The audit now includes unresolved evidence.

For a follow-up study, recruit three consenting students with fictional data only. Ask each to locate a padded label, leave an uncertain value untouched, undo one change and export both files. Record elapsed seconds, unintended edits, missed exports, points of hesitation and optional comments without names. No independent results yet.

## Credits

Adil Shamim supplied the project brief and prototype. ChatGPT generated the initial implementation. OpenAI Codex extended the interface and parser, wrote and ran automated checks and the controlled benchmark, and prepared documentation and demo materials. The app uses deterministic rules. No model is invoked. Dataset attribution and modifications are in [RESULTS.md](RESULTS.md).
