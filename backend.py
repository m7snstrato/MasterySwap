
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException, Depends, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
import database


app = FastAPI(title="MasterySwap API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)
security = HTTPBearer()

database.initialize_database()


class RegisterData(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: str
    password: str = Field(min_length=10, max_length=128)
    display_name: str = Field(min_length=1, max_length=60)


class LoginData(BaseModel):
    username_or_email: str
    password: str


class AddSkillData(BaseModel):
    skill_id: int
    skill_type: str
    level: str = "beginner"


class SuggestSkillData(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    category: str = Field(min_length=1, max_length=40)


class InvitationData(BaseModel):
    recipient_id: int
    message: str = Field(default="", max_length=300)


class ChatMessageData(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    user = database.get_user_by_token(credentials.credentials)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login token."
        )

    return user


def get_admin(user=Depends(get_current_user)):
    if not user["is_admin"]:
        raise HTTPException(
            status_code=403,
            detail="Admin access required."
        )

    return user


@app.get("/")
def home():
    return {"message": "Welcome to MasterySwap!"}


@app.post("/register")
def register(data: RegisterData):
    try:
        user = database.create_user(
            data.username,
            data.email,
            data.password,
            data.display_name
        )

        return {
            "message": "Account created successfully!",
            "user": user
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.post("/login")
def login(data: LoginData):
    user = database.authenticate_user(
        data.username_or_email,
        data.password
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password."
        )

    token = database.create_auth_token(user["user_id"])

    return {
        "message": "Login successful!",
        "token": token,
        "token_type": "bearer",
        "user": {
            "user_id": user["user_id"],
            "username": user["username"],
            "is_admin": user["is_admin"]
        }
    }


@app.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    user=Depends(get_current_user)
):
    database.delete_auth_token(credentials.credentials)

    return {"message": "Logged out successfully."}


@app.get("/skills")
def get_skills(search: str = ""):
    return {"skills": database.get_skill_library(search)}


@app.get("/matches")
def get_matches(
    limit: int = Query(default=20, ge=1, le=50),
    user=Depends(get_current_user)
):
    try:
        matches = database.get_smart_matches(
            user["user_id"],
            limit
        )

        return {
            "matches": matches,
            "total": len(matches)
        }

    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@app.post("/users/{user_id}/skills")
def add_skill(
    user_id: int,
    data: AddSkillData,
    user=Depends(get_current_user)
):
    if user_id != user["user_id"]:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own skills."
        )

    try:
        database.add_user_skill(
            user_id,
            data.skill_id,
            data.skill_type,
            data.level
        )

        return {"message": "Skill added successfully!"}

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/users/{user_id}/skills")
def get_user_skills(
    user_id: int,
    user=Depends(get_current_user)
):
    if user_id != user["user_id"]:
        raise HTTPException(
            status_code=403,
            detail="You can only view your own skills."
        )

    try:
        skills = database.get_user_skills(user_id)
        return {"skills": skills}

    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@app.delete("/users/{user_id}/skills/{user_skill_id}")
def remove_skill(
    user_id: int,
    user_skill_id: int,
    user=Depends(get_current_user)
):
    if user_id != user["user_id"]:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own skills."
        )

    if not database.remove_user_skill(user_id, user_skill_id):
        raise HTTPException(
            status_code=404,
            detail="Skill not found."
        )

    return {"message": "Skill removed successfully."}


@app.post("/skill-suggestions")
def suggest_skill(
    data: SuggestSkillData,
    user=Depends(get_current_user)
):
    try:
        suggestion_id = database.suggest_skill(
            user["user_id"],
            data.name,
            data.category
        )

        return {
            "message": "Skill suggestion submitted for review.",
            "suggestion_id": suggestion_id
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/admin/skill-suggestions")
def pending_suggestions(user=Depends(get_admin)):
    return {
        "suggestions": database.get_pending_suggestions()
    }


@app.post("/admin/skill-suggestions/{suggestion_id}/approve")
def approve_suggestion(
    suggestion_id: int,
    user=Depends(get_admin)
):
    try:
        database.approve_skill_suggestion(
            suggestion_id,
            reviewer_id=user["user_id"]
        )

        return {
            "message": "Skill approved and added to the library!"
        }

    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


@app.post("/admin/skill-suggestions/{suggestion_id}/reject")
def reject_suggestion(
    suggestion_id: int,
    user=Depends(get_admin)
):
    success = database.reject_skill_suggestion(
        suggestion_id,
        reviewer_id=user["user_id"]
    )

    if not success:
        raise HTTPException(
            status_code=404,
            detail="Suggestion not found or already reviewed."
        )

    return {"message": "Skill suggestion rejected."}


# send invitation
@app.post("/invitations")
def send_invitation(
    data: InvitationData,
    user=Depends(get_current_user)
):
    try:
        invitation_id = database.send_chat_invitation(
            user["user_id"],
            data.recipient_id,
            data.message
        )

        return {
            "message": "Chat invitation sent.",
            "invitation_id": invitation_id
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# view invitations
@app.get("/invitations")
def get_invitations(
    direction: str = Query(default="incoming"),
    user=Depends(get_current_user)
):
    try:
        invitations = database.get_chat_invitations(
            user["user_id"],
            direction
        )

        return {"invitations": invitations}

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# accept invitation
@app.post("/invitations/{invitation_id}/accept")
def accept_invitation(
    invitation_id: int,
    user=Depends(get_current_user)
):
    try:
        conversation_id = database.accept_chat_invitation(
            invitation_id,
            user["user_id"]
        )

        return {
            "message": "Invitation accepted. Chat created!",
            "conversation_id": conversation_id
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


# decline invitation
@app.post("/invitations/{invitation_id}/decline")
def decline_invitation(
    invitation_id: int,
    user=Depends(get_current_user)
):
    success = database.decline_chat_invitation(
        invitation_id,
        user["user_id"]
    )

    if not success:
        raise HTTPException(
            status_code=404,
            detail="Invitation not found or already reviewed."
        )

    return {"message": "Invitation declined."}


# view chats
@app.get("/chats")
def get_chats(user=Depends(get_current_user)):
    return {
        "chats": database.get_user_chats(user["user_id"])
    }


# view messages
@app.get("/chats/{conversation_id}/messages")
def get_messages(
    conversation_id: int,
    user=Depends(get_current_user)
):
    try:
        messages = database.get_chat_messages(
            conversation_id,
            user["user_id"]
        )

        return {"messages": messages}

    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error))


# send message
@app.post("/chats/{conversation_id}/messages")
def send_message(
    conversation_id: int,
    data: ChatMessageData,
    user=Depends(get_current_user)
):
    try:
        message_id = database.send_chat_message(
            conversation_id,
            user["user_id"],
            data.message
        )

        return {
            "message": "Message sent.",
            "message_id": message_id
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
