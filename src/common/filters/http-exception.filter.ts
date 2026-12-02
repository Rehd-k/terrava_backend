import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

export function exceptionMessage(exception: unknown): string {
  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return response;
    }
    if (isRecord(response) && 'message' in response) {
      const message = response.message;
      if (Array.isArray(message)) {
        return message.map(String).join(', ');
      }
      if (typeof message === 'string') {
        return message;
      }
    }
    return exception.message;
  }

  if (exception instanceof Error) {
    const code = 'code' in exception ? exception.code : undefined;
    if (typeof code === 'string') {
      return `${exception.message} [${code}]`;
    }
    return exception.message;
  }

  return String(exception);
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const http = host.switchToHttp();
    const response = http.getResponse<Response>();
    const request = http.getRequest<Request>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const body = exceptionBody(exception, status);
    const path = request.originalUrl || request.url;
    const line = `${request.method} ${status} ${path}  ${exceptionMessage(exception)}`;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      if (exception instanceof Error) {
        this.logger.error(line, exception.stack);
      } else {
        this.logger.error(line);
      }
    } else {
      this.logger.warn(line);
    }

    response.status(status).json(body);
  }
}

function exceptionBody(
  exception: unknown,
  status: number,
): Record<string, unknown> {
  let message: string | string[] = 'Internal server error';
  let error = 'Internal Server Error';
  const extra: Record<string, unknown> = {};

  if (exception instanceof HttpException) {
    const response = exception.getResponse();
    if (typeof response === 'string') {
      message = response;
    } else if (isRecord(response)) {
      if (typeof response.message === 'string') {
        message = response.message;
      } else if (Array.isArray(response.message)) {
        message = response.message.map(String);
      }
      if (typeof response.error === 'string') {
        error = response.error;
      }
      if (typeof response.code === 'string') {
        extra.code = response.code;
      }
      if (Array.isArray(response.nearby)) {
        extra.nearby = response.nearby;
      }
    }
  } else if (exception instanceof Error) {
    message = exception.message;
  }

  return {
    statusCode: status,
    error,
    message,
    timestamp: new Date().toISOString(),
    ...extra,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
