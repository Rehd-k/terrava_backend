import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';
import { exceptionMessage } from '../filters/http-exception.filter.js';

const reset = '\x1b[0m';
const bold = '\x1b[1m';
const dim = '\x1b[2m';
const red = '\x1b[31m';
const green = '\x1b[32m';
const yellow = '\x1b[33m';
const magenta = '\x1b[35m';
const cyan = '\x1b[36m';
const white = '\x1b[37m';

type RequestWithUser = Request & {
  user?: { id?: string; role?: string };
};

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const response = http.getResponse<Response>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logLine(request, response.statusCode, Date.now() - startedAt);
        },
        error: (err: unknown) => {
          const status = numericStatus(err) ?? 500;
          this.logLine(
            request,
            status,
            Date.now() - startedAt,
            exceptionMessage(err),
          );
        },
      }),
    );
  }

  private logLine(
    request: RequestWithUser,
    status: number,
    durationMs: number,
    errorText?: string,
  ): void {
    const method = request.method;
    const url = request.originalUrl || request.url;
    const meta = `${dim}${clientIp(request)} · ${userLabel(request)} · ${shortUserAgent(request.get('user-agent') ?? '-')}${reset}`;
    const error =
      status >= 400 && errorText ? ` ${red}${errorText}${reset}` : '';
    const line = `${coloredMethod(method)} ${coloredStatus(status)} ${coloredDuration(durationMs)} ${white}${url}${reset} ${meta}${error}`;

    if (status >= 500) {
      this.logger.error(line);
    } else if (status >= 400) {
      this.logger.warn(line);
    } else {
      this.logger.log(line);
    }
  }
}

function numericStatus(err: unknown): number | undefined {
  if (typeof err !== 'object' || err === null || !('status' in err)) {
    return undefined;
  }
  const status = err.status;
  return typeof status === 'number' ? status : undefined;
}

function clientIp(request: Request): string {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.ip || request.socket?.remoteAddress || '-';
}

function userLabel(request: RequestWithUser): string {
  const user = request.user;
  if (!user) {
    return 'anonymous';
  }
  return `${user.role ?? 'user'}:${user.id ?? '?'}`;
}

function shortUserAgent(userAgent: string): string {
  if (userAgent.includes('Dart')) {
    return 'Flutter/Dart';
  }
  if (userAgent.includes('Postman')) {
    return 'Postman';
  }
  if (userAgent.includes('insomnia')) {
    return 'Insomnia';
  }
  if (userAgent.includes('Mozilla')) {
    return 'Browser';
  }
  if (userAgent.length > 24) {
    return `${userAgent.slice(0, 24)}…`;
  }
  return userAgent;
}

function coloredMethod(method: string): string {
  const label = method.padEnd(7);
  const color =
    method === 'GET'
      ? green
      : method === 'POST'
        ? cyan
        : method === 'PUT'
          ? yellow
          : method === 'PATCH'
            ? magenta
            : method === 'DELETE'
              ? red
              : white;
  return `${bold}${color}${label}${reset}`;
}

function coloredStatus(status: number): string {
  const color =
    status < 300 ? green : status < 400 ? cyan : status < 500 ? yellow : red;
  return `${color}${status}${reset}`;
}

function coloredDuration(durationMs: number): string {
  const color = durationMs < 300 ? green : durationMs < 1000 ? yellow : red;
  return `${color}${String(durationMs).padStart(4)}ms${reset}`;
}
