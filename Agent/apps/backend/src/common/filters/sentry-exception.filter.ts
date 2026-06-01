import { Catch, ArgumentsHost, HttpException } from '@nestjs/common';
import { GlobalExceptionFilter } from '../global-exception.filter';
import * as Sentry from '@sentry/nestjs';

@Catch()
export class SentryExceptionFilter extends GlobalExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    // Only capture 5xx errors — not 401/403/404/422
    if (!(exception instanceof HttpException) || exception.getStatus() >= 500) {
      Sentry.captureException(exception);
    }
    // Delegate response formatting and logging to GlobalExceptionFilter
    super.catch(exception, host);
  }
}
