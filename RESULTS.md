# Controlled benchmark

Source: [R. Fisher, Iris (1936), UCI](https://doi.org/10.24432/C56C76), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original iris.data included. Run node benchmark.js in this directory.

Use all 150 rows as reference, including any source imperfections. Append unique row IDs and a protected synthetic code where case and padding matter. Seed 20 padded measurements, 3 uppercased species, 10 blanks and 5 unknown readings at fixed positions. Compare a single pass accepting all suggestions with a scripted reviewer who knows to preserve codes. Neither policy fills ambiguous measurements. No human participants.

Both share one detector. Cell precision 38/45 (84.4%), recall 38/38 (100.0%). Median inspection 0.299 ms over 101 runs, v24.19.0 win32 x64, excluding parsing, display and decisions.

|Policy|Correct fixes|Wrong fixes|Unresolved seeded cells|Findings for manual review|Exact undo|
|---|---:|---:|---:|---:|---|
|Accept all|23|7|15|15|Yes|
|Schema review|23|0|15|45|Yes|

![Correct and incorrect changes](chart.svg)

Review burden counts decisions, including unresolved flags. Undo checks all parsed values against the seeded input. Scripted review has privileged schema knowledge. The baseline models one aggressive policy. These constructed errors favor these rules and cannot establish accuracy on other files or actual time saved.