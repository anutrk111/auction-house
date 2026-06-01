import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      useFactory: () => {
        const isProduction = process.env.NODE_ENV === 'production';
        return {
          pinoHttp: {
            name: 'auction-platform',
            level: process.env.LOG_LEVEL || 'info',
            transport: isProduction
              ? undefined
              : { target: 'pino-pretty' },
            autoLogging: {
              ignore: (req) => {
                const url = req.url || '';
                return url === '/v1/health' || url === '/v1/metrics' || url === '/health' || url === '/metrics';
              },
            },
          },
        };
      },
    }),
  ],
  exports: [LoggerModule],
})
export class AppLoggerModule {}
