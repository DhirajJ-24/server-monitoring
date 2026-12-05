#!/bin/bash

# Load configuration
CONFIG_FILE="/etc/server-monitoring/server.conf"

if [ ! -f "$CONFIG_FILE" ]; then
    echo "Configuration file not found!"
    exit 1
fi

source "$CONFIG_FILE"

STATUS=0

echo "===== SERVER HEALTH CHECK ====="
echo "Server: $(hostname)"
echo "Date: $(date)"
echo

# Check disk usage
echo "----- DISK USAGE -----"

# Loop is fed with < <(...) instead of a pipe so it runs in the main shell
# and STATUS changes survive after the loop.
while read -r usage mountpoint; do
    usage=${usage%\%}

    if [ "$usage" -ge "$DISK_CRITICAL" ]; then
        echo "CRITICAL: $mountpoint is ${usage}% full"
        STATUS=2
    elif [ "$usage" -ge "$DISK_WARNING" ]; then
        echo "WARNING: $mountpoint is ${usage}% full"
        [ "$STATUS" -lt 1 ] && STATUS=1   # never downgrade a CRITICAL
    else
        echo "OK: $mountpoint is ${usage}% full"
    fi
done < <(df -P -x tmpfs -x devtmpfs -x squashfs -x overlay -x efivarfs | awk 'NR > 1 {print $5, $6}')

echo

# Check memory usage
echo "----- MEMORY USAGE -----"

MEMORY_USAGE=$(free | awk '/^Mem:/ {printf "%d", ($3/$2)*100}')

if [ "$MEMORY_USAGE" -ge "$MEM_CRITICAL" ]; then
    echo "CRITICAL: Memory usage is ${MEMORY_USAGE}%"
    STATUS=2
elif [ "$MEMORY_USAGE" -ge "$MEM_WARNING" ]; then
    echo "WARNING: Memory usage is ${MEMORY_USAGE}%"
    [ "$STATUS" -lt 1 ] && STATUS=1   # never downgrade a CRITICAL
else
    echo "OK: Memory usage is ${MEMORY_USAGE}%"
fi

echo

# Display CPU and uptime information
echo "----- SYSTEM INFORMATION -----"
echo "CPU cores: $(nproc)"
echo "Load average: $(awk '{print $1, $2, $3}' /proc/loadavg)"
echo "Uptime: $(uptime -p 2>/dev/null || uptime)"

echo

# Check services
echo "----- SERVICE STATUS -----"

OS_ID=$(. /etc/os-release && echo "$ID")

if [ "$OS_ID" = "ubuntu" ]; then
    SERVICES_TO_CHECK="$UBUNTU_SERVICES"
elif [ "$OS_ID" = "amzn" ]; then
    SERVICES_TO_CHECK="$AMAZON_SERVICES"
else
    echo "Unsupported OS: $OS_ID"
    exit 1
fi

for service in $SERVICES_TO_CHECK; do
    if systemctl is-active --quiet "$service"; then
        echo "OK: $service is running"
    else
        echo "CRITICAL: $service is not running"
        STATUS=2
    fi
done

echo
echo "===== HEALTH CHECK FINISHED ====="
exit "$STATUS"

