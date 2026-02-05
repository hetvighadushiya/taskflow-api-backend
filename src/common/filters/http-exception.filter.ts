import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const res = ctx.getResponse();

    const isHttp = exception instanceof HttpException;

    const status = isHttp
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const errorName = isHttp
      ? (HttpStatus[status] ?? 'Error')
      : 'Internal Server Error';

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const message = isHttp
      ? (() => {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          const r = exception.getResponse() as any;
          if (typeof r === 'string') return r;
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
          if (Array.isArray(r?.message)) return r.message.join(', ');
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access
          return r?.message ?? 'Something went wrong';
        })()
      : 'Something went wrong';

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    res.status(status).json({
      error: errorName,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      message,
    });
  }
}
