"""Config flow for SmartPrice Belgium.

Setup asks for a free API key. Users without one enter their email and the
key is emailed to them; they then paste it in the next step.
"""
from __future__ import annotations

import aiohttp
import voluptuous as vol
from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import (
    API_BASE,
    CONF_API_KEY,
    CONF_EMAIL,
    DEFAULT_SCAN_INTERVAL,
    DOMAIN,
    KEY_URL,
    MIN_SCAN_INTERVAL,
    build_headers,
)

INTERVAL = vol.All(vol.Coerce(int), vol.Range(min=MIN_SCAN_INTERVAL, max=60))


async def async_verify_key(hass, api_key: str) -> str | None:
    """Return None if the key is valid, else an error code for the form."""
    session = async_get_clientsession(hass)
    try:
        async with session.get(
            f"{API_BASE}/keys/verify",
            headers=build_headers(api_key),
            timeout=aiohttp.ClientTimeout(total=10),
        ) as resp:
            if resp.status == 200:
                return None
            if resp.status in (400, 401):
                return "invalid_api_key"
            return "cannot_connect"
    except (aiohttp.ClientError, TimeoutError):
        return "cannot_connect"


async def async_request_key(hass, email: str, lang: str) -> str | None:
    """Ask SmartPrice to email a key. Return None on success, else an error code."""
    session = async_get_clientsession(hass)
    try:
        async with session.post(
            f"{API_BASE}/keys/request",
            json={"email": email, "lang": lang, "source": "homeassistant"},
            headers=build_headers(None),
            timeout=aiohttp.ClientTimeout(total=20),
        ) as resp:
            if resp.status == 200:
                return None
            if resp.status == 400:
                return "invalid_email"
            if resp.status == 429:
                return "too_many_requests"
            return "cannot_connect"
    except (aiohttp.ClientError, TimeoutError):
        return "cannot_connect"


def _lang(hass) -> str:
    lang = (getattr(hass.config, "language", None) or "en")[:2]
    return lang if lang in ("en", "nl", "fr") else "en"


class SmartPriceConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle the initial setup via UI."""

    VERSION = 1

    def __init__(self) -> None:
        self._email: str | None = None
        self._interval: int = DEFAULT_SCAN_INTERVAL

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")

        errors = {}
        if user_input is not None:
            api_key = (user_input.get(CONF_API_KEY) or "").strip()
            email = (user_input.get(CONF_EMAIL) or "").strip()
            self._interval = user_input.get("scan_interval", DEFAULT_SCAN_INTERVAL)
            if api_key:
                err = await async_verify_key(self.hass, api_key)
                if err is None:
                    return self._create(api_key)
                errors[CONF_API_KEY] = err
            elif email:
                err = await async_request_key(self.hass, email, _lang(self.hass))
                if err is None:
                    self._email = email
                    return await self.async_step_key()
                errors[CONF_EMAIL] = err
            else:
                errors["base"] = "key_or_email"

        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_API_KEY): str,
                    vol.Optional(CONF_EMAIL): str,
                    vol.Optional("scan_interval", default=DEFAULT_SCAN_INTERVAL): INTERVAL,
                }
            ),
            errors=errors,
            description_placeholders={"key_url": KEY_URL, "docs_url": "https://smartprice.be/api-docs"},
        )

    async def async_step_key(self, user_input=None):
        """Second step: paste the key that was emailed."""
        errors = {}
        if user_input is not None:
            api_key = (user_input.get(CONF_API_KEY) or "").strip()
            err = await async_verify_key(self.hass, api_key) if api_key else "invalid_api_key"
            if err is None:
                return self._create(api_key)
            errors[CONF_API_KEY] = err
        return self.async_show_form(
            step_id="key",
            data_schema=vol.Schema({vol.Required(CONF_API_KEY): str}),
            errors=errors,
            description_placeholders={"email": self._email or ""},
        )

    def _create(self, api_key: str):
        return self.async_create_entry(
            title="SmartPrice Belgium",
            data={CONF_API_KEY: api_key, "scan_interval": self._interval},
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return SmartPriceOptionsFlow(config_entry)


class SmartPriceOptionsFlow(config_entries.OptionsFlow):
    """Change the API key or the update interval after setup."""

    def __init__(self, config_entry):
        self._config_entry = config_entry

    async def async_step_init(self, user_input=None):
        entry = self._config_entry
        current_key = entry.options.get(CONF_API_KEY, entry.data.get(CONF_API_KEY, ""))
        current_interval = entry.options.get(
            "scan_interval", entry.data.get("scan_interval", DEFAULT_SCAN_INTERVAL)
        )
        errors = {}
        if user_input is not None:
            api_key = (user_input.get(CONF_API_KEY) or "").strip()
            err = None
            if api_key and api_key != current_key:
                err = await async_verify_key(self.hass, api_key)
            if err is None:
                return self.async_create_entry(
                    title="",
                    data={CONF_API_KEY: api_key, "scan_interval": user_input["scan_interval"]},
                )
            errors[CONF_API_KEY] = err

        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Optional(CONF_API_KEY, description={"suggested_value": current_key}): str,
                    vol.Optional(
                        "scan_interval", default=max(int(current_interval), MIN_SCAN_INTERVAL)
                    ): INTERVAL,
                }
            ),
            errors=errors,
            description_placeholders={"key_url": KEY_URL},
        )
