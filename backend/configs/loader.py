"""Configuration loader reusing configs/routing_config.yaml."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

from backend.src.core.config import get_settings


def load_routing_config(config_path: Path | None = None) -> dict[str, Any]:
    """Load and return the raw routing YAML configuration."""
    path = config_path or get_settings().routing_config_path
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)
