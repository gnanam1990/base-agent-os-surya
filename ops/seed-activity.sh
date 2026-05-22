#!/bin/bash
# ops/seed-activity.sh
# Seed initial on-chain activity for SuryaRegistry
set -e

CONTRACT=${SURYA_REGISTRY_ADDR}
RPC=${BASE_MAINNET_RPC}
PK=${DEPLOYER_PK}

if [ -z "$CONTRACT" ] || [ -z "$RPC" ] || [ -z "$PK" ]; then
  echo "Error: SURYA_REGISTRY_ADDR, BASE_MAINNET_RPC, and DEPLOYER_PK must be set"
  exit 1
fi

echo "Seeding activity for SuryaRegistry at $CONTRACT"

# Register a test strategy
echo "Registering test strategy..."
cast send $CONTRACT "registerStrategy(bytes32,uint32)" \
  "$(cast keccak 'test-strategy')" 5 \
  --rpc-url $RPC --private-key $PK

sleep 5

echo "Seed activity complete!"
