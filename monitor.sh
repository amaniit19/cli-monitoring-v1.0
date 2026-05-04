#!/bin/bash
while true; do
  cd /home/z/my-project
  if ! ss -tlnp | grep -q ":3000 " 2>/dev/null; then
    rm -rf .next
    NODE_OPTIONS="--max-old-space-size=2048" nohup bun run dev > dev.log 2>&1 &
    echo "[$(date)] Server started" >> dev.log
  fi
  sleep 2
done
