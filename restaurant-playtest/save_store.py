"""Versioned local saves. Each write commits a complete slot atomically."""
import json
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from datetime import date, datetime
from threading import Lock

BACKUP_LOCK = Lock()


def migrate_database(source, destination):
    """Copy a legacy database consistently, preserving both existing files."""
    destination.parent.mkdir(parents=True, exist_ok=True)
    if not source.is_file():
        return False
    if destination.exists():
        # Keep the project copy authoritative, but report divergent legacy saves.
        with closing(connect(source)) as original, closing(connect(destination)) as current:
            rows = original.execute("SELECT mode, slot, state FROM slots").fetchall()
            for mode, slot, state in rows:
                saved = current.execute(
                    "SELECT state FROM slots WHERE mode=? AND slot=?", (mode, slot)
                ).fetchone()
                if not saved or json.loads(saved[0]) != json.loads(state):
                    return True
        return False
    temporary = destination.with_suffix(".migration.sqlite3")
    with closing(connect(source)) as original:
        if original.execute("PRAGMA quick_check").fetchone() != ("ok",):
            raise sqlite3.DatabaseError("Legacy save database failed integrity check")
        with closing(connect(temporary)) as target:
            original.backup(target)
    temporary.rename(destination)
    return False


class SaveConflict(Exception):
    pass


def connect(path):
    return sqlite3.connect(path, timeout=5)


def initialize(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    backup = path.with_suffix(".backup.sqlite3")
    if path.exists():
        try:
            with closing(connect(path)) as db:
                if db.execute("PRAGMA quick_check").fetchone() != ("ok",):
                    raise sqlite3.DatabaseError("Save database failed integrity check")
        except sqlite3.DatabaseError as error:
            if getattr(error, "sqlite_errorcode", sqlite3.SQLITE_CORRUPT) not in (
                sqlite3.SQLITE_CORRUPT, sqlite3.SQLITE_NOTADB
            ) or not backup.is_file():
                raise
            with closing(connect(backup)) as saved:
                if saved.execute("PRAGMA quick_check").fetchone() != ("ok",):
                    raise
                restored = path.with_suffix(".restore.sqlite3")
                with closing(connect(restored)) as target:
                    saved.backup(target)
            stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
            for part in (path, Path(str(path) + "-wal"), Path(str(path) + "-shm")):
                if part.exists():
                    part.rename(part.with_name(part.name + "." + stamp + ".damaged"))
            restored.replace(path)
            return True
    with closing(connect(path)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS slots (
            mode TEXT NOT NULL, slot INTEGER NOT NULL, revision INTEGER NOT NULL,
            state TEXT NOT NULL, PRIMARY KEY (mode, slot)
        )""")
        if db.execute("SELECT 1 FROM slots LIMIT 1").fetchone() and (
            not backup.exists() or date.fromtimestamp(backup.stat().st_mtime) != date.today()
        ):
            snapshot(db, backup)
    return False


def snapshot(db, backup):
    temporary = backup.with_suffix(".tmp")
    with closing(connect(temporary)) as target:
        db.backup(target)
    temporary.replace(backup)


def read_slot(path, mode, slot):
    with closing(connect(path)) as db:
        row = db.execute(
            "SELECT revision, state FROM slots WHERE mode=? AND slot=?", (mode, slot)
        ).fetchone()
    return {"revision": row[0], "state": json.loads(row[1])} if row else {"revision": 0, "state": None}


def write_slot(path, mode, slot, revision, state):
    if not isinstance(state, dict) or state.get("version") != 1 or not isinstance(state.get("inventory"), dict) or not isinstance(state.get("queue"), list):
        raise ValueError("Invalid save")
    if type(revision) is not int or revision < 0:
        raise ValueError("Invalid revision")
    raw = json.dumps(state, ensure_ascii=False, allow_nan=False)
    with closing(connect(path)) as db, db:
        db.execute("BEGIN IMMEDIATE")
        current = db.execute(
            "SELECT revision, state FROM slots WHERE mode=? AND slot=?", (mode, slot)
        ).fetchone()
        if revision != (current[0] if current else 0):
            if current and current[1] == raw:
                return {"revision": current[0], "state": state}
            raise SaveConflict()
        db.execute("INSERT OR REPLACE INTO slots VALUES (?, ?, ?, ?)", (mode, slot, revision + 1, raw))
    try:
        backup = path.with_suffix(".backup.sqlite3")
        with BACKUP_LOCK:
            if not backup.exists() or time.time() - backup.stat().st_mtime >= 60:
                with closing(connect(path)) as db:
                    snapshot(db, backup)
    except (OSError, sqlite3.Error):
        return {"revision": revision + 1, "state": state, "backupFailed": True}
    return {"revision": revision + 1, "state": state}

