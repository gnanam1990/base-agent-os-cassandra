"""Redis Streams bus for Cassandra ingest."""
import json
import os
from typing import Any, Optional
import redis.asyncio as aioredis
import structlog

log = structlog.get_logger()

class Bus:
    def __init__(self, url: Optional[str] = None):
        self.url = url or os.environ.get('REDIS_URL', 'redis://localhost:6379/0')
        self._client: Optional[aioredis.Redis] = None

    async def connect(self):
        self._client = aioredis.from_url(self.url, decode_responses=True)
        await self._client.ping()
        log.info('redis.connected', url=self.url)

    async def close(self):
        if self._client:
            await self._client.aclose()

    async def produce(self, stream: str, payload: dict[str, Any], maxlen: int = 100000):
        assert self._client, 'call connect() first'
        entry = {k: json.dumps(v) if not isinstance(v, str) else v for k, v in payload.items()}
        await self._client.xadd(stream, entry, maxlen=maxlen, approximate=True)
        log.info('bus.produced', stream=stream, keys=list(payload.keys()))
