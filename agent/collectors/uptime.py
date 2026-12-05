"""System uptime."""
import time

import psutil


def collect():
    return {"uptime_seconds": int(time.time() - psutil.boot_time())}
