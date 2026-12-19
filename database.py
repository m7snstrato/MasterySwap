
import sqlite3
import hashlib
import hmac
import secrets
import re
from pathlib import Path
from datetime import datetime, timezone, timedelta
from contextlib import contextmanager


DB_PATH = Path(__file__).resolve().parent / "masteryswap.db"
PASSWORD_ITERATIONS = 600_000
TOKEN_HOURS = 12


def now():
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")

    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def add_skill_to_database(conn, name, category, description=""):
    name = name.strip()
    category = category.strip()
    description = description.strip()

    if not name or not category:
        raise ValueError("Skill name and category are required.")

    if len(name) > 60 or len(category) > 40 or len(description) > 300:
        raise ValueError("Skill information is too long.")

    conn.execute("""
        INSERT OR IGNORE INTO skills
        (name, category, description, created_at)
        VALUES (?, ?, ?, ?)
    """, (name, category, description, now()))

    skill = conn.execute("""
        SELECT skill_id FROM skills
        WHERE lower(name) = lower(?)
    """, (name,)).fetchone()

    return skill["skill_id"]


def add_skill(name, category, description=""):
    with get_connection() as conn:
        return add_skill_to_database(
            conn, name, category, description
        )


def initialize_database():
    with get_connection() as conn:
        conn.executescript("""

        CREATE TABLE IF NOT EXISTS users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_code TEXT UNIQUE NOT NULL,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            password_salt TEXT NOT NULL,
            display_name TEXT NOT NULL,
            bio TEXT DEFAULT '',
            profile_visibility TEXT DEFAULT 'private'
                CHECK(profile_visibility IN ('private', 'members')),
            is_active INTEGER DEFAULT 1,
            created_at TEXT NOT NULL,
            last_active_at TEXT
        );

        CREATE TABLE IF NOT EXISTS skills (
            skill_id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            category TEXT NOT NULL,
            description TEXT DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_skills (
            user_skill_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            skill_id INTEGER NOT NULL,
            skill_type TEXT NOT NULL
                CHECK(skill_type IN ('teach', 'learn')),
            level TEXT NOT NULL DEFAULT 'beginner'
                CHECK(level IN ('beginner', 'intermediate', 'advanced')),
            added_at TEXT NOT NULL,
            UNIQUE(user_id, skill_id, skill_type),
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(skill_id) REFERENCES skills(skill_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS skill_suggestions (
            suggestion_id INTEGER PRIMARY KEY AUTOINCREMENT,
            suggested_by INTEGER NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT DEFAULT '',
            status TEXT DEFAULT 'pending'
                CHECK(status IN ('pending', 'approved', 'rejected')),
            reviewed_by INTEGER,
            created_at TEXT NOT NULL,
            reviewed_at TEXT,
            FOREIGN KEY(suggested_by) REFERENCES users(user_id),
            FOREIGN KEY(reviewed_by) REFERENCES users(user_id)
        );

        CREATE TABLE IF NOT EXISTS matches (
            match_id INTEGER PRIMARY KEY AUTOINCREMENT,
            skill_id INTEGER,
            match_type TEXT DEFAULT 'pair',
            status TEXT DEFAULT 'pending',
            created_at TEXT NOT NULL,
            FOREIGN KEY(skill_id) REFERENCES skills(skill_id)
        );

        CREATE TABLE IF NOT EXISTS match_participants (
            participant_id INTEGER PRIMARY KEY AUTOINCREMENT,
            match_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            role TEXT DEFAULT 'member',
            joined_at TEXT NOT NULL,
            UNIQUE(match_id, user_id),
            FOREIGN KEY(match_id) REFERENCES matches(match_id)
                ON DELETE CASCADE,
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS friendships (
            friendship_id INTEGER PRIMARY KEY AUTOINCREMENT,
            requester_id INTEGER NOT NULL,
            addressee_id INTEGER NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TEXT NOT NULL,
            UNIQUE(requester_id, addressee_id),
            FOREIGN KEY(requester_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(addressee_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS blocked_users (
            blocker_id INTEGER NOT NULL,
            blocked_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            PRIMARY KEY(blocker_id, blocked_id),
            FOREIGN KEY(blocker_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(blocked_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS progress (
            progress_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            skill_id INTEGER NOT NULL,
            progress_note TEXT DEFAULT '',
            progress_level INTEGER DEFAULT 0,
            updated_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(skill_id) REFERENCES skills(skill_id)
        );

        CREATE TABLE IF NOT EXISTS sessions (
            session_id INTEGER PRIMARY KEY AUTOINCREMENT,
            match_id INTEGER,
            title TEXT NOT NULL,
            session_date TEXT,
            status TEXT DEFAULT 'planned',
            created_at TEXT NOT NULL,
            FOREIGN KEY(match_id) REFERENCES matches(match_id)
        );

        CREATE TABLE IF NOT EXISTS challenges (
            challenge_id INTEGER PRIMARY KEY AUTOINCREMENT,
            match_id INTEGER,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            FOREIGN KEY(match_id) REFERENCES matches(match_id)
        );

        CREATE TABLE IF NOT EXISTS notifications (
            notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reports (
            report_id INTEGER PRIMARY KEY AUTOINCREMENT,
            reporter_id INTEGER NOT NULL,
            reported_user_id INTEGER,
            reason TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TEXT NOT NULL,
            FOREIGN KEY(reporter_id) REFERENCES users(user_id),
            FOREIGN KEY(reported_user_id) REFERENCES users(user_id)
        );

        CREATE TABLE IF NOT EXISTS favorites (
            favorite_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            target_user_id INTEGER,
            skill_id INTEGER,
            created_at TEXT NOT NULL,
            CHECK(target_user_id IS NOT NULL OR skill_id IS NOT NULL),
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(target_user_id) REFERENCES users(user_id),
            FOREIGN KEY(skill_id) REFERENCES skills(skill_id)
        );

        CREATE TABLE IF NOT EXISTS auth_tokens (
            token_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            token_hash TEXT UNIQUE NOT NULL,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_skills_name
        ON skills(name);

        CREATE INDEX IF NOT EXISTS idx_user_skills_user
        ON user_skills(user_id);

        CREATE INDEX IF NOT EXISTS idx_suggestions_status
        ON skill_suggestions(status);

        CREATE INDEX IF NOT EXISTS idx_match_participants_user
        ON match_participants(user_id);

        CREATE INDEX IF NOT EXISTS idx_notifications_user
        ON notifications(user_id);

        CREATE INDEX IF NOT EXISTS idx_auth_tokens_user
        ON auth_tokens(user_id);

        CREATE TABLE IF NOT EXISTS chat_invitations (
            invitation_id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            recipient_id INTEGER NOT NULL,
            message TEXT DEFAULT '',
            status TEXT DEFAULT 'pending'
                CHECK(status IN ('pending', 'accepted', 'declined')),
            created_at TEXT NOT NULL,
            responded_at TEXT,
            FOREIGN KEY(sender_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(recipient_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS conversations (
            conversation_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_one_id INTEGER NOT NULL,
            user_two_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(user_one_id, user_two_id),
            CHECK(user_one_id < user_two_id),
            FOREIGN KEY(user_one_id) REFERENCES users(user_id)
                ON DELETE CASCADE,
            FOREIGN KEY(user_two_id) REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS chat_messages (
            message_id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            sender_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(conversation_id)
                REFERENCES conversations(conversation_id)
                ON DELETE CASCADE,
            FOREIGN KEY(sender_id)
                REFERENCES users(user_id)
                ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_invitations_recipient
        ON chat_invitations(recipient_id, status);

        CREATE INDEX IF NOT EXISTS idx_messages_conversation
        ON chat_messages(conversation_id, message_id);

        """)

        columns = [
            row["name"]
            for row in conn.execute(
                "PRAGMA table_info(users)"
            ).fetchall()
        ]

        if "is_admin" not in columns:
            conn.execute("""
                ALTER TABLE users
                ADD COLUMN is_admin INTEGER DEFAULT 0
            """)

    add_starter_skills()


