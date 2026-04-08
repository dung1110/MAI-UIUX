#!/bin/bash
# === MAI MRO Platform - Deploy Script ===
# Usage: ./deploy.sh [server_ip] [ssh_key_path]
#
# Prerequisites on server:
#   - Docker + Docker Compose installed
#   - User in 'docker' group (no sudo needed)
#
# This script:
#   1. Builds Docker images locally
#   2. Copies files to server via SCP
#   3. Starts services on server

set -e

SERVER_IP=${1:-"your_server_ip"}
SSH_KEY=${2:-"~/.ssh/id_rsa"}
REMOTE_DIR="/home/$(whoami)/mai-uiux"

echo "==================================="
echo "  MAI MRO Platform - Deploy"
echo "==================================="
echo "Server: $SERVER_IP"
echo "Remote dir: $REMOTE_DIR"
echo ""

# Step 1: Check .env exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "   Copy .env.production to .env and fill in your values"
    exit 1
fi

# Step 2: Create remote directory
echo "📁 Creating remote directory..."
ssh -i "$SSH_KEY" "$SERVER_IP" "mkdir -p $REMOTE_DIR"

# Step 3: Sync files to server (exclude heavy/unnecessary files)
echo "📦 Syncing files to server..."
rsync -avz --progress \
    --exclude 'node_modules' \
    --exclude 'dist' \
    --exclude '.git' \
    --exclude '__pycache__' \
    --exclude '*.pyc' \
    --exclude 'plans' \
    --exclude '.claude' \
    -e "ssh -i $SSH_KEY" \
    ./ "$SERVER_IP:$REMOTE_DIR/"

# Step 4: Build and start on server
echo "🚀 Building and starting services..."
ssh -i "$SSH_KEY" "$SERVER_IP" "cd $REMOTE_DIR && docker compose up -d --build"

# Step 5: Check status
echo ""
echo "✅ Deploy complete!"
echo "🌐 App: http://$SERVER_IP"
echo ""
ssh -i "$SSH_KEY" "$SERVER_IP" "cd $REMOTE_DIR && docker compose ps"
