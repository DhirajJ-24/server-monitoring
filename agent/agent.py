#!/usr/bin/env python3
"""Server monitoring agent.

Collects system metrics once, prints them as JSON, and sends them to the
backend API when API_URL is set in the config file.
Cron runs it on a schedule, the same way it runs the Bash health check.
"""
import json
import socket
import sys
from datetime import datetime, timezone

import api_client
from collectors import cpu, disk, memory, services, uptime

CONFIG_FILE = "/etc/server-monitoring/server.conf"


def load_config(path=CONFIG_FILE):
    """Read KEY="value" lines from the shared Bash config file."""
    config = {}
    try:
        with open(path) as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                config[key.strip()] = value.strip().strip('"')
    except FileNotFoundError:
        pass  # services list will be empty; other metrics still work
    return config


def build_payload(config):
    service_info = services.collect(config)
    return {
        # Ansible writes SERVER_ID (the inventory name); the hostname is a fallback.
        "server_id": config.get("SERVER_ID", socket.gethostname()),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "os": service_info["os"],
        "cpu": cpu.collect(),
        "memory": memory.collect(),
        "disks": disk.collect(),
        "uptime_seconds": uptime.collect()["uptime_seconds"],
        "services": service_info["services"],
    }


def main():
    config = load_config()
    payload = build_payload(config)
    print(json.dumps(payload, indent=2))
    # stderr keeps stdout pure JSON for the playbook's from_json check.
    if config.get("API_URL"):
        result = api_client.send(config["API_URL"], payload, api_key=config.get("API_KEY"))
        print(f"Sent: {result}", file=sys.stderr)


if __name__ == "__main__":
    main()
