#!/bin/bash
cd /home/z/my-project
while true; do
  if ! ss -tlnp | grep -q ":3000 "; then
    echo "[$(date)] Starting server..." >> /home/z/my-project/dev.log
    NODE_OPTIONS="--max-old-space-size=2048" bun run dev >> /home/z/my-project/dev.log 2>&1
    echo "[$(date)] Server exited, restarting in 2s..." >> /home/z/my-project/dev.log
    sleep 2
  else
    sleep 3
  fi
done
