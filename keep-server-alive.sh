#!/bin/bash
cd /home/z/my-project
while true; do
  echo "Starting Next.js server..."
  timeout 3600 npx next dev -p 3000 -H ::
  echo "Server exited, restarting in 2 seconds..."
  sleep 2
done