def add_starter_skills():
    starter_skills = [
        ("Python", "Technology"),
        ("JavaScript", "Technology"),
        ("Web Design", "Technology"),
        ("Graphic Design", "Arts"),
        ("Drawing", "Arts"),
        ("Photography", "Arts"),
        ("English", "Languages"),
        ("Arabic", "Languages"),
        ("Guitar", "Music"),
        ("Piano", "Music"),
        ("Video Editing", "Media"),
        ("Public Speaking", "Communication"),
        ("Creative Writing", "Writing"),
        ("Mathematics", "Education"),
        ("Chess", "Games")
    ]

    with get_connection() as conn:
        for name, category in starter_skills:
            add_skill_to_database(conn, name, category)

def hash_password(password):
    if not isinstance(password, str) or not 10 <= len(password) <= 128:
        raise ValueError(
            "Password must be between 10 and 128 characters."
        )

    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS
    )

    return salt.hex(), password_hash.hex()


def verify_password(password, salt, saved_hash):
    try:
        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt),
            PASSWORD_ITERATIONS
        )

        return hmac.compare_digest(
            new_hash.hex(),
            saved_hash
        )
    except (TypeError, ValueError):
        return False


def user_exists(user_id):
    with get_connection() as conn:
        return conn.execute(
            "SELECT 1 FROM users WHERE user_id = ?",
            (user_id,)
        ).fetchone() is not None


