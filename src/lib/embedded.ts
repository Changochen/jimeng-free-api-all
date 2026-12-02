/**
 * 单文件可执行程序内嵌的资源
 *
 * `bun build --compile` 打包时由 src/bin.ts 注入 package.json、默认配置和控制台页面，
 * 使可执行文件在任意目录下都能独立运行；以 npm start 运行时这里为空，行为与原来一致。
 * 磁盘上存在同名文件时始终优先使用磁盘文件，方便覆盖默认配置。
 */
export interface EmbeddedAssets {
  /** package.json 原文 */
  packageJson?: string;
  /** 相对项目根目录的文件路径 → 文件内容，如 "configs/dev/service.yml" */
  files?: Record<string, string>;
}

const KEY = "__JIMENG_EMBEDDED__";

export function setEmbeddedAssets(assets: EmbeddedAssets) {
  (globalThis as any)[KEY] = assets;
}

export function getEmbeddedAssets(): EmbeddedAssets {
  return (globalThis as any)[KEY] || {};
}

/** 读取内嵌文件，不存在时返回 undefined */
export function getEmbeddedFile(relativePath: string): string | undefined {
  return getEmbeddedAssets().files?.[relativePath.replace(/\\/g, "/").replace(/^\.\//, "")];
}
