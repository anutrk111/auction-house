import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { MetricsService } from './auction.metrics';

@Module({
  imports: [
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: { enabled: process.env.NODE_ENV !== 'test' },
      defaultLabels: { app: 'auction-backend' },
    }),
  ],
  providers: [MetricsService],
  exports: [MetricsService],
})
export class AppMetricsModule {}
