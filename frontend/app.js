
const API = "https://masteryswap.onrender.com";

let currentUser = null;
let token = sessionStorage.getItem("masteryswap_token");
let selectedConversationId = null;
let selectedChatName = "";

const authView = document.getElementById("authView");
const appView = document.getElementById("appView");
const authMessage = document.getElementById("authMessage");
const appMessage = document.getElementById("appMessage");

function showMessage(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("error", isError);
}

function makeEmptyMessage(message) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = message;
    return empty;
}

async function apiRequest(path, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API}${path}`, {
        ...options,
        headers
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        if (response.status === 401) {
            signOut(false);
        }

        throw new Error(data.detail || "Something went wrong.");
    }

    return data;
}

function showLogin() {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    document.getElementById("logoutButton").classList.add("hidden");
    document.getElementById("adminPanel").classList.add("hidden");
}

function showApp() {
    authView.classList.add("hidden");
    appView.classList.remove("hidden");

    document.getElementById("logoutButton").classList.remove("hidden");

    document.getElementById("welcomeTitle").textContent =
        `Welcome, ${currentUser.username}`;

    const adminPanel = document.getElementById("adminPanel");

    if (currentUser.is_admin) {
        adminPanel.classList.remove("hidden");
        loadSuggestions();
    } else {
        adminPanel.classList.add("hidden");
    }

    loadMySkills();
}

async function loadUserFromToken() {
    if (!token) {
        showLogin();
        return;
    }

    token = null;
    sessionStorage.removeItem("masteryswap_token");

    showLogin();
    showMessage(authMessage, "Please log in again to continue.");
}

// login and register tabs

document.getElementById("loginTab").addEventListener("click", () => {
    document.getElementById("loginTab").classList.add("active");
    document.getElementById("registerTab").classList.remove("active");

    document.getElementById("loginForm").classList.remove("hidden");
    document.getElementById("registerForm").classList.add("hidden");

    showMessage(authMessage, "");
});

document.getElementById("registerTab").addEventListener("click", () => {
    document.getElementById("registerTab").classList.add("active");
    document.getElementById("loginTab").classList.remove("active");

    document.getElementById("registerForm").classList.remove("hidden");
    document.getElementById("loginForm").classList.add("hidden");

    showMessage(authMessage, "");
});

// login

document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    showMessage(authMessage, "Logging in...");

    const body = {
        username_or_email: document.getElementById("loginName").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    try {
        const result = await apiRequest("/login", {
            method: "POST",
            body: JSON.stringify(body)
        });

        token = result.token;
        sessionStorage.setItem("masteryswap_token", token);

        currentUser = result.user;

        showMessage(authMessage, "");
        showApp();

    } catch (error) {
        showMessage(authMessage, error.message, true);
    }
});

// register

document.getElementById("registerForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    showMessage(authMessage, "Creating account...");

    const body = {
        username: document.getElementById("regUsername").value.trim(),
        display_name: document.getElementById("regDisplay").value.trim(),
        email: document.getElementById("regEmail").value.trim(),
        password: document.getElementById("regPassword").value
    };

    try {
        await apiRequest("/register", {
            method: "POST",
            body: JSON.stringify(body)
        });

        document.getElementById("loginTab").click();
        document.getElementById("loginName").value = body.username;

        showMessage(authMessage, "Account created. You can log in now.");

    } catch (error) {
        showMessage(authMessage, error.message, true);
    }
});

// load my skills

async function loadMySkills() {
    if (!currentUser) return;

    try {
        const result = await apiRequest(
            `/users/${currentUser.user_id}/skills`
        );

        const skills = result.skills || [];

        document.getElementById("skillCount").textContent = skills.length;

        const container = document.getElementById("mySkills");
        container.replaceChildren();

        if (!skills.length) {
            container.append(makeEmptyMessage(
                "You have not added any skills yet."
            ));
            return;
        }

        skills.forEach((skill) => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = skill.name;

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent =
                `${skill.category} · ${skill.skill_type} · ${skill.level}`;

            info.append(name, meta);

            const remove = document.createElement("button");
            remove.className = "secondary-button";
            remove.type = "button";
            remove.textContent = "Remove";

            remove.addEventListener("click", () => {
                removeSkill(skill.user_skill_id);
            });

            item.append(info, remove);
            container.append(item);
        });

    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// remove skill

async function removeSkill(userSkillId) {
    if (!currentUser || !confirm("Remove this skill from your profile?")) {
        return;
    }

    try {
        await apiRequest(
            `/users/${currentUser.user_id}/skills/${userSkillId}`,
            { method: "DELETE" }
        );

        showMessage(appMessage, "Skill removed.");
        loadMySkills();

    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// load skill library

async function loadLibrary(search = "") {
    const container = document.getElementById("skillLibrary");

    container.replaceChildren();
    container.append(makeEmptyMessage("Loading skills..."));

    try {
        const result = await apiRequest(
            `/skills?search=${encodeURIComponent(search)}`
        );

        container.replaceChildren();

        if (!result.skills || !result.skills.length) {
            container.append(makeEmptyMessage(
                "No skills found. You can suggest one below."
            ));
            return;
        }

        result.skills.forEach((skill) => {
            const item = document.createElement("div");
            item.className = "library-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = skill.name;

            const category = document.createElement("div");
            category.className = "skill-meta";
            category.textContent = skill.category;

            info.append(name, category);

            const controls = document.createElement("div");
            controls.className = "add-controls";

            const typeGroup = document.createElement("div");
            typeGroup.className = "select-group";

            const typeLabel = document.createElement("label");
            typeLabel.textContent = "I want to";

            const type = document.createElement("select");
            type.setAttribute("aria-label", `How do you use ${skill.name}?`);
            type.innerHTML = `
                <option value="teach">Teach</option>
                <option value="learn">Learn</option>
            `;

            typeGroup.append(typeLabel, type);

            const levelGroup = document.createElement("div");
            levelGroup.className = "select-group";

            const levelLabel = document.createElement("label");
            levelLabel.textContent = "My level";

            const level = document.createElement("select");
            level.setAttribute("aria-label", `Your level in ${skill.name}`);
            level.innerHTML = `
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
            `;

            levelGroup.append(levelLabel, level);

            const add = document.createElement("button");
            add.className = "primary-button add-skill-button";
            add.type = "button";
            add.textContent = "Add";

            add.addEventListener("click", () => {
                addSkill(skill.skill_id, type.value, level.value);
            });

            controls.append(typeGroup, levelGroup, add);

            item.append(info, controls);
            container.append(item);
        });

    } catch (error) {
        container.replaceChildren();
        showMessage(appMessage, error.message, true);
    }
}

// add skill

async function addSkill(skillId, skillType, level) {
    if (!currentUser) return;

    try {
        await apiRequest(
            `/users/${currentUser.user_id}/skills`,
            {
                method: "POST",
                body: JSON.stringify({
                    skill_id: skillId,
                    skill_type: skillType,
                    level: level
                })
            }
        );

        showMessage(appMessage, "Skill added to your profile.");
        loadMySkills();

    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// suggest a skill

document.getElementById("suggestForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const body = {
        name: document.getElementById("suggestName").value.trim(),
        category: document.getElementById("suggestCategory").value.trim()
    };

    try {
        await apiRequest("/skill-suggestions", {
            method: "POST",
            body: JSON.stringify(body)
        });

        event.target.reset();
        showMessage(appMessage, "Suggestion sent for review.");

    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
});

// admin suggestions

async function loadSuggestions() {
    if (!currentUser || !currentUser.is_admin) return;

    const container = document.getElementById("adminSuggestions");

    container.replaceChildren();
    container.append(makeEmptyMessage("Loading suggestions..."));

    showMessage(document.getElementById("adminMessage"), "");

    try {
        const result = await apiRequest("/admin/skill-suggestions");

        container.replaceChildren();

        if (!result.suggestions || result.suggestions.length === 0) {
            container.append(makeEmptyMessage(
                "There are no pending suggestions."
            ));
            return;
        }

        result.suggestions.forEach((suggestion) => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = suggestion.name;

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent = `Category: ${suggestion.category}`;

            info.append(name, meta);

            const actions = document.createElement("div");
            actions.className = "actions";

            const approve = document.createElement("button");
            approve.className = "primary-button";
            approve.type = "button";
            approve.textContent = "Approve";

            const reject = document.createElement("button");
            reject.className = "secondary-button";
            reject.type = "button";
            reject.textContent = "Reject";

            approve.addEventListener("click", () => {
                reviewSuggestion(
                    suggestion.suggestion_id,
                    "approve",
                    approve,
                    reject
                );
            });

            reject.addEventListener("click", () => {
                reviewSuggestion(
                    suggestion.suggestion_id,
                    "reject",
                    approve,
                    reject
                );
            });

            actions.append(approve, reject);
            item.append(info, actions);
            container.append(item);
        });

    } catch (error) {
        container.replaceChildren();

        showMessage(
            document.getElementById("adminMessage"),
            error.message,
            true
        );
    }
}

// approve or reject a suggestion

async function reviewSuggestion(id, action, approveButton, rejectButton) {
    approveButton.disabled = true;
    rejectButton.disabled = true;

    try {
        await apiRequest(
            `/admin/skill-suggestions/${id}/${action}`,
            { method: "POST" }
        );

        showMessage(
            document.getElementById("adminMessage"),
            action === "approve"
                ? "Skill approved and added to the library."
                : "Suggestion rejected."
        );

        await loadSuggestions();

    } catch (error) {
        showMessage(
            document.getElementById("adminMessage"),
            error.message,
            true
        );

        approveButton.disabled = false;
        rejectButton.disabled = false;
    }
}

// load matches

async function loadMatches() {
    if (!currentUser) return;

    const container = document.getElementById("matchesList");
    const message = document.getElementById("matchesMessage");

    container.replaceChildren();
    container.append(makeEmptyMessage("Finding people for you..."));
    showMessage(message, "");

    try {
        const result = await apiRequest("/matches");
        container.replaceChildren();

        if (!result.matches || result.matches.length === 0) {
            container.append(makeEmptyMessage(
                "No matches found yet. Add skills to your profile or check your profile visibility."
            ));
            return;
        }

        result.matches.forEach((match) => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                match.display_name || match.username || "MasterySwap user";

            const username = document.createElement("div");
            username.className = "skill-meta";
            username.textContent = `@${match.username || "user"}`;

            const score = document.createElement("div");
            score.className = "skill-meta";
            score.textContent =
                `Match score: ${match.score ?? 0} · Opportunities: ${match.opportunities ?? 0}`;

            info.append(name, username, score);

            if (match.bio) {
                const bio = document.createElement("p");
                bio.className = "muted";
                bio.textContent = match.bio;
                info.append(bio);
            }

            const reasons = match.reasons || [];

            if (reasons.length) {
                const reasonText = document.createElement("p");
                reasonText.className = "skill-meta";
                reasonText.textContent = reasons.join(" ");
                info.append(reasonText);
            }

            const skills = match.matched_skills || [];

            if (skills.length) {
                const skillText = document.createElement("p");
                skillText.className = "skill-meta";
                skillText.textContent = "Matching skills: " +
                    skills.map((skill) => {
                        if (typeof skill === "string") return skill;
                        return skill.name || skill.skill_name || "Skill";
                    }).join(", ");

                info.append(skillText);
            }

            const invite = document.createElement("button");
            invite.className = "primary-button";
            invite.type = "button";
            invite.textContent = "Invite to exchange skills";

            invite.addEventListener("click", () => {
                const recipientId =
                    match.user_id ?? match.candidate_id ?? match.id;

                if (!recipientId) {
                    showMessage(message, "Could not find this user's ID.", true);
                    return;
                }

                sendInvitation(recipientId, match.username, invite);
            });

            item.append(info, invite);
            container.append(item);
        });

    } catch (error) {
        container.replaceChildren();
        container.append(makeEmptyMessage(error.message));
        showMessage(message, error.message, true);
    }
}

// send invitation

async function sendInvitation(recipientId, username, button) {
    const message = prompt(
        `Write a short invitation for ${username || "this user"} (optional):`
    );

    if (message === null) return;

    button.disabled = true;

    try {
        await apiRequest("/invitations", {
            method: "POST",
            body: JSON.stringify({
                recipient_id: recipientId,
                message: message.trim()
            })
        });

        showMessage(appMessage, "Invitation sent successfully.");

    } catch (error) {
        showMessage(appMessage, error.message, true);

    } finally {
        button.disabled = false;
    }
}

// load invitations

async function loadInvitations() {
    if (!currentUser) return;

    const incoming = document.getElementById("incomingInvitations");
    const outgoing = document.getElementById("outgoingInvitations");

    incoming.replaceChildren();
    outgoing.replaceChildren();

    incoming.append(makeEmptyMessage("Loading received invitations..."));
    outgoing.append(makeEmptyMessage("Loading sent invitations..."));

    try {
        const [receivedResult, sentResult] = await Promise.all([
            apiRequest("/invitations?direction=incoming"),
            apiRequest("/invitations?direction=outgoing")
        ]);

        incoming.replaceChildren();
        outgoing.replaceChildren();

        const received = receivedResult.invitations || [];
        const sent = sentResult.invitations || [];

        if (!received.length) {
            incoming.append(makeEmptyMessage("No received invitations."));
        }

        if (!sent.length) {
            outgoing.append(makeEmptyMessage("You have not sent any invitations."));
        }

        received.forEach((invitation) => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                invitation.other_display_name ||
                invitation.other_username ||
                "MasterySwap user";

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent =
                `@${invitation.other_username || "user"} · ${invitation.status}`;

            const note = document.createElement("p");
            note.className = "muted";
            note.textContent = invitation.message || "No message included.";

            info.append(name, meta, note);

            const actions = document.createElement("div");
            actions.className = "actions";

            if (invitation.status === "pending") {
                const accept = document.createElement("button");
                accept.className = "primary-button";
                accept.type = "button";
                accept.textContent = "Accept";

                const decline = document.createElement("button");
                decline.className = "secondary-button";
                decline.type = "button";
                decline.textContent = "Decline";

                accept.addEventListener("click", () => {
                    respondToInvitation(invitation.invitation_id, "accept");
                });

                decline.addEventListener("click", () => {
                    respondToInvitation(invitation.invitation_id, "decline");
                });

                actions.append(accept, decline);
            }

            item.append(info, actions);
            incoming.append(item);
        });

        sent.forEach((invitation) => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                invitation.other_display_name ||
                invitation.other_username ||
                "MasterySwap user";

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent =
                `@${invitation.other_username || "user"} · Status: ${invitation.status}`;

            const note = document.createElement("p");
            note.className = "muted";
            note.textContent = invitation.message || "No message included.";

            info.append(name, meta, note);
            item.append(info);
            outgoing.append(item);
        });

    } catch (error) {
        incoming.replaceChildren(makeEmptyMessage(error.message));
        outgoing.replaceChildren(makeEmptyMessage(error.message));
        showMessage(appMessage, error.message, true);
    }
}

// accept or decline invitation

async function respondToInvitation(invitationId, action) {
    try {
        const result = await apiRequest(
            `/invitations/${invitationId}/${action}`,
            { method: "POST" }
        );

        if (action === "accept") {
            showMessage(appMessage, "Invitation accepted. Your chat is ready.");
            selectedConversationId = result.conversation_id;
            openPage("chats");
        } else {
            showMessage(appMessage, "Invitation declined.");
            loadInvitations();
        }

    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// load chats

async function loadChats() {
    if (!currentUser) return;

    const container = document.getElementById("chatList");

    container.replaceChildren();
    container.append(makeEmptyMessage("Loading chats..."));

    try {
        const result = await apiRequest("/chats");
        const chats = result.chats || [];

        container.replaceChildren();

        if (!chats.length) {
            container.append(makeEmptyMessage(
                "No chats yet. Accept an invitation to start one."
            ));
            return;
        }

        chats.forEach((chat) => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "chat-list-item";

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                chat.other_display_name ||
                chat.other_username ||
                "MasterySwap user";

            const lastMessage = document.createElement("div");
            lastMessage.className = "skill-meta";
            lastMessage.textContent =
                chat.last_message || "Start your conversation";

            item.append(name, lastMessage);

            if (Number(chat.conversation_id) === Number(selectedConversationId)) {
                item.classList.add("active");
            }

            item.addEventListener("click", () => {
                openChat(
                    chat.conversation_id,
                    chat.other_display_name || chat.other_username || "Chat"
                );
            });

            container.append(item);
        });

        if (selectedConversationId) {
            const selected = chats.find(
                (chat) =>
                    Number(chat.conversation_id) === Number(selectedConversationId)
            );

            if (selected) {
                selectedChatName =
                    selected.other_display_name ||
                    selected.other_username ||
                    "Chat";

                loadChatMessages();
            } else {
                selectedConversationId = null;
                showEmptyChat();
            }
        }

    } catch (error) {
        container.replaceChildren(makeEmptyMessage(error.message));
        showMessage(appMessage, error.message, true);
    }
}

// open a chat

function openChat(conversationId, name) {
    selectedConversationId = conversationId;
    selectedChatName = name;

    document.getElementById("chatInput").disabled = false;
    document.getElementById("sendChatButton").disabled = false;

    const header = document.getElementById("chatHeader");
    header.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = name;

    const subtitle = document.createElement("p");
    subtitle.className = "muted";
    subtitle.textContent = "Private conversation";

    header.append(title, subtitle);

    loadChats();
    loadChatMessages();
}

// show empty chat

function showEmptyChat() {
    const header = document.getElementById("chatHeader");
    header.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = "Select a conversation";

    const subtitle = document.createElement("p");
    subtitle.className = "muted";
    subtitle.textContent = "Your messages will appear here.";

    header.append(title, subtitle);

    document.getElementById("chatMessages").replaceChildren(
        makeEmptyMessage("Choose a chat to view messages.")
    );

    document.getElementById("chatInput").disabled = true;
    document.getElementById("sendChatButton").disabled = true;
}

// load messages

async function loadChatMessages() {
    if (!selectedConversationId) return;

    const container = document.getElementById("chatMessages");

    try {
        const result = await apiRequest(
            `/chats/${selectedConversationId}/messages`
        );

        container.replaceChildren();

        const messages = result.messages || [];

        if (!messages.length) {
            container.append(makeEmptyMessage(
                "No messages yet. Start the conversation!"
            ));
            return;
        }

        messages.forEach((message) => {
            const item = document.createElement("div");
            item.className = "chat-message";

            const mine =
                Number(message.sender_id) === Number(currentUser.user_id);

            item.classList.add(mine ? "my-message" : "other-message");

            const sender = document.createElement("div");
            sender.className = "chat-sender";
            sender.textContent = mine ? "You" : message.username;

            const content = document.createElement("p");
            content.textContent = message.message;

            const date = document.createElement("small");
            date.className = "chat-date";
            date.textContent = message.created_at || "";

            item.append(sender, content, date);
            container.append(item);
        });

        container.scrollTop = container.scrollHeight;

    } catch (error) {
        container.replaceChildren(makeEmptyMessage(error.message));
        showMessage(appMessage, error.message, true);
    }
}

// send chat message

document.getElementById("chatForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!selectedConversationId) return;

    const input = document.getElementById("chatInput");
    const message = input.value.trim();

    if (!message) return;

    const sendButton = document.getElementById("sendChatButton");
    sendButton.disabled = true;

    try {
        await apiRequest(
            `/chats/${selectedConversationId}/messages`,
            {
                method: "POST",
                body: JSON.stringify({ message })
            }
        );

        input.value = "";
        await loadChatMessages();
        await loadChats();

    } catch (error) {
        showMessage(appMessage, error.message, true);

    } finally {
        sendButton.disabled = false;
        input.focus();
    }
});

// refresh buttons

document.getElementById("refreshSuggestions").addEventListener("click", () => {
    loadSuggestions();
});

document.getElementById("refreshMatches").addEventListener("click", () => {
    loadMatches();
});

document.getElementById("refreshInvitations").addEventListener("click", () => {
    loadInvitations();
});

document.getElementById("refreshChats").addEventListener("click", () => {
    loadChats();
});

// search

document.getElementById("searchButton").addEventListener("click", () => {
    loadLibrary(
        document.getElementById("skillSearch").value.trim()
    );
});

document.getElementById("skillSearch").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        loadLibrary(event.target.value.trim());
    }
});

// navigation

document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => {
        openPage(button.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => {
        openPage(button.dataset.go);
    });
});

function openPage(page) {
    document.querySelectorAll(".content-page").forEach((section) => {
        section.classList.add("hidden");
    });

    const target = document.getElementById(`${page}Page`);

    if (!target) return;

    target.classList.remove("hidden");

    document.querySelectorAll(".nav-button").forEach((button) => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    if (page === "library") {
        loadLibrary(
            document.getElementById("skillSearch").value.trim()
        );
    }

    if (page === "skills") {
        loadMySkills();
    }

    if (page === "matches") {
        loadMatches();
    }

    if (page === "invitations") {
        loadInvitations();
    }

    if (page === "chats") {
        loadChats();
    }

    showMessage(appMessage, "");
}

// logout

function signOut(callApi = true) {
    const oldToken = token;

    token = null;
    currentUser = null;
    selectedConversationId = null;
    selectedChatName = "";

    sessionStorage.removeItem("masteryswap_token");

    showLogin();

    if (callApi && oldToken) {
        fetch(`${API}/logout`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${oldToken}`
            }
        }).catch(() => {});
    }
}

document.getElementById("logoutButton").addEventListener("click", () => {
    signOut(true);
});

// home button

document.getElementById("brandHome").addEventListener("click", (event) => {
    event.preventDefault();

    if (currentUser) {
        openPage("overview");
    }
});

// theme switch

document.getElementById("themeButton").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    localStorage.setItem(
        "masteryswap_theme",
        dark ? "dark" : "light"
    );
});

if (localStorage.getItem("masteryswap_theme") === "dark") {
    document.body.classList.add("dark");
}

// start

loadUserFromToken();
