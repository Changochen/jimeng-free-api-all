/**
 * 单文件可执行程序入口（bun build --compile 使用）
 *
 * 把 package.json、默认配置和控制台页面打进可执行文件，再启动服务。
 * 注意：必须先注入资源再动态导入 index.ts，因为配置在模块加载时就会读取。
 */
// @ts-expect-error -- Bun 的文本导入：以字符串形式内嵌 package.json（tsc 会按 JSON 模块解析而报错）
import packageJson from "../package.json" with { type: "text" };
import serviceYml from "../configs/dev/service.yml" with { type: "text" };
import systemYml from "../configs/dev/system.yml" with { type: "text" };
import indexHtml from "../public/index.html" with { type: "text" };

import { setEmbeddedAssets } from "./lib/embedded.ts";

setEmbeddedAssets({
  packageJson,
  files: {
    "configs/dev/service.yml": serviceYml,
    "configs/dev/system.yml": systemYml,
    "public/index.html": indexHtml,
  },
});

await import("./index.ts");
