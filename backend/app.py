import os
import sqlite3
from datetime import datetime, timedelta
from functools import wraps

import bcrypt
import jwt
from dotenv import load_dotenv
from flask import Flask, g, jsonify, request
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room

load_dotenv()

DB_PATH = os.getenv("DATABASE_PATH", "chat.db")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret-change-me")
CLIENT_URL = os.getenv("CLIENT_URL", "http://localhost:3000")

app = Flask(__name__)
app.config["SECRET_KEY"] = JWT_SECRET

CORS(app, resources={r"/*": {"origins": CLIENT_URL}}, supports_credentials=True)
socketio = SocketIO(app, cors_allowed_origins=CLIENT_URL)

online_users = {}


def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(error=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    db = sqlite3.connect(DB_PATH)
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            created_by INTEGER,
            created_at TEXT NOT NULL,
            FOREIGN KEY (created_by) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS room_members (
            room_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            PRIMARY KEY (room_id, user_id),
            FOREIGN KEY (room_id) REFERENCES rooms(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            receiver_id INTEGER,
            room_id INTEGER,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (sender_id) REFERENCES users(id),
            FOREIGN KEY (receiver_id) REFERENCES users(id),
            FOREIGN KEY (room_id) REFERENCES rooms(id)
        );
        """
    )
    db.commit()
    db.close()


def row_to_dict(row):
    return dict(row) if row else None


def create_token(user):
    payload = {
        "user_id": user["id"],
        "email": user["email"],
        "exp": datetime.utcnow() + timedelta(days=7),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def get_current_user():
    auth_header = request.headers.get("Authorization", "")
    token = auth_header.replace("Bearer ", "")

    if not token:
        return None

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except jwt.InvalidTokenError:
        return None

    user = get_db().execute(
        "SELECT id, email, name FROM users WHERE id = ?",
        (payload["user_id"],),
    ).fetchone()

    return row_to_dict(user)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Unauthorized"}), 401

        request.user = user
        return view(*args, **kwargs)

    return wrapped


@app.route("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    name = data.get("name", "").strip()
    password = data.get("password", "")

    if not email or not name or not password:
        return jsonify({"error": "Name, email, and password are required"}), 400

    password_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

    try:
        db = get_db()
        cursor = db.execute(
            """
            INSERT INTO users (email, name, password_hash, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (email, name, password_hash, datetime.utcnow().isoformat()),
        )
        db.commit()
    except sqlite3.IntegrityError:
        return jsonify({"error": "Email is already registered"}), 409

    user = {"id": cursor.lastrowid, "email": email, "name": name}
    return jsonify({"token": create_token(user), "user": user}), 201


@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    user = get_db().execute(
        "SELECT id, email, name, password_hash FROM users WHERE email = ?",
        (email,),
    ).fetchone()

    if not user or not bcrypt.checkpw(password.encode(), user["password_hash"].encode()):
        return jsonify({"error": "Invalid email or password"}), 401

    clean_user = {"id": user["id"], "email": user["email"], "name": user["name"]}
    return jsonify({"token": create_token(clean_user), "user": clean_user})


@app.route("/api/me")
@login_required
def me():
    return jsonify({"user": request.user})


@app.route("/api/users")
@login_required
def users():
    rows = get_db().execute(
        "SELECT id, email, name FROM users WHERE id != ? ORDER BY name",
        (request.user["id"],),
    ).fetchall()

    users_list = []
    for row in rows:
        item = row_to_dict(row)
        item["online"] = item["id"] in online_users
        users_list.append(item)

    return jsonify({"users": users_list})


@app.route("/api/rooms", methods=["GET"])
@login_required
def get_all_rooms():
    rows = get_db().execute(
        """
        SELECT id, name, created_at
        FROM rooms
        ORDER BY name
        """
    ).fetchall()

    return jsonify({"rooms": [row_to_dict(row) for row in rows]})


@app.route("/api/rooms/mine", methods=["GET"])
@login_required
def get_my_rooms():
    rows = get_db().execute(
        """
        SELECT rooms.id, rooms.name, rooms.created_at
        FROM rooms
        JOIN room_members ON rooms.id = room_members.room_id
        WHERE room_members.user_id = ?
        ORDER BY rooms.name
        """,
        (request.user["id"],),
    ).fetchall()

    return jsonify({"rooms": [row_to_dict(row) for row in rows]})


@app.route("/api/rooms", methods=["POST"])
@login_required
def create_room():
    data = request.get_json() or {}
    name = data.get("name", "").strip().lower().replace(" ", "-")

    if not name:
        return jsonify({"error": "Room name is required"}), 400

    db = get_db()

    try:
        cursor = db.execute(
            """
            INSERT INTO rooms (name, created_by, created_at)
            VALUES (?, ?, ?)
            """,
            (name, request.user["id"], datetime.utcnow().isoformat()),
        )
        room_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        room = db.execute("SELECT id FROM rooms WHERE name = ?", (name,)).fetchone()
        room_id = room["id"]

    db.execute(
        "INSERT OR IGNORE INTO room_members (room_id, user_id) VALUES (?, ?)",
        (room_id, request.user["id"]),
    )
    db.commit()

    room = db.execute(
        "SELECT id, name, created_at FROM rooms WHERE id = ?",
        (room_id,),
    ).fetchone()

    return jsonify({"room": row_to_dict(room)}), 201


@app.route("/api/rooms/<int:room_id>/join", methods=["POST"])
@login_required
def join_existing_room(room_id):
    db = get_db()

    room = db.execute(
        "SELECT id FROM rooms WHERE id = ?",
        (room_id,),
    ).fetchone()

    if not room:
        return jsonify({"error": "Room not found"}), 404

    db.execute(
        "INSERT OR IGNORE INTO room_members (room_id, user_id) VALUES (?, ?)",
        (room_id, request.user["id"]),
    )
    db.commit()

    return jsonify({"message": "Joined room"})


@app.route("/api/messages")
@login_required
def get_messages():
    user_id = request.args.get("user_id", type=int)
    room_id = request.args.get("room_id", type=int)

    db = get_db()

    if room_id:
        rows = db.execute(
            """
            SELECT messages.*, users.name AS sender_name
            FROM messages
            JOIN users ON users.id = messages.sender_id
            WHERE messages.room_id = ?
            ORDER BY messages.created_at ASC
            """,
            (room_id,),
        ).fetchall()
    elif user_id:
        rows = db.execute(
            """
            SELECT messages.*, users.name AS sender_name
            FROM messages
            JOIN users ON users.id = messages.sender_id
            WHERE
                (sender_id = ? AND receiver_id = ?)
                OR
                (sender_id = ? AND receiver_id = ?)
            ORDER BY messages.created_at ASC
            """,
            (request.user["id"], user_id, user_id, request.user["id"]),
        ).fetchall()
    else:
        return jsonify({"error": "user_id or room_id is required"}), 400

    return jsonify({"messages": [row_to_dict(row) for row in rows]})


@socketio.on("connect")
def handle_connect():
    token = request.args.get("token")

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return False

    user_id = payload["user_id"]
    online_users[user_id] = request.sid

    join_room(f"user:{user_id}")

    emit("presence:snapshot", {"user_ids": list(online_users.keys())})
    emit("presence:update", {"user_id": user_id, "online": True}, broadcast=True)


@socketio.on("disconnect")
def handle_disconnect():
    user_id = None

    for current_user_id, sid in list(online_users.items()):
        if sid == request.sid:
            user_id = current_user_id
            del online_users[current_user_id]
            break

    if user_id:
        emit("presence:update", {"user_id": user_id, "online": False}, broadcast=True)


@socketio.on("room:join")
def handle_room_join(data):
    room_id = data.get("room_id")
    if room_id:
        join_room(f"room:{room_id}")


@socketio.on("room:leave")
def handle_room_leave(data):
    room_id = data.get("room_id")
    if room_id:
        leave_room(f"room:{room_id}")


@socketio.on("message:send")
def handle_message_send(data):
    sender_id = data.get("sender_id")
    receiver_id = data.get("receiver_id")
    room_id = data.get("room_id")
    body = (data.get("body") or "").strip()

    if not sender_id or not body:
        return

    created_at = datetime.utcnow().isoformat()

    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row

    cursor = db.execute(
        """
        INSERT INTO messages (sender_id, receiver_id, room_id, body, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (sender_id, receiver_id, room_id, body, created_at),
    )
    db.commit()

    message = {
        "id": cursor.lastrowid,
        "sender_id": sender_id,
        "receiver_id": receiver_id,
        "room_id": room_id,
        "body": body,
        "created_at": created_at,
        "sender_name": data.get("sender_name", "User"),
    }

    db.close()

    if room_id:
        emit("message:new", message, room=f"room:{room_id}")
        emit("message:new", message, room=request.sid)
    elif receiver_id:
        emit("message:new", message, room=f"user:{receiver_id}")
        emit("message:new", message, room=f"user:{sender_id}")


@socketio.on("typing:start")
def handle_typing_start(data):
    emit("typing:update", data, broadcast=True, include_self=False)


@socketio.on("typing:stop")
def handle_typing_stop(data):
    emit("typing:update", {**data, "typing": False}, broadcast=True, include_self=False)


if __name__ == "__main__":
    init_db()
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)