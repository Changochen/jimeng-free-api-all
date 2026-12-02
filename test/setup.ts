import os from "os";
import path from "path";
import fs from "fs";

// 每次测试使用独立的临时数据库，不污染 ./data
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "jimeng-test-"));
process.env.DB_PATH = path.join(dir, "test.db");