# create account
def create_user(username, email, password, display_name):
    username = username.strip()
    email = email.strip().lower()
    display_name = display_name.strip()

    if not re.fullmatch(r"[a-zA-Z0-9_]{3,30}", username):
        raise ValueError(
            "Username must be 3-30 letters, numbers or underscores."
        )

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise ValueError("Enter a valid email.")

    if not display_name or len(display_name) > 60:
        raise ValueError("Display name must be 1-60 characters.")

    salt, password_hash = hash_password(password)
    user_code = "SK-" + secrets.token_hex(4).upper()

    with get_connection() as conn:
        try:
            cursor = conn.execute("""
                INSERT INTO users (
                    user_code, username, email,
                    password_hash, password_salt,
                    display_name, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (
                user_code, username, email,
                password_hash, salt,
                display_name, now()
            ))
        except sqlite3.IntegrityError as error:
            raise ValueError(
                "Username, email or user code is already used."
            ) from error

        return {
            "user_id": cursor.lastrowid,
            "user_code": user_code,
            "username": username
        }


def get_user_for_login(username_or_email):
    with get_connection() as conn:
        return conn.execute("""
            SELECT * FROM users
            WHERE username = ? OR email = ?
        """, (
            username_or_email.strip(),
            username_or_email.strip().lower()
        )).fetchone()


# login
def authenticate_user(username_or_email, password):
    user = get_user_for_login(username_or_email)

    if user is None or user["is_active"] != 1:
        return None

    if not verify_password(
        password,
        user["password_salt"],
        user["password_hash"]
    ):
        return None

    with get_connection() as conn:
        conn.execute("""
            UPDATE users
            SET last_active_at = ?
            WHERE user_id = ?
        """, (now(), user["user_id"]))

    return {
        "user_id": user["user_id"],
        "username": user["username"],
        "email": user["email"],
        "is_admin": user["is_admin"]
    }


def create_auth_token(user_id):
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    expires = (
        datetime.now(timezone.utc)
        + timedelta(hours=TOKEN_HOURS)
    ).isoformat()

    with get_connection() as conn:
        if not conn.execute(
            "SELECT 1 FROM users WHERE user_id = ? AND is_active = 1",
            (user_id,)
        ).fetchone():
            raise ValueError("User not found or inactive.")

        conn.execute("""
            INSERT INTO auth_tokens (
                user_id, token_hash, expires_at, created_at
            )
            VALUES (?, ?, ?, ?)
        """, (user_id, token_hash, expires, now()))

    return token


def get_user_by_token(token):
    if not isinstance(token, str) or not token:
        return None

    token_hash = hashlib.sha256(token.encode()).hexdigest()

    with get_connection() as conn:
        row = conn.execute("""
            SELECT
                users.user_id,
                users.username,
                users.email,
                users.is_admin
            FROM auth_tokens
            JOIN users ON users.user_id = auth_tokens.user_id
            WHERE auth_tokens.token_hash = ?
            AND auth_tokens.expires_at > ?
            AND users.is_active = 1
        """, (token_hash, now())).fetchone()

        return dict(row) if row else None


def delete_auth_token(token):
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    with get_connection() as conn:
        conn.execute(
            "DELETE FROM auth_tokens WHERE token_hash = ?",
            (token_hash,)
        )


# make an account admin
def set_admin(username):
    with get_connection() as conn:
        cursor = conn.execute("""
            UPDATE users
            SET is_admin = 1
            WHERE username = ?
        """, (username,))

        if cursor.rowcount == 0:
            raise ValueError("User not found.")


def get_skill_library(search=""):
    with get_connection() as conn:
        return conn.execute("""
            SELECT * FROM skills
            WHERE name LIKE ? OR category LIKE ?
            ORDER BY category, name
        """, (
            f"%{search.strip()}%",
            f"%{search.strip()}%"
        )).fetchall()


def add_user_skill(user_id, skill_id, skill_type, level="beginner"):
    if skill_type not in ("teach", "learn"):
        raise ValueError("Choose teach or learn.")

    if level not in ("beginner", "intermediate", "advanced"):
        raise ValueError("Choose a valid skill level.")

    with get_connection() as conn:
        user = conn.execute(
            "SELECT user_id FROM users WHERE user_id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            raise ValueError("User not found.")

        skill = conn.execute(
            "SELECT skill_id FROM skills WHERE skill_id = ?",
            (skill_id,)
        ).fetchone()

        if skill is None:
            raise ValueError("This skill is not in the library.")

        existing = conn.execute("""
            SELECT user_skill_id FROM user_skills
            WHERE user_id = ? AND skill_id = ? AND skill_type = ?
        """, (user_id, skill_id, skill_type)).fetchone()

        if existing:
            raise ValueError("This skill is already on your profile.")

        conn.execute("""
            INSERT INTO user_skills (
                user_id, skill_id, skill_type, level, added_at
            )
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, skill_id, skill_type, level, now()))


