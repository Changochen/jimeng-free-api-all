import _ from 'lodash';

import Body from './Body.ts';
import Exception from '../exceptions/Exception.ts';
import APIException from '../exceptions/APIException.ts';
import EX from '../consts/exceptions.ts';
import HTTP_STATUS_CODES from '../http-status-codes.ts';

export default class FailureBody extends Body {
    
    constructor(error: APIException | Exception | Error, _data?: any) {
        let errcode, errmsg, data = _data, httpStatusCode = HTTP_STATUS_CODES.OK;;
        if(_.isString(error))
            error = new Exception(EX.SYSTEM_ERROR, error);
        else if(error instanceof APIException || error instanceof Exception)
            ({ errcode, errmsg, data, httpStatusCode } = error);
        else if(_.isError(error))
        ({ errcode, errmsg, data, httpStatusCode } = new Exception(EX.SYSTEM_ERROR, error.message));
        super({
            code: errcode || -1,
            message: errmsg || 'Internal error',
            data,
            statusCode: httpStatusCode
        });
    }

    /**
     * OpenAI 兼容的错误对象：保留原有 code/message/data，额外附加 error 字段，
     * 便于 OpenAI SDK 等客户端解析出错误原因
     */
    toObject() {
        const { type, status } = describeErrorCode(this.code);
        return {
            ...super.toObject(),
            error: {
                message: this.message,
                type,
                code: this.code,
                status,
            },
        };
    }

    static isInstance(value) {
        return value instanceof FailureBody;
    }

}

/**
 * 业务错误码 → HTTP 状态码 / OpenAI 错误类型
 */
const ERROR_CODE_MAP: Record<number, { status: number; type: string }> = {
    [-1001]: { status: 400, type: 'invalid_request_error' },
    [-1002]: { status: 404, type: 'invalid_request_error' },
    [-2000]: { status: 400, type: 'invalid_request_error' },
    [-2001]: { status: 502, type: 'upstream_error' },
    [-2002]: { status: 401, type: 'authentication_error' },
    [-2003]: { status: 400, type: 'invalid_request_error' },
    [-2004]: { status: 400, type: 'invalid_request_error' },
    [-2005]: { status: 409, type: 'invalid_request_error' },
    [-2006]: { status: 400, type: 'content_filter' },
    [-2007]: { status: 502, type: 'upstream_error' },
    [-2008]: { status: 502, type: 'upstream_error' },
    [-2009]: { status: 402, type: 'insufficient_quota' },
    [-2010]: { status: 403, type: 'upstream_risk_control' },
    [-2011]: { status: 403, type: 'permission_error' },
    [-2012]: { status: 503, type: 'upstream_error' },
};

export function describeErrorCode(code: number) {
    return ERROR_CODE_MAP[code] || { status: 500, type: 'server_error' };
}
