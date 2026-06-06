import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  public client: Redis;
  private memoryDb = new Map<string, { value: any; expiresAt?: number }>();

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    this.client = new Redis({
      host: this.config.get('redis.host', 'localhost'),
      port: this.config.get('redis.port', 6379),
      password: this.config.get('redis.password') || undefined,
      retryStrategy: (times) => {
        // Stop retrying so aggressively in dev if it fails
        if (times > 3) {
          return null; // Stop retrying
        }
        return Math.min(times * 100, 2000);
      },
      showFriendlyErrorStack: true,
    });

    this.client.on('connect', () => this.logger.log('🚀 Redis connected'));
    this.client.on('error', (err) => {
      // Only log once to avoid spamming the console
      if ((this.client as any)._alreadyLoggedError) return;
      this.logger.warn('⚠️ Redis not available. Rate limiting and some real-time features will be disabled. Falling back to in-memory store.');
      (this.client as any)._alreadyLoggedError = true;
    });
  }

  async onModuleDestroy() {
    try {
      if (this.client) {
        await this.client.quit();
      }
    } catch (err) {
      // Ignore
    }
  }

  private get useMemory(): boolean {
    return !this.client || this.client.status !== 'ready';
  }

  private getMemoryValue(key: string): any {
    const item = this.memoryDb.get(key);
    if (!item) return null;
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.memoryDb.delete(key);
      return null;
    }
    return item.value;
  }

  private setMemoryValue(key: string, value: any, ttlSeconds?: number) {
    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined;
    this.memoryDb.set(key, { value, expiresAt });
  }

  async get(key: string): Promise<string | null> {
    if (this.useMemory) {
      return this.getMemoryValue(key);
    }
    try {
      return await this.client.get(key);
    } catch (err: any) {
      this.logger.error(`Redis get error: ${err.message}. Falling back to memory.`);
      return this.getMemoryValue(key);
    }
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    this.setMemoryValue(key, value, ttlSeconds);
    if (this.useMemory) return;
    try {
      if (ttlSeconds) {
        await this.client.setex(key, ttlSeconds, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (err: any) {
      this.logger.error(`Redis set error: ${err.message}. Written to memory only.`);
    }
  }

  async del(key: string): Promise<void> {
    this.memoryDb.delete(key);
    if (this.useMemory) return;
    try {
      await this.client.del(key);
    } catch (err: any) {
      this.logger.error(`Redis del error: ${err.message}. Deleted from memory.`);
    }
  }

  async incr(key: string): Promise<number> {
    const val = this.getMemoryValue(key);
    const num = val ? parseInt(val, 10) : 0;
    const next = num + 1;
    this.setMemoryValue(key, next.toString());

    if (this.useMemory) {
      return next;
    }
    try {
      return await this.client.incr(key);
    } catch (err: any) {
      this.logger.error(`Redis incr error: ${err.message}. Incremented in memory.`);
      return next;
    }
  }

  async expire(key: string, ttl: number): Promise<void> {
    const val = this.getMemoryValue(key);
    if (val !== null) {
      this.setMemoryValue(key, val, ttl);
    }
    if (this.useMemory) return;
    try {
      await this.client.expire(key, ttl);
    } catch (err: any) {
      this.logger.error(`Redis expire error: ${err.message}. Expired in memory.`);
    }
  }

  async hset(key: string, field: string, value: string): Promise<void> {
    let hash = this.getMemoryValue(key);
    if (!hash || typeof hash !== 'object') {
      hash = {};
    }
    hash[field] = value;
    this.setMemoryValue(key, hash);

    if (this.useMemory) return;
    try {
      await this.client.hset(key, field, value);
    } catch (err: any) {
      this.logger.error(`Redis hset error: ${err.message}. Saved to memory only.`);
    }
  }

  async hget(key: string, field: string): Promise<string | null> {
    if (this.useMemory) {
      const hash = this.getMemoryValue(key);
      return hash && typeof hash === 'object' ? (hash[field] ?? null) : null;
    }
    try {
      return await this.client.hget(key, field);
    } catch (err: any) {
      this.logger.error(`Redis hget error: ${err.message}. Falling back to memory.`);
      const hash = this.getMemoryValue(key);
      return hash && typeof hash === 'object' ? (hash[field] ?? null) : null;
    }
  }

  async hdel(key: string, field: string): Promise<void> {
    const hash = this.getMemoryValue(key);
    if (hash && typeof hash === 'object') {
      delete hash[field];
      this.setMemoryValue(key, hash);
    }
    if (this.useMemory) return;
    try {
      await this.client.hdel(key, field);
    } catch (err: any) {
      this.logger.error(`Redis hdel error: ${err.message}. Deleted from memory.`);
    }
  }

  async publish(channel: string, message: string): Promise<void> {
    if (this.useMemory) {
      this.logger.log(`[Memory PubSub] Published to ${channel}: ${message}`);
      return;
    }
    try {
      await this.client.publish(channel, message);
    } catch (err: any) {
      this.logger.error(`Redis publish error: ${err.message}. Logged as fallback.`);
      this.logger.log(`[Memory PubSub] Published to ${channel}: ${message}`);
    }
  }

  async setJson(key: string, value: any, ttlSeconds?: number): Promise<void> {
    return this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const val = await this.get(key);
    return val ? JSON.parse(val) : null;
  }
}

