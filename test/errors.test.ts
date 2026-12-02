import { describe, expect, test } from "bun:test";

import { checkResult } from "../src/api/controllers/core.ts";
import FailureBody, { describeErrorCode } from "../src/lib/response/FailureBody.ts";
import APIException from "../src/lib/exceptions/APIException.ts";
import EX from "../src/api/consts/exceptions.ts";

const upstream = (data: any, status = 200) => ({ status, data }) as any;
const errcodeOf = (fn: () => any) => {
  try {
    fn();
  } catch (error: any) {
    return error.errcode;
  }
  throw new Error("预期抛出异常");
};

describe("上游错误码翻译", () => {
  test("ret=0 返回 data", () => {
    expect(checkResult(upstream({ ret: "0", data: { ok: 1 } }))).toEqual({ ok: 1 });
  });

  test.each([
    ["1015", EX.API_TOKEN_EXPIRES[0]],
    ["5006", EX.API_MEMBERSHIP_REQUIRED[0]],
    ["1014", EX.API_UPSTREAM_BUSY[0]],
    ["1006", EX.API_IMAGE_GENERATION_INSUFFICIENT_POINTS[0]],
    ["5000", EX.API_IMAGE_GENERATION_INSUFFICIENT_POINTS[0]],
    ["4013", EX.API_RISK_CONTROL_REJECTED[0]],
    ["9999", EX.API_REQUEST_FAILED[0]],
  ])("ret=%s → %d", (ret, errcode) => {
    expect(errcodeOf(() => checkResult(upstream({ ret, errmsg: "x" })))).toBe(errcode);
  });

  test("非 JSON 响应（如代理错误页）给出可读错误而不是透传", () => {
    expect(errcodeOf(() => checkResult(upstream("<html>bad gateway</html>", 502)))).toBe(
      EX.API_REQUEST_FAILED[0]
    );
    expect(errcodeOf(() => checkResult(upstream("")))).toBe(EX.API_REQUEST_FAILED[0]);
  });
});

describe("OpenAI 兼容错误格式", () => {
  test("错误码映射到 HTTP 状态", () => {
    expect(describeErrorCode(EX.API_TOKEN_EXPIRES[0] as number).status).toBe(401);
    expect(describeErrorCode(EX.API_MEMBERSHIP_REQUIRED[0] as number).status).toBe(403);
    expect(describeErrorCode(EX.API_IMAGE_GENERATION_INSUFFICIENT_POINTS[0] as number).status).toBe(402);
    expect(describeErrorCode(EX.API_REQUEST_PARAMS_INVALID[0] as number).status).toBe(400);
    expect(describeErrorCode(-12345).status).toBe(500);
  });

  test("错误体保留 code/message 并附带 error 对象", () => {
    const body = new FailureBody(new APIException(EX.API_MEMBERSHIP_REQUIRED)).toObject();
    expect(body.code).toBe(-2011);
    expect(body.message).toBe("该模型需要即梦会员");
    expect(body.error).toEqual({
      message: "该模型需要即梦会员",
      type: "permission_error",
      code: -2011,
      status: 403,
    });
  });
});
