"""Thread-safe SQLite database manager wrapping CostTracker."""

from __future__ import annotations

import threading
from pathlib import Path

from backend.src.core.config import get_settings
from backend.src.database.cost_tracker import CostTracker


class SQLiteManager:
    """Manages SQLite connections and concurrency locks for CostTracker."""

    def __init__(self, db_path: str | Path | None = None) -> None:
        settings = get_settings()
        resolved_path = db_path if db_path is not None else settings.sqlite_db_path
        self._lock = threading.RLock()
        self.tracker = CostTracker(db_path=resolved_path)

        # Enable WAL mode for file-backed SQLite databases to improve concurrency
        if self.tracker.db_path != ":memory:":
            with self._lock:
                self.tracker._conn.execute("PRAGMA journal_mode=WAL;")
                self.tracker._conn.execute("PRAGMA busy_timeout=5000;")

    def execute_locked(self, fn, *args, **kwargs):
        """Execute a CostTracker operation under a re-entrant thread lock."""
        with self._lock:
            return fn(*args, **kwargs)

    def health_check(self) -> bool:
        """Verify SQLite database connectivity."""
        with self._lock:
            row = self.tracker._conn.execute("SELECT 1").fetchone()
            return row is not None and row[0] == 1

    def close(self) -> None:
        """Close the underlying SQLite connection."""
        with self._lock:
            self.tracker.close()
