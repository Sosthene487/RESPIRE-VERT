from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import sqlite3


ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "respire_vert.db"
SCHEMA_PATH = ROOT / "database.sql"
PORT = 8000


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_database():
    with get_connection() as connection:
        connection.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))


def get_dashboard():
    with get_connection() as connection:
        profile = connection.execute(
            "SELECT name, city, goal FROM profiles WHERE id = 1"
        ).fetchone()
        completed = connection.execute(
            "SELECT code FROM actions WHERE completed = 1 ORDER BY id"
        ).fetchall()

    return {
        "profile": {
            "name": profile["name"],
            "city": profile["city"],
            "goal": profile["goal"],
        },
        "completedTasks": [row["code"] for row in completed],
    }


class RespireVertHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        raw_body = self.rfile.read(length).decode("utf-8")
        return json.loads(raw_body or "{}")

    def do_GET(self):
        if self.path == "/api/dashboard":
            self.send_json(get_dashboard())
            return

        super().do_GET()

    def do_POST(self):
        if self.path == "/api/profile":
            payload = self.read_json()
            name = str(payload.get("name", "")).strip()
            city = str(payload.get("city", "")).strip()
            goal = max(int(payload.get("goal", 4) or 4), 1)

            with get_connection() as connection:
                connection.execute(
                    """
                    UPDATE profiles
                    SET name = ?, city = ?, goal = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE id = 1
                    """,
                    (name, city, goal),
                )

            self.send_json(get_dashboard())
            return

        if self.path == "/api/tasks":
            payload = self.read_json()
            completed_tasks = payload.get("completedTasks", [])

            if not isinstance(completed_tasks, list):
                self.send_json({"error": "completedTasks doit etre une liste."}, 400)
                return

            with get_connection() as connection:
                connection.execute(
                    "UPDATE actions SET completed = 0, updated_at = CURRENT_TIMESTAMP"
                )
                connection.executemany(
                    """
                    UPDATE actions
                    SET completed = 1, updated_at = CURRENT_TIMESTAMP
                    WHERE code = ?
                    """,
                    [(str(task),) for task in completed_tasks],
                )

            self.send_json(get_dashboard())
            return

        self.send_json({"error": "Route inconnue."}, 404)


if __name__ == "__main__":
    init_database()
    server = ThreadingHTTPServer(("localhost", PORT), RespireVertHandler)
    print(f"Serveur lance: http://localhost:{PORT}/inscription.html")
    print(f"Base SQLite: {DB_PATH}")
    server.serve_forever()
