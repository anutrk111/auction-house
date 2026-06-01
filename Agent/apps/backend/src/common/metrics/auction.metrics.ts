import { Injectable } from '@nestjs/common';
import { Counter, Gauge, Histogram, register, type CounterConfiguration, type GaugeConfiguration, type HistogramConfiguration } from 'prom-client';

function getOrCreateHistogram(config: HistogramConfiguration<string>) {
  const existing = register.getSingleMetric(config.name);
  if (existing) return existing as Histogram<string>;
  return new Histogram(config);
}

function getOrCreateCounter(config: CounterConfiguration<string>) {
  const existing = register.getSingleMetric(config.name);
  if (existing) return existing as Counter<string>;
  return new Counter(config);
}

function getOrCreateGauge(config: GaugeConfiguration<string>) {
  const existing = register.getSingleMetric(config.name);
  if (existing) return existing as Gauge<string>;
  return new Gauge(config);
}

export const httpRequestDuration = getOrCreateHistogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
});

export const auctionsBidsTotal = getOrCreateCounter({
  name: 'auctions_bids_total',
  help: 'Total number of bids placed',
  labelNames: ['auction_id', 'status'],
});

export const auctionsCreatedTotal = getOrCreateCounter({
  name: 'auctions_created_total',
  help: 'Total auctions created',
  labelNames: ['status'],
});

export const paymentsTotal = getOrCreateCounter({
  name: 'payments_total',
  help: 'Total payment events',
  labelNames: ['type', 'status'],
});

export const activeWebsocketConnections = getOrCreateGauge({
  name: 'websocket_connections_active',
  help: 'Number of active WebSocket connections',
});

@Injectable()
export class MetricsService {
  observeHttpRequest(method: string, route: string, statusCode: number, durationMs: number) {
    httpRequestDuration.observe({ method, route, status_code: String(statusCode) }, durationMs / 1000);
  }

  incrementBids(auctionId: string, status: string) {
    auctionsBidsTotal.inc({ auction_id: auctionId, status });
  }

  incrementAuctionsCreated(status: string) {
    auctionsCreatedTotal.inc({ status });
  }

  incrementPayments(type: string, status: string) {
    paymentsTotal.inc({ type, status });
  }

  setWebsocketConnections(count: number) {
    activeWebsocketConnections.set(count);
  }
}
