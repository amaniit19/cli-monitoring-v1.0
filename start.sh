#!/bin/bash
cd /home/z/my-project
while true; do
  echo "[$(date)] Starting dev server..." >> /home/z/my-project/server.log
  bun run dev >> /home/z/my-project/server.log 2>&1
  echo "[$(date)] Server exited. Restarting in 3s..." >> /home/z/my-project/server.log
  sleep 3
done
