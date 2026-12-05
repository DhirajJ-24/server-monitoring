"""CPU metrics."""
import os

import psutil


def collect():
    load1, load5, load15 = os.getloadavg()
    return {
        "cores": psutil.cpu_count(),
        # Sample CPU usage over 1 second (a single instant reading is meaningless)
        "usage_percent": psutil.cpu_percent(interval=1),
        "load_average": [round(load1, 2), round(load5, 2), round(load15, 2)],
    }
