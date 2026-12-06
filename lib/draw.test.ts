import { test } from "node:test";
import assert from "node:assert/strict";
import { drawAssignments } from "./draw";

test("niemand zieht sich selbst, alle in einer Kette", () => {
  for (let n = 3; n <= 30; n++) {
    const ids = Array.from({ length: n }, (_, i) => `p${i}@x.de`);
    for (let run = 0; run < 200; run++) {
      const a = drawAssignments(ids);
      assert.equal(Object.keys(a).length, n);
      assert.equal(new Set(Object.values(a)).size, n, "jeder wird genau einmal beschenkt");
      for (const id of ids) assert.notEqual(a[id], id);
      // Kette ablaufen: muss nach genau n Schritten wieder am Start sein
      let cur = ids[0];
      for (let i = 1; i < n; i++) {
        cur = a[cur];
        assert.notEqual(cur, ids[0]);
      }
      assert.equal(a[cur], ids[0]);
    }
  }
});

test("zu wenige / doppelte Teilnehmer werden abgelehnt", () => {
  assert.throws(() => drawAssignments(["a", "b"]));
  assert.throws(() => drawAssignments(["a", "a", "b"]));
});
