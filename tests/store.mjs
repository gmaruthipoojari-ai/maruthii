import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { subscribe } from "../lib/db.mjs";
import { matchesFor } from "../lib/matches.mjs";
import * as store from "../lib/store.mjs";
process.env.FOUNDRY_DATA_DIR = mkdtempSync(join(tmpdir(), "foundry-test-"));

const entry = {
  title: "Blue bag",
  place: "Quad",
  category: "Bags",
  type: "Lost",
  description: "Canvas",
  contact: "owner@example.org",
  date: "2026-04-01",
};
const login = (email, more) =>
  store.userFor(store.signIn({ email, ...more })).id;
const get = (user, id) => store.list(user).find((r) => r.id === id);
const status = (code) => (error) => error.status === code;

test("Any sign-in values work and no password is saved", () => {
  const a = login("anything", { name: "Ana", password: "hunter-two" });
  assert.equal(login("ANYTHING ", { password: "different" }), a);
  assert.notEqual(login("x"), a);
  assert.throws(() => store.signIn({ email: " " }), status(400));
  const token = store.signIn({ email: "x" });
  store.signOut(token);
  assert.equal(store.userFor(token), null);
  const saved = readFileSync(
    join(process.env.FOUNDRY_DATA_DIR, "db.json"),
    "utf8",
  );
  assert.ok(!saved.includes("hunter-two"));
});
test("Reports are validated, announced and removable only by the reporter", () => {
  const [a, b] = [login("a"), login("b")];
  assert.throws(() => store.add(a, { ...entry, type: "other" }), status(400));
  assert.throws(
    () => store.add(a, { ...entry, date: "2026-02-31" }),
    status(400),
  );
  let changes = 0;
  const stop = subscribe(() => changes++);
  const id = store.add(a, entry);
  assert.equal(changes, 1);
  assert.throws(() => store.remove(b, id), status(403));
  assert.equal(changes, 1);
  store.remove(a, id);
  stop();
  assert.equal(get(a, id), undefined);
});
test("A response is accepted, then the item is returned", () => {
  const [a, b, c] = [login("a"), login("b"), login("c")];
  const id = store.add(a, entry);
  const reply = { action: "claim", message: "I have it", contact: "b@x" };
  assert.throws(() => store.act(a, id, reply), status(403));
  store.act(b, id, reply);
  assert.throws(() => store.act(b, id, reply), status(409));
  store.act(c, id, { ...reply, contact: "c@x" });
  assert.equal(get(b, id).contact, undefined);
  assert.equal(get(b, id).claims, undefined);
  const [first, second] = get(a, id).claims;
  assert.throws(
    () => store.act(b, id, { action: "accept", claimId: first.id }),
    status(403),
  );
  store.act(a, id, { action: "accept", claimId: first.id });
  assert.equal(get(a, id).status, "Matched");
  assert.equal(get(b, id).contact, entry.contact);
  assert.equal(get(c, id).contact, undefined);
  assert.throws(
    () => store.act(a, id, { action: "accept", claimId: second.id }),
    status(409),
  );
  store.act(a, id, { action: "reopen" });
  assert.equal(get(b, id).contact, undefined);
  store.act(a, id, { action: "accept", claimId: second.id });
  store.act(a, id, { action: "return" });
  assert.equal(get(null, id).status, "Returned");
  assert.throws(() => store.act(b, id, reply), status(409));
  assert.throws(() => store.act(a, id, { action: "toString" }), status(400));
});
test("Withdrawing an accepted response reopens the item", () => {
  const [a, b] = [login("a"), login("b")];
  const id = store.add(a, { ...entry, type: "Found" });
  store.act(b, id, { action: "claim", message: "Mine", contact: "b" });
  store.act(a, id, { action: "accept", claimId: get(a, id).claims[0].id });
  store.act(b, id, { action: "withdraw" });
  assert.equal(get(a, id).status, "Open");
  assert.deepEqual(get(a, id).claims, []);
});
test("Lost and found reports are matched", () => {
  const lost = { ...entry, id: 1, status: "Open" };
  const found = { ...lost, id: 2, type: "Found", place: "Gym" };
  const ids = (x) => matchesFor(lost, [lost, x]).map((m) => m.id);
  assert.deepEqual(ids(found), [2]);
  assert.deepEqual(ids({ ...found, category: "Keys" }), []);
  assert.deepEqual(ids({ ...found, date: "2026-03-01" }), []);
  assert.deepEqual(ids({ ...found, status: "Returned" }), []);
  assert.deepEqual(
    ids({ ...found, title: "Red tote", description: "Leather" }),
    [],
  );
});
