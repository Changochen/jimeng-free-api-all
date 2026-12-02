/**
 * 用 Bun 把服务编译成单文件可执行程序
 *
 *   bun run scripts/build-bin.ts            # 只编译当前平台
 *   bun run scripts/build-bin.ts --all      # 编译全部平台（交叉编译，需能下载对应平台的 Bun 运行时）
 *   bun run scripts/build-bin.ts --target bun-linux-x64 --target bun-windows-x64
 *
 * 产物输出到 release/ 目录。
 */
import { $ } from "bun";
import { parseArgs } from "util";
import pkg from "../package.json";

const ALL_TARGETS = [
  "bun-linux-x64",
  "bun-linux-arm64",
  "bun-darwin-x64",
  "bun-darwin-arm64",
  "bun-windows-x64",
];

const { values } = parseArgs({
  args: Bun.argv.slice(2),
  options: {
    all: { type: "boolean", default: false },
    target: { type: "string", multiple: true },
    outdir: { type: "string", default: "release" },
  },
});

const targets: (string | undefined)[] = values.all
  ? ALL_TARGETS
  : values.target?.length
    ? values.target
    : [undefined]; // 当前平台

for (const target of targets) {
  const suffix = target ? `-${target.replace(/^bun-/, "")}` : "";
  const ext = target?.includes("windows") || (!target && process.platform === "win32") ? ".exe" : "";
  const outfile = `${values.outdir}/jimeng-free-api-v${pkg.version}${suffix}${ext}`;
  console.log(`→ 编译 ${target || "当前平台"} → ${outfile}`);
  await $`bun build src/bin.ts --compile --minify --sourcemap ${target ? ["--target", target] : []} --external playwright-core --external better-sqlite3 --outfile ${outfile}`;
}
