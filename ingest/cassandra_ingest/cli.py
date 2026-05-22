"""CLI entry for cassandra_ingest."""
import asyncio
import os
import click
import structlog
from .bus import Bus
from .ws import PolymarketWS

structlog.configure(processors=[
    structlog.processors.add_log_level,
    structlog.processors.TimeStamper(fmt='iso'),
    structlog.processors.JSONRenderer(),
])

@click.group()
def main():
    pass

@main.command()
@click.option('--markets', required=True, help='Comma-separated asset_ids')
@click.option('--redis-url', default=lambda: os.environ.get('REDIS_URL', 'redis://localhost:6379/0'))
def ws(markets, redis_url):
    asset_ids = [m.strip() for m in markets.split(',') if m.strip()]

    async def run():
        bus = Bus(redis_url)
        await bus.connect()
        consumer = PolymarketWS(asset_ids, bus)
        await consumer.run()

    asyncio.run(run())

@main.command()
@click.option('--redis-url', default=lambda: os.environ.get('REDIS_URL', 'redis://localhost:6379/0'))
def watcher(redis_url):
    from .watcher import consume
    from .store import Store
    async def run():
        bus = Bus(redis_url)
        await bus.connect()
        store = Store()
        await consume(bus, store)
    asyncio.run(run())

if __name__ == '__main__':
    main()
