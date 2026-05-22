#!/bin/bash
# ops/deploy.sh - Deploy CassandraRegistry to Base mainnet
set -e

source /Users/kratos/.zshenv

cd "$(dirname "$0")/../contracts"

echo "Deploying CassandraRegistry to Base mainnet..."
forge script script/Deploy.s.sol:Deploy \
  --rpc-url $BASE_MAINNET_RPC \
  --broadcast \
  --verify \
  --etherscan-api-key $BASESCAN_API_KEY \
  -vvvv

echo "Deployment complete. Check ops/deployments.json for the address."
