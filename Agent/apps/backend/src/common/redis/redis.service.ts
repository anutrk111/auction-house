import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import * as crypto from 'crypto';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private isConnected = false;

  constructor() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    try {
      this.client = new Redis(url, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          if (times > 5) return null;
          return Math.min(times * 200, 3000);
        },
        lazyConnect: true,
      });
      this.client.on('connect', () => {
        this.isConnected = true;
        this.logger.log('Redis connected');
      });
      this.client.on('error', (err) => {
        this.isConnected = false;
        this.logger.warn(`Redis connection error: ${err.message}`);
      });
      this.client.on('close', () => {
        this.isConnected = false;
      });
    } catch (err) {
      this.logger.warn(`Failed to create Redis client: ${err.message}`);
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit();
    }
  }

  generateLockToken(): string {
    return crypto.randomUUID();
  }

  async acquireLock(key: string, token: string, ttlSeconds = 5): Promise<boolean> {
    if (!this.isConnected) return false;
    try {
      const result = await this.client.set(key, token, 'EX', ttlSeconds, 'NX');
      return result === 'OK';
    } catch {
      return false;
    }
  }

  async releaseLock(key: string, token: string): Promise<boolean> {
    if (!this.isConnected) return false;
    try {
      const lua = `if redis.call("get", KEYS[1]) == ARGV[1] then return redis.call("del", KEYS[1]) else return 0 end`;
      const result = await this.client.eval(lua, 1, key, token);
      return result === 1;
    } catch {
      return false;
    }
  }

  async ping(): Promise<boolean> {
    if (!this.isConnected) return false;
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  getClient(): Redis | null {
    return this.isConnected ? this.client : null;
  }
}