def get_user_skills(user_id):
    with get_connection() as conn:
        user = conn.execute(
            "SELECT user_id FROM users WHERE user_id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            raise ValueError("User not found.")

        return conn.execute("""
            SELECT
                user_skills.user_skill_id,
                skills.skill_id,
                skills.name,
                skills.category,
                user_skills.skill_type,
                user_skills.level
            FROM user_skills
            JOIN skills ON skills.skill_id = user_skills.skill_id
            WHERE user_skills.user_id = ?
            ORDER BY skills.name
        """, (user_id,)).fetchall()


def remove_user_skill(user_id, user_skill_id):
    with get_connection() as conn:
        cursor = conn.execute("""
            DELETE FROM user_skills
            WHERE user_id = ? AND user_skill_id = ?
        """, (user_id, user_skill_id))

        return cursor.rowcount > 0


def suggest_skill(user_id, name, category, description=""):
    name = name.strip()
    category = category.strip()
    description = description.strip()

    if not name or not category:
        raise ValueError("Skill name and category are required.")

    if len(name) > 60 or len(category) > 40 or len(description) > 300:
        raise ValueError("Skill suggestion is too long.")

    with get_connection() as conn:
        user = conn.execute(
            "SELECT user_id FROM users WHERE user_id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            raise ValueError("User not found.")

        existing = conn.execute("""
            SELECT skill_id FROM skills
            WHERE lower(name) = lower(?)
        """, (name,)).fetchone()

        if existing:
            raise ValueError("This skill is already in the library.")

        pending = conn.execute("""
            SELECT suggestion_id FROM skill_suggestions
            WHERE lower(name) = lower(?) AND status = 'pending'
        """, (name,)).fetchone()

        if pending:
            raise ValueError(
                "This skill is already waiting for approval."
            )

        cursor = conn.execute("""
            INSERT INTO skill_suggestions (
                suggested_by, name, category, description, created_at
            )
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, name, category, description, now()))

        return cursor.lastrowid


def get_pending_suggestions():
    with get_connection() as conn:
        return conn.execute("""
            SELECT * FROM skill_suggestions
            WHERE status = 'pending'
            ORDER BY created_at
        """).fetchall()


def approve_skill_suggestion(suggestion_id, reviewer_id=None):
    with get_connection() as conn:
        if reviewer_id is not None:
            reviewer = conn.execute(
                "SELECT user_id FROM users WHERE user_id = ?",
                (reviewer_id,)
            ).fetchone()

            if reviewer is None:
                raise ValueError("Reviewer not found.")

        suggestion = conn.execute("""
            SELECT * FROM skill_suggestions
            WHERE suggestion_id = ? AND status = 'pending'
        """, (suggestion_id,)).fetchone()

        if suggestion is None:
            raise ValueError(
                "Suggestion not found or already reviewed."
            )

        add_skill_to_database(
            conn,
            suggestion["name"],
            suggestion["category"],
            suggestion["description"]
        )

        conn.execute("""
            UPDATE skill_suggestions
            SET status = 'approved',
                reviewed_by = ?,
                reviewed_at = ?
            WHERE suggestion_id = ?
        """, (reviewer_id, now(), suggestion_id))


def reject_skill_suggestion(suggestion_id, reviewer_id=None):
    with get_connection() as conn:
        if reviewer_id is not None:
            reviewer = conn.execute(
                "SELECT user_id FROM users WHERE user_id = ?",
                (reviewer_id,)
            ).fetchone()

            if reviewer is None:
                raise ValueError("Reviewer not found.")

        cursor = conn.execute("""
            UPDATE skill_suggestions
            SET status = 'rejected',
                reviewed_by = ?,
                reviewed_at = ?
            WHERE suggestion_id = ? AND status = 'pending'
        """, (reviewer_id, now(), suggestion_id))

        return cursor.rowcount > 0

def get_smart_matches(user_id, limit=20):
    with get_connection() as conn:
        current_user = conn.execute("""
            SELECT user_id
            FROM users
            WHERE user_id = ? AND is_active = 1
        """, (user_id,)).fetchone()

        if current_user is None:
            raise ValueError("User not found or inactive.")

        my_skills = conn.execute("""
            SELECT
                skills.skill_id,
                skills.name,
                skills.category,
                user_skills.skill_type
            FROM user_skills
            JOIN skills ON skills.skill_id = user_skills.skill_id
            WHERE user_skills.user_id = ?
        """, (user_id,)).fetchall()

        if not my_skills:
            return []

        my_teach = [
            skill for skill in my_skills
            if skill["skill_type"] == "teach"
        ]

        my_learn = [
            skill for skill in my_skills
            if skill["skill_type"] == "learn"
        ]

        candidates = conn.execute("""
            SELECT
                users.user_id,
                users.username,
                users.display_name,
                users.bio
            FROM users
            WHERE users.user_id != ?
            AND users.is_active = 1
            AND users.profile_visibility = 'members'
            AND users.user_id NOT IN (
                SELECT blocked_id
                FROM blocked_users
                WHERE blocker_id = ?
            )
            AND users.user_id NOT IN (
                SELECT blocker_id
                FROM blocked_users
                WHERE blocked_id = ?
            )
            ORDER BY users.display_name
        """, (user_id, user_id, user_id)).fetchall()

        results = []

        for candidate in candidates:
            their_skills = conn.execute("""
                SELECT
                    skills.skill_id,
                    skills.name,
                    skills.category,
                    user_skills.skill_type
                FROM user_skills
                JOIN skills ON skills.skill_id = user_skills.skill_id
                WHERE user_skills.user_id = ?
            """, (candidate["user_id"],)).fetchall()

            their_teach = [
                skill for skill in their_skills
                if skill["skill_type"] == "teach"
            ]

            their_learn = [
                skill for skill in their_skills
                if skill["skill_type"] == "learn"
            ]

            score = 0
            reasons = []
            opportunities = 0
            exact_teach_match = False
            exact_learn_match = False
            matched_skills = []

            # They teach something I want to learn
            for wanted in my_learn:
                for offered in their_teach:
                    if wanted["skill_id"] == offered["skill_id"]:
                        score += 100
                        opportunities += 1
                        exact_teach_match = True

                        matched_skills.append({
                            "skill": wanted["name"],
                            "type": "They can teach you"
                        })

                        reasons.append(
                            f"They can teach you {wanted['name']}."
                        )

                    elif (
                        wanted["category"].strip().lower()
                        == offered["category"].strip().lower()
                    ):
                        score += 35
                        opportunities += 1

                        matched_skills.append({
                            "skill": offered["name"],
                            "type": "Related to what you want to learn"
                        })

                        reasons.append(
                            f"They teach {offered['name']}, "
                            f"which is in the same category as "
                            f"{wanted['name']}."
                        )

            # They want to learn something I teach
            for offered in my_teach:
                for wanted in their_learn:
                    if offered["skill_id"] == wanted["skill_id"]:
                        score += 80
                        opportunities += 1
                        exact_learn_match = True

                        matched_skills.append({
                            "skill": offered["name"],
                            "type": "They want to learn from you"
                        })

                        reasons.append(
                            f"They want to learn {offered['name']} from you."
                        )

                    elif (
                        offered["category"].strip().lower()
                        == wanted["category"].strip().lower()
                    ):
                        score += 30
                        opportunities += 1

                        matched_skills.append({
                            "skill": wanted["name"],
                            "type": "Related to what you teach"
                        })

                        reasons.append(
                            f"They want to learn {wanted['name']}, "
                            f"which is in the same category as "
                            f"{offered['name']}."
                        )

            if opportunities == 0:
                continue

            # Bonus when both people can help each other
            if exact_teach_match and exact_learn_match:
                score += 25
                reasons.append("You can exchange skills with each other.")

            # Bonus for having more than one opportunity
            if opportunities > 1:
                score += (opportunities - 1) * 10

            results.append({
                "user_id": candidate["user_id"],
                "username": candidate["username"],
                "display_name": candidate["display_name"],
                "bio": candidate["bio"],
                "score": score,
                "opportunities": opportunities,
                "reasons": list(dict.fromkeys(reasons)),
                "matched_skills": matched_skills
            })

        results.sort(
            key=lambda person: (
                person["score"],
                person["opportunities"]
            ),
            reverse=True
        )

        return results[:max(1, min(limit, 50))]


# send a chat invitation
def send_chat_invitation(sender_id, recipient_id, message=""):
    message = message.strip()

    if sender_id == recipient_id:
        raise ValueError("You cannot invite yourself.")

    if len(message) > 300:
        raise ValueError("Invitation message is too long.")

    with get_connection() as conn:
        recipient = conn.execute("""
            SELECT user_id
            FROM users
            WHERE user_id = ?
            AND is_active = 1
            AND profile_visibility = 'members'
        """, (recipient_id,)).fetchone()

        if recipient is None:
            raise ValueError("User not found or profile is private.")

        blocked = conn.execute("""
            SELECT 1 FROM blocked_users
            WHERE (blocker_id = ? AND blocked_id = ?)
            OR (blocker_id = ? AND blocked_id = ?)
        """, (
            sender_id, recipient_id,
            recipient_id, sender_id
        )).fetchone()

        if blocked:
            raise ValueError("You cannot invite this user.")

        one, two = sorted((sender_id, recipient_id))

        conversation = conn.execute("""
            SELECT conversation_id FROM conversations
            WHERE user_one_id = ? AND user_two_id = ?
        """, (one, two)).fetchone()

        if conversation:
            raise ValueError("You already have a chat with this user.")

        pending = conn.execute("""
            SELECT invitation_id FROM chat_invitations
            WHERE sender_id = ?
            AND recipient_id = ?
            AND status = 'pending'
        """, (sender_id, recipient_id)).fetchone()

        if pending:
            raise ValueError("You already sent an invitation.")

        cursor = conn.execute("""
            INSERT INTO chat_invitations (
                sender_id, recipient_id, message, created_at
            )
            VALUES (?, ?, ?, ?)
        """, (sender_id, recipient_id, message, now()))

        return cursor.lastrowid


# get invitations
def get_chat_invitations(user_id, direction="incoming"):
    if direction == "incoming":
        column = "recipient_id"
    elif direction == "outgoing":
        column = "sender_id"
    else:
        raise ValueError("Invalid invitation direction.")

    with get_connection() as conn:
        return [
            dict(row) for row in conn.execute(f"""
                SELECT
                    i.invitation_id,
                    i.sender_id,
                    i.recipient_id,
                    i.message,
                    i.status,
                    i.created_at,
                    u.username AS other_username,
                    u.display_name AS other_display_name
                FROM chat_invitations i
                JOIN users u ON u.user_id =
                    CASE
                        WHEN i.sender_id = ? THEN i.recipient_id
                        ELSE i.sender_id
                    END
                WHERE i.{column} = ?
                ORDER BY i.created_at DESC
            """, (user_id, user_id)).fetchall()
        ]


# accept an invitation
def accept_chat_invitation(invitation_id, user_id):
    with get_connection() as conn:
        invitation = conn.execute("""
            SELECT * FROM chat_invitations
            WHERE invitation_id = ?
            AND recipient_id = ?
            AND status = 'pending'
        """, (invitation_id, user_id)).fetchone()

        if invitation is None:
            raise ValueError("Invitation not found or already reviewed.")

        sender_id = invitation["sender_id"]

        blocked = conn.execute("""
            SELECT 1 FROM blocked_users
            WHERE (blocker_id = ? AND blocked_id = ?)
            OR (blocker_id = ? AND blocked_id = ?)
        """, (user_id, sender_id, sender_id, user_id)).fetchone()

        if blocked:
            raise ValueError("This chat cannot be created.")

        one, two = sorted((user_id, sender_id))

        conn.execute("""
            INSERT OR IGNORE INTO conversations (
                user_one_id, user_two_id, created_at
            )
            VALUES (?, ?, ?)
        """, (one, two, now()))

        conversation = conn.execute("""
            SELECT conversation_id FROM conversations
            WHERE user_one_id = ? AND user_two_id = ?
        """, (one, two)).fetchone()

        conn.execute("""
            UPDATE chat_invitations
            SET status = 'accepted', responded_at = ?
            WHERE invitation_id = ?
        """, (now(), invitation_id))

        return conversation["conversation_id"]


# decline an invitation
def decline_chat_invitation(invitation_id, user_id):
    with get_connection() as conn:
        cursor = conn.execute("""
            UPDATE chat_invitations
            SET status = 'declined', responded_at = ?
            WHERE invitation_id = ?
            AND recipient_id = ?
            AND status = 'pending'
        """, (now(), invitation_id, user_id))

        return cursor.rowcount > 0


# get a user's chats
def get_user_chats(user_id):
    with get_connection() as conn:
        rows = conn.execute("""
            SELECT
                c.conversation_id,
                c.created_at,
                u.user_id AS other_user_id,
                u.username AS other_username,
                u.display_name AS other_display_name,
                (
                    SELECT message
                    FROM chat_messages m
                    WHERE m.conversation_id = c.conversation_id
                    ORDER BY m.message_id DESC
                    LIMIT 1
                ) AS last_message,
                (
                    SELECT created_at
                    FROM chat_messages m
                    WHERE m.conversation_id = c.conversation_id
                    ORDER BY m.message_id DESC
                    LIMIT 1
                ) AS last_message_at
            FROM conversations c
            JOIN users u ON u.user_id =
                CASE
                    WHEN c.user_one_id = ? THEN c.user_two_id
                    ELSE c.user_one_id
                END
            WHERE (c.user_one_id = ? OR c.user_two_id = ?)
            AND u.is_active = 1
            ORDER BY COALESCE(last_message_at, c.created_at) DESC
        """, (user_id, user_id, user_id)).fetchall()

        return [dict(row) for row in rows]


# get chat messages
def get_chat_messages(conversation_id, user_id):
    with get_connection() as conn:
        conversation = conn.execute("""
            SELECT conversation_id FROM conversations
            WHERE conversation_id = ?
            AND (user_one_id = ? OR user_two_id = ?)
        """, (conversation_id, user_id, user_id)).fetchone()

        if conversation is None:
            raise ValueError("Chat not found.")

        return [
            dict(row) for row in conn.execute("""
                SELECT
                    m.message_id,
                    m.sender_id,
                    u.username,
                    m.message,
                    m.created_at
                FROM chat_messages m
                JOIN users u ON u.user_id = m.sender_id
                WHERE m.conversation_id = ?
                ORDER BY m.message_id
            """, (conversation_id,)).fetchall()
        ]


# send a message
def send_chat_message(conversation_id, sender_id, message):
    message = message.strip()

    if not message:
        raise ValueError("Message cannot be empty.")

    if len(message) > 2000:
        raise ValueError("Message is too long.")

    with get_connection() as conn:
        conversation = conn.execute("""
            SELECT conversation_id FROM conversations
            WHERE conversation_id = ?
            AND (user_one_id = ? OR user_two_id = ?)
        """, (conversation_id, sender_id, sender_id)).fetchone()

        if conversation is None:
            raise ValueError("Chat not found.")

        cursor = conn.execute("""
            INSERT INTO chat_messages (
                conversation_id, sender_id, message, created_at
            )
            VALUES (?, ?, ?, ?)
        """, (conversation_id, sender_id, message, now()))

        return cursor.lastrowid


if __name__ == "__main__":
    initialize_database()
    print("MasterySwap database created successfully!")