import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { EventEmitter } from "node:events";
import { join } from "node:path";

// Shared through globalThis because Next.js bundles each route separately.
const bus = (globalThis.foundryBus ??= new EventEmitter().setMaxListeners(0));

function location() {
  const dir = process.env.FOUNDRY_DATA_DIR || join(process.cwd(), "data");
  return { dir, file: join(dir, "db.json") };
}
export function read() {
  const { file } = location();
  if (!existsSync(file)) return { users: [], sessions: [], reports: [] };
  return JSON.parse(readFileSync(file, "utf8"));
}
// Everything here is synchronous, so two requests can never interleave.
// If change() throws, nothing is saved.
export function update(change) {
  const { dir, file } = location();
  const db = read();
  const result = change(db);
  mkdirSync(dir, { recursive: true });
  // Write to a second file and swap it in, so a crash cannot leave half a file.
  writeFileSync(file + ".tmp", JSON.stringify(db, null, 2));
  renameSync(file + ".tmp", file);
  bus.emit("change");
  return result;
}
export function subscribe(listener) {
  bus.on("change", listener);
  return () => bus.off("change", listener);
}
