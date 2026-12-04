#!/bin/bash

CONFIG_FILE="/etc/server-monitoring/server.conf"

if [ ! -f "$CONFIG_FILE" ]; then
    echo "Configuration file not found: $CONFIG_FILE"
    exit 1
fi

source "$CONFIG_FILE"

mkdir -p "$LOG_DIR"

# Create a separate log file for every run
TIMESTAMP=$(date '+%Y-%m-%d_%H-%M-%S')

LOG_FILE="$LOG_DIR/health-check-$TIMESTAMP.log"

# Run the health check and save its output
/usr/bin/bash /usr/local/bin/server-monitoring/health_check.sh > "$LOG_FILE" 2>&1

CHECK_STATUS=$?

# Delete monitoring logs older than the configured retention period
find "$LOG_DIR" -maxdepth 1 -type f \
    -name 'health-check-*.log' \
    -mmin +"$((LOG_RETENTION * 60))" \
    -print -delete

# Preserve the health check's exit status
exit "$CHECK_STATUS"
