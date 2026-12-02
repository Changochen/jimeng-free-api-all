import { createRequire } from "module";

/**
 * SQLite 适配层
 *
 * - Node.js 下使用 better-sqlite3（原有行为）
 * - Bun 下（含 `bun build --compile` 生成的单文件可执行程序）使用内置的 bun:sqlite，
 *   避免依赖 better-sqlite3 的原生 .node 模块，便于打包成单个可执行文件
 *
 * 两者读写的是同一种 SQLite 数据库文件，可以互相切换。
 * 项目只用到了 prepare().run/get/all、exec 和 pragma，这里只对齐这部分接口。
 */

export interface SqliteRunResult {
  changes: number;
  lastInsertRowid: number | bigint;
}

export interface SqliteStatement {
  run(...params: any[]): SqliteRunResult;
  get(...params: any[]): any;
  all(...params: any[]): any[];
}

export interface SqliteDatabase {
  prepare(sql: string): SqliteStatement;
  exec(sql: string): void;
  pragma(sql: string): any;
}

/** 当前是否运行在 Bun 中 */
export const isBun = typeof (globalThis as any).Bun !== "undefined";

function getNodeRequire() {
  // 注意：打包后的 ESM 产物里 require 会被替换成会抛错的占位函数，因此 Node 下统一用 createRequire
  return createRequire(typeof __filename !== "undefined" ? __filename : import.meta.url);
}

/**
 * 打开（必要时创建）SQLite 数据库，并开启 WAL
 *
 * @param filePath 数据库文件路径
 */
export function openDatabase(filePath: string): SqliteDatabase {
  if (isBun) {
    // Bun 在 ESM 中也提供 require；字面量写法让 bun build --compile 能正确处理内置模块
    const { Database } = require("bun:sqlite");
    // strict: true 允许参数不带 $ 前缀，并在缺少参数时报错，行为与 better-sqlite3 一致
    const db = new Database(filePath, { create: true, strict: true });
    const adapter: SqliteDatabase = {
      prepare(sql: string) {
        const statement = db.prepare(sql);
        return {
          run: (...params: any[]) => statement.run(...params),
          // bun:sqlite 查不到时返回 null，better-sqlite3 返回 undefined，这里统一为 undefined
          get: (...params: any[]) => statement.get(...params) ?? undefined,
          all: (...params: any[]) => statement.all(...params),
        };
      },
      exec(sql: string) {
        db.exec(sql);
      },
      pragma(sql: string) {
        return db.prepare(`PRAGMA ${sql}`).all();
      },
    };
    adapter.pragma("journal_mode = WAL");
    return adapter;
  }

  const BetterSqlite3 = getNodeRequire()("better-sqlite3");
  const db = new BetterSqlite3(filePath);
  db.pragma("journal_mode = WAL");
  return db as SqliteDatabase;
}
