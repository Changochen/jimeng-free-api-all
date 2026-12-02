import { expect, test } from "bun:test";

import { openDatabase } from "../src/lib/sqlite.ts";

test("SQLite 适配层接口与 better-sqlite3 一致", () => {
  const db = openDatabase(":memory:");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT)");

  const inserted = db.prepare("INSERT INTO t (name) VALUES (?)").run("a");
  expect(inserted.changes).toBe(1);
  expect(Number(inserted.lastInsertRowid)).toBe(1);

  expect(db.prepare("SELECT name FROM t WHERE id = ?").get(1)).toEqual({ name: "a" });
  expect(db.prepare("SELECT name FROM t WHERE id = ?").get(42)).toBeUndefined();
  expect(db.prepare("SELECT * FROM t").all()).toHaveLength(1);
  expect(db.prepare("DELETE FROM t WHERE id = ?").run(42).changes).toBe(0);
  expect(Array.isArray(db.pragma("table_info(t)"))).toBe(true);
});
