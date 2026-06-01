import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { KycModule } from './kyc/kyc.module';
import { PropertiesModule } from './properties/properties.module';
import { ReraModule } from './rera/rera.module';
import { WatchlistModule } from './watchlist/watchlist.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DisputesModule } from './disputes/disputes.module';
import { AdminModule } from './admin/admin.module';
import { TransparencyModule } from './transparency/transparency.module';
import { HealthModule } from './health/health.module';
import { RedisModule } from './common/redis/redis.module';
import { AuctionsModule } from './auctions/auctions.module';
import { BidsModule } from './bids/bids.module';
import { PaymentsModule } from './payments/payments.module';
import { CertificatesModule } from './certificates/certificates.module';
import { InvestigatorModule } from './investigator/investigator.module';
import { AiModule } from './ai/ai.module';
import { FraudModule } from './fraud/fraud.module';
import { GlobalExceptionFilter } from './common/global-exception.filter';
import { RequestLoggerMiddleware } from './common/request-logger.middleware';
import { RateLimiterMiddleware } from './common/rate-limiter.middleware';
import { AppLoggerModule } from './common/logging/logger.module';
import { AppMetricsModule } from './common/metrics/metrics.module';
import { HttpMetricsInterceptor } from './common/metrics/http-metrics.interceptor';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsersModule,
    KycModule,
    PropertiesModule,
    ReraModule,
    WatchlistModule,
    NotificationsModule,
    DisputesModule,
    AdminModule,
    TransparencyModule,
    HealthModule,
    RedisModule,
    AuctionsModule,
    BidsModule,
    PaymentsModule,
    CertificatesModule,
    InvestigatorModule,
    AiModule,
    FraudModule,
    AppLoggerModule,
    AppMetricsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: HttpMetricsInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RateLimiterMiddleware).forRoutes('*');
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
