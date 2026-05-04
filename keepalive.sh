#!/bin/sh
while true; do
  cd /home/z/my-project
  npx next dev -p 3000
  echo "Server died, restarting in 2s..." >> /home/z/my-project/keepalive.log
  sleep 2
done
