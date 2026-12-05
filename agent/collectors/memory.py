"""Memory metrics."""
import psutil


def collect():
    mem = psutil.virtual_memory()
    return {
        "total_mb": mem.total // (1024 * 1024),
        "used_mb": (mem.total - mem.available) // (1024 * 1024),
        "usage_percent": mem.percent,
    }
