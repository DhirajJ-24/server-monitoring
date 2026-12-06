"""Send one metrics report to the backend API."""
import json
import urllib.request


def send(url, payload, api_key=None, timeout=10):
    data = json.dumps(payload).encode()
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["X-API-Key"] = api_key      # the backend rejects reports without the right key
    req = urllib.request.Request(url, data=data, method="POST", headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.load(resp)
