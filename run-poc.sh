#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

echo "============================================================"
echo "  ERC-8004 Multi-Agent Commerce PoC"
echo "============================================================"
echo ""

# Step 1: Install dependencies
echo ">>> Step 1: Installing dependencies..."
npm install
echo ""

# Step 2: Compile contracts
echo ">>> Step 2: Compiling contracts..."
npm run build:contracts
echo ""

# Step 3: Start Hardhat node in background
echo ">>> Step 3: Starting Hardhat local node..."
HARDHAT_PID=""
cleanup() {
  if [ -n "$HARDHAT_PID" ]; then
    echo ""
    echo ">>> Stopping Hardhat node (PID: $HARDHAT_PID)..."
    kill "$HARDHAT_PID" 2>/dev/null || true
    wait "$HARDHAT_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

npm run start:node &
HARDHAT_PID=$!

# Wait for the node to be ready
echo "    Waiting for Hardhat node to start..."
for i in $(seq 1 30); do
  if curl -s -o /dev/null http://127.0.0.1:8545; then
    echo "    Hardhat node is ready!"
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "    ERROR: Hardhat node failed to start"
    exit 1
  fi
  sleep 1
done
echo ""

# Step 4: Deploy contracts
echo ">>> Step 4: Deploying ERC-8004 registries..."
npm run deploy:local
echo ""

# Step 5: Run agent workflow
echo ">>> Step 5: Running agent commerce workflow..."
npm run run:agents
echo ""

# Step 6: Copy events.json to viz public directory
echo ">>> Step 6: Copying events to visualization..."
mkdir -p packages/viz/public
cp packages/agents/events.json packages/viz/public/events.json 2>/dev/null || \
  echo "    Warning: events.json not found, viz will use sample data"
echo ""

# Step 7: Start visualization
echo ">>> Step 7: Starting visualization dashboard..."
echo "    Open http://localhost:3000 in your browser"
echo ""
echo "    Press Ctrl+C to stop all services."
echo ""
npm run start:viz
