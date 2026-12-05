"""Disk usage for each real mounted filesystem."""
import psutil

# Same filesystems the Bash health check skips with `df -x ...`
EXCLUDED_FS_TYPES = {"tmpfs", "devtmpfs", "squashfs", "overlay", "efivarfs"}


def collect():
    disks = []
    for part in psutil.disk_partitions(all=False):
        if part.fstype in EXCLUDED_FS_TYPES:
            continue
        usage = psutil.disk_usage(part.mountpoint)
        disks.append({
            "mount": part.mountpoint,
            "fstype": part.fstype,
            "usage_percent": usage.percent,
        })
    return disks
