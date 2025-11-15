import * as crypto from 'node:crypto';

export interface ExceptionHttpDescriptor {
  readonly status: number;
  readonly headers?: Record<string, string>;
}

export interface ExceptionOptions<D, C> {
  message: string;
  code: string;
  traceId?: string;
  details?: D;
  context?: C;
  http?: ExceptionHttpDescriptor;
  cause?: unknown;
}

export interface CreateExceptionDefaults<Dx, Cx> {
  message: string;
  code: string;
  details?: Dx;
  context?: Cx;
  http?: ExceptionHttpDescriptor;
}

export interface CreateExceptionOverrides<Dx, Cx> {
  prettify?: (exception: Exception<Dx, Cx>) => string;
}

export class Exception<
  D = Record<string, unknown>,
  C = Record<string, unknown>,
> extends Error {
  readonly code: string;

  traceId: string;
  details?: D;
  context?: C;
  http?: ExceptionHttpDescriptor;

  static randomTraceId(): string {
    return crypto.randomUUID();
  }

  static isException<E = Exception>(error: unknown): error is E {
    return error instanceof Exception;
  }

  static prettify(error: unknown): string {
    if (Exception.isException(error))
      return `${error.name} (${error.code}): ${error.message}`;
    return String(error);
  }

  // eslint-disable-next-line @typescript-eslint/explicit-function-return-type
  static createException<
    Dx = Record<string, unknown>,
    Cx = Record<string, unknown>,
  >(
    defaults: CreateExceptionDefaults<Dx, Cx>,
    name: string,
    overrides: CreateExceptionOverrides<Dx, Cx> = {},
  ) {
    return class Ex extends Exception<Dx, Cx> {
      static isException<E = Ex>(error: unknown): error is E {
        return error instanceof Ex;
      }

      static prettify(error: unknown): string {
        if (overrides.prettify && Ex.isException(error))
          return overrides.prettify(error);
        return Exception.prettify(error);
      }

      constructor(options: Partial<ExceptionOptions<Dx, Cx>> = {}) {
        super({
          ...defaults,
          ...options,
        });

        this.name = name;
      }

      clone(): Ex {
        return new Ex({
          message: this.message,
          code: this.code,
          traceId: this.traceId,
          details: this.details,
          context: this.context,
          http: this.http,
          cause: this.cause,
        });
      }
    };
  }

  constructor(options: ExceptionOptions<D, C>) {
    super(options.message, { cause: options.cause });
    this.code = options.code;
    this.details = options.details;
    this.context = options.context;
    this.http = options.http;

    this.name = 'Exception';

    this.traceId = options.traceId ?? '';
  }

  clone(): Exception<D, C> {
    return new Exception<D, C>({
      message: this.message,
      code: this.code,
      traceId: this.traceId,
      details: this.details,
      context: this.context,
      http: this.http,
      cause: this.cause,
    });
  }
}
