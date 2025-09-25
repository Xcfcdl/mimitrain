/**
 * 标准化 API 响应格式
 */

/**
 * 成功响应格式
 */
export interface ApiResponse<T = any> {
  success: true;
  data: T;
  timestamp: string;
  requestId?: string;
}

/**
 * 错误响应格式
 */
export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    stack?: string; // 仅在开发环境返回
  };
  timestamp: string;
  requestId?: string;
}

/**
 * 分页响应格式
 */
export interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  timestamp: string;
  requestId?: string;
}

/**
 * 文件上传响应格式
 */
export interface UploadResponse {
  success: true;
  data: {
    id: string;
    filename: string;
    size: number;
    mimetype: string;
    url: string;
    uploadedAt: string;
  };
  timestamp: string;
  requestId?: string;
}

/**
 * 批量操作响应格式
 */
export interface BatchOperationResponse {
  success: true;
  data: {
    processed: number;
    succeeded: number;
    failed: number;
    results: Array<{
      id: string;
      success: boolean;
      error?: string;
    }>;
  };
  timestamp: string;
  requestId?: string;
}

/**
 * 标准错误代码
 */
export enum ApiErrorCode {
  // 通用错误 (1000-1999)
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  RATE_LIMITED = 'RATE_LIMITED',

  // 认证错误 (2000-2999)
  INVALID_TOKEN = 'INVALID_TOKEN',
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',

  // 数据库错误 (3000-3999)
  DATABASE_ERROR = 'DATABASE_ERROR',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  FOREIGN_KEY_CONSTRAINT = 'FOREIGN_KEY_CONSTRAINT',

  // 文件处理错误 (4000-4999)
  FILE_UPLOAD_ERROR = 'FILE_UPLOAD_ERROR',
  FILE_NOT_FOUND = 'FILE_NOT_FOUND',
  INVALID_FILE_TYPE = 'INVALID_FILE_TYPE',
  FILE_SIZE_EXCEEDED = 'FILE_SIZE_EXCEEDED',

  // 业务逻辑错误 (5000-5999)
  SERIES_NOT_FOUND = 'SERIES_NOT_FOUND',
  MATERIAL_NOT_FOUND = 'MATERIAL_NOT_FOUND',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  INVALID_ACTIVATION_CODE = 'INVALID_ACTIVATION_CODE',
  TRAINING_SESSION_CONFLICT = 'TRAINING_SESSION_CONFLICT'
}

/**
 * 响应构建工具
 */
export class ResponseBuilder {
  private static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private static getTimestamp(): string {
    return new Date().toISOString();
  }

  /**
   * 构建成功响应
   */
  static success<T>(data: T, options: {
    requestId?: string;
    timestamp?: string;
  } = {}): NextResponse {
    const response: ApiResponse<T> = {
      success: true,
      data,
      timestamp: options.timestamp || this.getTimestamp(),
      requestId: options.requestId || this.generateRequestId()
    };

    return NextResponse.json(response);
  }

  /**
   * 构建错误响应
   */
  static error(
    code: ApiErrorCode,
    message: string,
    options: {
      details?: any;
      status?: number;
      requestId?: string;
      includeStack?: boolean;
    } = {}
  ): NextResponse {
    const response: ApiError = {
      success: false,
      error: {
        code,
        message,
        details: options.details,
        stack: options.includeStack && process.env.NODE_ENV === 'development'
          ? new Error().stack
          : undefined
      },
      timestamp: this.getTimestamp(),
      requestId: options.requestId || this.generateRequestId()
    };

    return NextResponse.json(response, { status: options.status || 500 });
  }

  /**
   * 构建分页响应
   */
  static paginated<T>(
    data: T[],
    pagination: PaginatedResponse<T>['pagination'],
    options: {
      requestId?: string;
      timestamp?: string;
    } = {}
  ): NextResponse {
    const response: PaginatedResponse<T> = {
      success: true,
      data,
      pagination,
      timestamp: options.timestamp || this.getTimestamp(),
      requestId: options.requestId || this.generateRequestId()
    };

    return NextResponse.json(response);
  }

  /**
   * 构建验证错误响应
   */
  static validationError(
    details: any,
    message: string = '请求验证失败'
  ): NextResponse {
    return this.error(
      ApiErrorCode.VALIDATION_ERROR,
      message,
      { details, status: 400 }
    );
  }

  /**
   * 构建未授权响应
   */
  static unauthorized(message: string = '未授权访问'): NextResponse {
    return this.error(ApiErrorCode.UNAUTHORIZED, message, { status: 401 });
  }

  /**
   * 构建禁止访问响应
   */
  static forbidden(message: string = '禁止访问'): NextResponse {
    return this.error(ApiErrorCode.FORBIDDEN, message, { status: 403 });
  }

  /**
   * 构建资源未找到响应
   */
  static notFound(message: string = '资源未找到'): NextResponse {
    return this.error(ApiErrorCode.NOT_FOUND, message, { status: 404 });
  }

  /**
   * 构建文件上传响应
   */
  static uploadSuccess(data: UploadResponse['data']): NextResponse {
    return this.success(data, {
      timestamp: this.getTimestamp(),
      requestId: this.generateRequestId()
    });
  }

  /**
   * 构建批量操作响应
   */
  static batchOperation(data: BatchOperationResponse['data']): NextResponse {
    return this.success(data, {
      timestamp: this.getTimestamp(),
      requestId: this.generateRequestId()
    });
  }
}

/**
 * 重新导出 NextResponse 类型以保持兼容性
 */
export type { NextResponse };