import { createClient, RedisClientType } from 'redis';

let client: RedisClientType | null = null;

export async function getRedis(): Promise<RedisClientType> {
    if (client) return client;
    client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379/0' });
    client.on('error', (e) => console.error('redis error', e));
    await client.connect();
    return client;
}
