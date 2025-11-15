import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { throwError } from 'rxjs';

import {
  Exception,
  ExceptionHttpDescriptor,
  InternalException,
} from './exception';

export interface CoreExceptionFilterOptions {
  appId?: string;
}

export interface HostPayload {
  traceId?: string;
}

const EXCEPTION_ENCODED_SYMBOL = '[ex]';

export interface EncodedException {
  [EXCEPTION_ENCODED_SYMBOL]: 1;
  traceId: string;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  context?: Record<string, unknown>;
  http?: ExceptionHttpDescriptor;
}

class ExceptionCodec {
  isEncoded(encoded: unknown): encoded is EncodedException {
    return (
      typeof encoded === 'object' &&
      encoded !== null &&
      Reflect.get(encoded, EXCEPTION_ENCODED_SYMBOL) === 1
    );
  }

  encode(exception: Exception): EncodedException {
    return {
      [EXCEPTION_ENCODED_SYMBOL]: 1,
      traceId: exception.traceId,
      code: exception.code,
      message: exception.message,
      details: exception.details,
      context: exception.context,
      http: exception.http,
    };
  }

  decode(encoded: EncodedException): Exception {
    return new Exception({
      traceId: encoded.traceId,
      code: encoded.code,
      message: encoded.message,
      details: encoded.details,
      context: encoded.context,
      http: encoded.http,
    });
  }
}

@Catch()
export class CoreExceptionFilter implements ExceptionFilter {
  private readonly stackTrimKeys = [
    'node:',
    'node_modules',
    CoreExceptionFilter.name,
  ];
  private readonly logger = new Logger(CoreExceptionFilter.name);
  private readonly codec = new ExceptionCodec();

  constructor(private readonly options: CoreExceptionFilterOptions = {}) {}

  private getPayload(host: ArgumentsHost): HostPayload {
    const contextType = host.getType();

    switch (contextType) {
      case 'http': {
        const request: Request = host.switchToHttp().getRequest();
        const traceId =
          request.headers['x-trace-id'] ?? request.headers['trace-id'];
        return {
          traceId: typeof traceId === 'string' ? traceId : undefined,
        };
      }
      case 'rpc':
        return host.switchToRpc().getData();
      case 'ws':
        return host.switchToWs().getData();
    }
  }

  private propagateException(
    exception: Exception,
    host: ArgumentsHost,
  ): unknown {
    const contextType = host.getType();

    switch (contextType) {
      case 'http': {
        const response: Response = host.switchToHttp().getResponse();
        const { http = { status: 500, headers: {} } } = exception;

        for (const key in http.headers)
          response.setHeader(key, http.headers[key]);

        return response.status(http.status).json({
          traceId: exception.traceId,
          code: exception.code,
          message: exception.message,
          details: exception.details,
        });
      }
      case 'rpc':
      case 'ws':
        return throwError(() => this.codec.encode(exception));
    }
  }

  private createException(cause: unknown): Exception {
    if (Exception.isException(cause)) return cause;

    if (this.codec.isEncoded(cause)) return this.codec.decode(cause);

    return new InternalException({
      context: {
        appId: this.options.appId,
      },
      cause,
    });
  }

  private trimStack(stack: string | undefined): string | undefined {
    if (!stack) return;

    return stack
      .split('\n')
      .filter((line) => this.stackTrimKeys.every((key) => !line.includes(key)))
      .map((line) => line.trim())
      .join('\n');
  }

  private logException(exception: Exception): void {
    const data = {
      traceId: exception.traceId,
      code: exception.code,
      msg: exception.message,
      error: {
        details: exception.details,
        context: exception.context,
        stack: this.trimStack(exception.stack),
        cause:
          typeof exception.cause === 'object' && exception.cause !== null
            ? { ...exception.cause }
            : exception.cause,
      },
    };

    this.logger.error(data);
  }

  catch(error: unknown, host: ArgumentsHost): unknown {
    const exception = this.createException(error);

    const payload = this.getPayload(host);
    exception.traceId =
      payload.traceId ?? (exception.traceId || Exception.randomTraceId());

    this.logException(exception);

    return this.propagateException(exception, host);
  }
}
