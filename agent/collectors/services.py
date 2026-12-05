"""Service status, using the same service lists as the Bash health check."""
import subprocess


def os_id():
    """Return the ID field from /etc/os-release, e.g. 'ubuntu' or 'amzn'."""
    try:
        with open("/etc/os-release") as f:
            for line in f:
                if line.startswith("ID="):
                    return line.split("=", 1)[1].strip().strip('"')
    except FileNotFoundError:
        pass
    return "unknown"


def collect(config):
    services_by_os = {
        "ubuntu": config.get("UBUNTU_SERVICES", ""),
        "amzn": config.get("AMAZON_SERVICES", ""),
    }
    current_os = os_id()

    statuses = {}
    for service in services_by_os.get(current_os, "").split():
        result = subprocess.run(
            ["systemctl", "is-active", service],
            capture_output=True, text=True,
        )
        # Prints "active", "inactive", "failed", ...
        statuses[service] = result.stdout.strip() or "unknown"

    return {"os": current_os, "services": statuses}
