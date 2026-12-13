const E = require("./engine"),
  assert = require("node:assert/strict"),
  test = require("node:test");
test("CSV round trips", () => {
  for (const rows of [[[""]], [["a,b"], ['"'], ["line\r\nbreak"], ["বাংলা"]]])
    assert.deepEqual(E.parseCSV(E.stringifyCSV(["x"], rows)).rows, rows);
});
test("malformed input", () => {
  for (const s of ["x", 'x\n"bad', "x\na,b", "x,x\n1,2", 'x\n"a"z', 'x\na"'])
    assert.throws(() => E.parseCSV(s));
});
test("formula guard", () =>
  assert.equal(
    E.stringifyCSV(["x"], [[" =2"], ["-1"]], true),
    "x\r\n' =2\r\n-1",
  ));
test("stale edits and undo", () => {
  const r = [[" a "]],
    x = E.inspect(["x"], r)[0];
  E.applyRepair(r, x);
  assert.throws(() => E.applyRepair(r, x));
  E.undoRepair(r, x);
  assert.deepEqual(r, [[" a "]]);
  assert.throws(() => E.undoRepair(r, x));
});
test("ambiguity", () => {
  let r = [[""], [""]];
  for (const x of E.inspect(["x"], r)) assert.throws(() => E.applyRepair(r, x));
});
test("limit", () =>
  assert.throws(() => E.parseCSV("x\n" + "a\n".repeat(10001))));
