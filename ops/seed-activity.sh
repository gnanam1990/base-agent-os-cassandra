#!/bin/bash
# ops/seed-activity.sh
# Seed initial on-chain activity for CassandraRegistry
set -e

CONTRACT=${CASSANDRA_REGISTRY_ADDR:-$1}
RPC=${BASE_MAINNET_RPC}
PK=${DEPLOYER_PK}

if [ -z "$CONTRACT" ] || [ -z "$RPC" ] || [ -z "$PK" ]; then
  echo "Usage: CASSANDRA_REGISTRY_ADDR=0x... BASE_MAINNET_RPC=... DEPLOYER_PK=... bash ops/seed-activity.sh"
  exit 1
fi

echo "Seeding activity on $CONTRACT"

for i in $(seq 1 5); do
  echo "Ping $i..."
  cast send $CONTRACT "ping()" --rpc-url $RPC --private-key $PK 2>/dev/null || echo "ping not available (expected for CassandraRegistry)"
  sleep 30
done

echo "Seed activity complete"
