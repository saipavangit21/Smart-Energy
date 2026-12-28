DOMAIN = "smartprice"
API_BASE = "https://api.smartprice.be/api"
DEFAULT_SCAN_INTERVAL = 15  # minutes
MIN_SCAN_INTERVAL = 15      # prices change every 15 minutes; the API allows one call per 15 min
INTEGRATION_VERSION = "1.1.0"
KEY_URL = "https://smartprice.be/api-docs#key"
CONF_API_KEY = "api_key"
CONF_EMAIL = "email"
CLIENT_HEADERS = {
    "X-SmartPrice-Client": "homeassistant",
    "User-Agent": f"SmartPrice-HA/{INTEGRATION_VERSION}",
}


def build_headers(api_key: str | None) -> dict:
    headers = dict(CLIENT_HEADERS)
    if api_key:
        headers["X-SmartPrice-Key"] = api_key
    return headers


PRICE_LEVELS = {
    "VERY_LOW":   (-999,  30),
    "LOW":        (30,    80),
    "NORMAL":     (80,   130),
    "HIGH":       (130,  200),
    "VERY_HIGH":  (200,  999),
}
