
const API = window.location.hostname === "127.0.0.1" ||
            window.location.hostname === "localhost"
    ? "/api"
    : "https://masteryswap.onrender.com";

let currentUser = null;
let token = sessionStorage.getItem("masteryswap_token");
let selectedConversationId = null;
let selectedChatName = "";

let language = localStorage.getItem("masteryswap_language") || "en";

const authView = document.getElementById("authView");
const appView = document.getElementById("appView");
const authMessage = document.getElementById("authMessage");
const appMessage = document.getElementById("appMessage");

// translations

const translations = {
    en: {
        language: "العربية",
        theme: "Switch theme",
        light: "Light mode",
        dark: "Dark mode",
        logout: "Log out",
        login: "Log in",
        createAccount: "Create account",
        username: "Username",
        displayName: "Display name",
        email: "Email",
        password: "Password",
        usernameEmail: "Username or email",
        learnTogether: "LEARN TOGETHER",
        heroTitle: "Share what you know.<br>Learn something new.",
        heroDescription: "MasterySwap helps people find skills to teach and skills they want to learn.",
        grow: "A SIMPLE WAY TO GROW",
        featureTitle: "Learn more by sharing what you know.",
        featureDescription: "A place to connect, exchange knowledge, and keep improving together.",
        feature1: "Find your people",
        feature1Text: "Discover members who can teach the skills you want to learn.",
        feature2: "Share your knowledge",
        feature2Text: "Add skills you can teach and connect with people who want to learn them.",
        feature3: "Learn together",
        feature3Text: "Use matches and private chats to start learning with other members.",
        yourSpace: "YOUR SPACE",
        welcome: "Welcome",
        manageSkills: "Manage your skills and find new things to learn.",
        overview: "Overview",
        mySkills: "My skills",
        library: "Skill library",
        matches: "Matches",
        invitations: "Invitations",
        chats: "Chats",
        profileSkills: "Skills on your profile",
        gettingStarted: "Getting started",
        gettingStartedText: "Add a skill you can teach, a skill you want to learn, or both. You can also suggest a skill that is missing from the library.",
        browseSkills: "Browse skills",
        findMatches: "Find matches",
        adminPanel: "Admin Panel",
        adminDescription: "Review skill suggestions from users.",
        refresh: "Refresh",
        loadingSuggestions: "Loading suggestions...",
        addSkill: "Add a skill",
        connectedSkills: "Skills currently connected to your account.",
        chooseSkill: "Choose a skill to add to your profile.",
        searchPlaceholder: "Search skills or categories",
        search: "Search",
        missingSkill: "Can't find a skill?",
        missingSkillText: "Suggest it for review. If approved, it will be added to the shared library.",
        skillName: "Skill name",
        category: "Category",
        categoryPlaceholder: "Technology, Arts, Languages...",
        sendSuggestion: "Send suggestion",
        yourMatches: "Your matches",
        matchesDescription: "Find people who can teach what you want to learn.",
        reviewInvitations: "Review requests to learn together.",
        received: "Received",
        sent: "Sent",
        yourChats: "Your chats",
        chatsDescription: "Talk with people who accepted your invitation.",
        conversations: "Conversations",
        selectConversation: "Select a conversation",
        messagesHere: "Your messages will appear here.",
        chooseChat: "Choose a chat to view messages.",
        writeMessage: "Write a message...",
        send: "Send",
        loading: "Loading...",
        loadingSkills: "Loading skills...",
        noSkills: "You have not added any skills yet.",
        remove: "Remove",
        removeConfirm: "Remove this skill from your profile?",
        removed: "Skill removed.",
        noSkillsFound: "No skills found. You can suggest one below.",
        wantTo: "I want to",
        teach: "Teach",
        learn: "Learn",
        level: "My level",
        beginner: "Beginner",
        intermediate: "Intermediate",
        advanced: "Advanced",
        add: "Add",
        skillAdded: "Skill added to your profile.",
        suggestionSent: "Suggestion sent for review.",
        noSuggestions: "There are no pending suggestions.",
        approve: "Approve",
        reject: "Reject",
        approved: "Skill approved and added to the library.",
        rejected: "Suggestion rejected.",
        findingPeople: "Finding people for you...",
        noMatches: "No matches found yet. Add skills to your profile or check your profile visibility.",
        matchScore: "Match score",
        opportunities: "Opportunities",
        matchingSkills: "Matching skills",
        invite: "Invite to exchange skills",
        invitePrompt: "Write a short invitation for",
        optional: "(optional)",
        noUserId: "Could not find this user's ID.",
        invitationSent: "Invitation sent successfully.",
        loadingReceived: "Loading received invitations...",
        loadingSent: "Loading sent invitations...",
        noReceived: "No received invitations.",
        noSent: "You have not sent any invitations.",
        noMessage: "No message included.",
        status: "Status",
        accept: "Accept",
        decline: "Decline",
        accepted: "Invitation accepted. Your chat is ready.",
        declined: "Invitation declined.",
        loadingChats: "Loading chats...",
        noChats: "No chats yet. Accept an invitation to start one.",
        startConversation: "Start your conversation",
        privateConversation: "Private conversation",
        noMessages: "No messages yet. Start the conversation!",
        you: "You",
        loginAgain: "Please log in again to continue.",
        loggingIn: "Logging in...",
        creatingAccount: "Creating account...",
        accountCreated: "Account created. You can log in now.",
        error: "Something went wrong.",
        categoryLabel: "Category",
        noPending: "There are no pending suggestions."
    },

    ar: {
        language: "English",
        theme: "تغيير المظهر",
        light: "الوضع الفاتح",
        dark: "الوضع الداكن",
        logout: "تسجيل الخروج",
        login: "تسجيل الدخول",
        createAccount: "إنشاء حساب",
        username: "اسم المستخدم",
        displayName: "الاسم المعروض",
        email: "البريد الإلكتروني",
        password: "كلمة المرور",
        usernameEmail: "اسم المستخدم أو البريد الإلكتروني",
        learnTogether: "نتعلم معًا",
        heroTitle: "شارك ما تعرفه.<br>وتعلم شيئًا جديدًا.",
        heroDescription: "يساعدك MasterySwap في العثور على مهارات يمكنك تعليمها ومهارات ترغب في تعلمها.",
        grow: "طريقة بسيطة للتطور",
        featureTitle: "تعلم المزيد من خلال مشاركة معرفتك.",
        featureDescription: "مساحة للتواصل وتبادل المعرفة والتطور مع الآخرين.",
        feature1: "اعثر على أشخاص يشاركونك اهتماماتك",
        feature1Text: "اكتشف أعضاء يمكنهم تعليمك المهارات التي ترغب في تعلمها.",
        feature2: "شارك معرفتك",
        feature2Text: "أضف المهارات التي تستطيع تعليمها وتواصل مع من يرغب في تعلمها.",
        feature3: "تعلم مع الآخرين",
        feature3Text: "استخدم المطابقات والمحادثات الخاصة لبدء التعلم مع الأعضاء الآخرين.",
        yourSpace: "مساحتك",
        welcome: "مرحبًا",
        manageSkills: "أدر مهاراتك واكتشف أشياء جديدة لتتعلمها.",
        overview: "نظرة عامة",
        mySkills: "مهاراتي",
        library: "مكتبة المهارات",
        matches: "المطابقات",
        invitations: "الدعوات",
        chats: "المحادثات",
        profileSkills: "المهارات في ملفك الشخصي",
        gettingStarted: "البداية",
        gettingStartedText: "أضف مهارة تستطيع تعليمها أو مهارة ترغب في تعلمها أو كليهما. ويمكنك أيضًا اقتراح مهارة غير موجودة في المكتبة.",
        browseSkills: "تصفح المهارات",
        findMatches: "ابحث عن مطابقات",
        adminPanel: "لوحة الإدارة",
        adminDescription: "راجع اقتراحات المهارات المقدمة من المستخدمين.",
        refresh: "تحديث",
        loadingSuggestions: "جارٍ تحميل الاقتراحات...",
        addSkill: "إضافة مهارة",
        connectedSkills: "المهارات المرتبطة بحسابك حاليًا.",
        chooseSkill: "اختر مهارة لإضافتها إلى ملفك الشخصي.",
        searchPlaceholder: "ابحث عن مهارات أو تصنيفات",
        search: "بحث",
        missingSkill: "لم تجد المهارة التي تبحث عنها؟",
        missingSkillText: "اقترحها للمراجعة. إذا تمت الموافقة عليها، فستضاف إلى المكتبة المشتركة.",
        skillName: "اسم المهارة",
        category: "التصنيف",
        categoryPlaceholder: "التقنية، الفنون، اللغات...",
        sendSuggestion: "إرسال الاقتراح",
        yourMatches: "المطابقات الخاصة بك",
        matchesDescription: "اعثر على أشخاص يمكنهم تعليمك ما ترغب في تعلمه.",
        reviewInvitations: "راجع طلبات التعلم مع الآخرين.",
        received: "الواردة",
        sent: "المرسلة",
        yourChats: "محادثاتك",
        chatsDescription: "تحدث مع الأشخاص الذين قبلوا دعوتك.",
        conversations: "المحادثات",
        selectConversation: "اختر محادثة",
        messagesHere: "ستظهر رسائلك هنا.",
        chooseChat: "اختر محادثة لعرض الرسائل.",
        writeMessage: "اكتب رسالة...",
        send: "إرسال",
        loading: "جارٍ التحميل...",
        loadingSkills: "جارٍ تحميل المهارات...",
        noSkills: "لم تضف أي مهارات حتى الآن.",
        remove: "إزالة",
        removeConfirm: "هل تريد إزالة هذه المهارة من ملفك الشخصي؟",
        removed: "تمت إزالة المهارة.",
        noSkillsFound: "لم يتم العثور على مهارات. يمكنك اقتراح مهارة بالأسفل.",
        wantTo: "أريد أن",
        teach: "أعلّم",
        learn: "أتعلم",
        level: "مستواي",
        beginner: "مبتدئ",
        intermediate: "متوسط",
        advanced: "متقدم",
        add: "إضافة",
        skillAdded: "تمت إضافة المهارة إلى ملفك الشخصي.",
        suggestionSent: "تم إرسال الاقتراح للمراجعة.",
        noSuggestions: "لا توجد اقتراحات معلقة.",
        approve: "موافقة",
        reject: "رفض",
        approved: "تمت الموافقة على المهارة وإضافتها إلى المكتبة.",
        rejected: "تم رفض الاقتراح.",
        findingPeople: "جارٍ البحث عن أشخاص مناسبين لك...",
        noMatches: "لم يتم العثور على مطابقات حتى الآن. أضف مهارات إلى ملفك أو تحقق من إعدادات ظهور ملفك.",
        matchScore: "درجة التطابق",
        opportunities: "الفرص",
        matchingSkills: "المهارات المتطابقة",
        invite: "دعوة لتبادل المهارات",
        invitePrompt: "اكتب دعوة قصيرة إلى",
        optional: "(اختياري)",
        noUserId: "تعذر العثور على رقم المستخدم.",
        invitationSent: "تم إرسال الدعوة بنجاح.",
        loadingReceived: "جارٍ تحميل الدعوات الواردة...",
        loadingSent: "جارٍ تحميل الدعوات المرسلة...",
        noReceived: "لا توجد دعوات واردة.",
        noSent: "لم ترسل أي دعوات حتى الآن.",
        noMessage: "لا توجد رسالة مرفقة.",
        status: "الحالة",
        accept: "قبول",
        decline: "رفض",
        accepted: "تم قبول الدعوة. محادثتك جاهزة.",
        declined: "تم رفض الدعوة.",
        loadingChats: "جارٍ تحميل المحادثات...",
        noChats: "لا توجد محادثات حتى الآن. اقبل دعوة لبدء محادثة.",
        startConversation: "ابدأ محادثتك",
        privateConversation: "محادثة خاصة",
        noMessages: "لا توجد رسائل حتى الآن. ابدأ المحادثة!",
        you: "أنت",
        loginAgain: "يرجى تسجيل الدخول مرة أخرى للمتابعة.",
        loggingIn: "جارٍ تسجيل الدخول...",
        creatingAccount: "جارٍ إنشاء الحساب...",
        accountCreated: "تم إنشاء الحساب. يمكنك تسجيل الدخول الآن.",
        error: "حدث خطأ ما.",
        categoryLabel: "التصنيف",
        noPending: "لا توجد اقتراحات معلقة."
    }
};

function t(key) {
    return translations[language][key] || translations.en[key] || key;
}

// language setup

function setText(selector, key) {
    const element = document.querySelector(selector);
    if (element) element.textContent = t(key);
}

function translateStatic() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.body.dir = language === "ar" ? "rtl" : "ltr";

    document.getElementById("languageButton").textContent = t("language");
    document.getElementById("themeButton").textContent = t("theme");
    document.getElementById("logoutButton").textContent = t("logout");

    document.title = "MasterySwap";

    setText("#loginTab", "login");
    setText("#registerTab", "createAccount");

    const labels = {
        loginName: "usernameEmail",
        loginPassword: "password",
        regUsername: "username",
        regDisplay: "displayName",
        regEmail: "email",
        regPassword: "password",
        suggestName: "skillName",
        suggestCategory: "category"
    };

    Object.entries(labels).forEach(([id, key]) => {
        const label = document.querySelector(`label[for="${id}"]`);
        if (label) label.textContent = t(key);
    });

    setText("#loginForm button", "login");
    setText("#registerForm button", "createAccount");

    document.querySelector(".intro .eyebrow").textContent = t("learnTogether");
    document.querySelector(".intro h1").innerHTML = t("heroTitle");
    document.querySelector(".intro .muted").textContent = t("heroDescription");

    const featureHeading = document.querySelector(".features-heading");
    featureHeading.querySelector(".eyebrow").textContent = t("grow");
    featureHeading.querySelector("h2").textContent = t("featureTitle");
    featureHeading.querySelector(".muted").textContent = t("featureDescription");

    const featureCards = document.querySelectorAll(".feature-card");
    const featureKeys = [
        ["feature1", "feature1Text"],
        ["feature2", "feature2Text"],
        ["feature3", "feature3Text"]
    ];

    featureCards.forEach((card, index) => {
        card.querySelector("h3").textContent = t(featureKeys[index][0]);
        card.querySelector("p").textContent = t(featureKeys[index][1]);
    });

    document.querySelector(".welcome-row .eyebrow").textContent = t("yourSpace");
    document.querySelector(".welcome-row .muted").textContent = t("manageSkills");

    const navKeys = {
        overview: "overview",
        skills: "mySkills",
        library: "library",
        matches: "matches",
        invitations: "invitations",
        chats: "chats"
    };

    document.querySelectorAll(".nav-button").forEach(button => {
        button.textContent = t(navKeys[button.dataset.page]);
    });

    setText(".stat-card .muted", "profileSkills");
    setText("#overviewPage article h2", "gettingStarted");

    const overviewText = document.querySelector("#overviewPage article .muted");
    if (overviewText) overviewText.textContent = t("gettingStartedText");

    document.querySelector('[data-go="library"]').textContent = t("browseSkills");
    document.querySelector('[data-go="matches"]').textContent = t("findMatches");

    setText("#adminPanel h2", "adminPanel");
    setText("#adminPanel .muted", "adminDescription");
    setText("#refreshSuggestions", "refresh");

    setText("#skillsPage h2", "mySkills");
    setText("#skillsPage .muted", "connectedSkills");
    document.querySelector('#skillsPage [data-go="library"]').textContent = t("addSkill");

    setText("#libraryPage h2", "library");
    setText("#libraryPage .section-heading .muted", "chooseSkill");
    document.getElementById("skillSearch").placeholder = t("searchPlaceholder");
    setText("#searchButton", "search");

    setText(".suggestion-panel h3", "missingSkill");
    setText(".suggestion-panel .muted", "missingSkillText");
    setText('label[for="suggestName"]', "skillName");
    setText('label[for="suggestCategory"]', "category");
    document.getElementById("suggestCategory").placeholder = t("categoryPlaceholder");
    setText("#suggestForm button", "sendSuggestion");

    setText("#matchesPage h2", "yourMatches");
    setText("#matchesPage .muted", "matchesDescription");
    setText("#refreshMatches", "refresh");

    setText("#invitationsPage h2", "invitations");
    setText("#invitationsPage .section-heading .muted", "reviewInvitations");
    setText("#refreshInvitations", "refresh");
    setText("#incomingInvitations + * h3", "sent");
    setText("#invitationsPage .panel h3", "received");

    setText("#chatsPage h2", "yourChats");
    setText("#chatsPage .section-heading .muted", "chatsDescription");
    setText("#refreshChats", "refresh");
    setText(".chat-list-panel h3", "conversations");
    setText("#chatHeader h3", "selectConversation");
    setText("#chatHeader .muted", "messagesHere");
    document.getElementById("chatInput").placeholder = t("writeMessage");
    setText("#sendChatButton", "send");
}

function changeLanguage() {
    language = language === "en" ? "ar" : "en";
    localStorage.setItem("masteryswap_language", language);

    translateStatic();

    if (currentUser) {
        document.getElementById("welcomeTitle").textContent =
            `${t("welcome")}، ${currentUser.username}`;

        loadMySkills();

        const activePage = document.querySelector(".nav-button.active");
        if (activePage) openPage(activePage.dataset.page);
    }
}

document.getElementById("languageButton").addEventListener("click", changeLanguage);

// messages and helpers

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

    if (token) headers.Authorization = `Bearer ${token}`;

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
        if (response.status === 401) signOut(false);
        throw new Error(data.detail || t("error"));
    }

    return data;
}

// login and app views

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
        `${t("welcome")}، ${currentUser.username}`;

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
    showMessage(authMessage, t("loginAgain"));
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

document.getElementById("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    showMessage(authMessage, t("loggingIn"));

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

document.getElementById("registerForm").addEventListener("submit", async event => {
    event.preventDefault();
    showMessage(authMessage, t("creatingAccount"));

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
        showMessage(authMessage, t("accountCreated"));
    } catch (error) {
        showMessage(authMessage, error.message, true);
    }
});

// my skills

async function loadMySkills() {
    if (!currentUser) return;

    try {
        const result = await apiRequest(`/users/${currentUser.user_id}/skills`);
        const skills = result.skills || [];

        document.getElementById("skillCount").textContent = skills.length;

        const container = document.getElementById("mySkills");
        container.replaceChildren();

        if (!skills.length) {
            container.append(makeEmptyMessage(t("noSkills")));
            return;
        }

        skills.forEach(skill => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");
            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = skill.name;

            const meta = document.createElement("div");
            meta.className = "skill-meta";

            const type = skill.skill_type === "teach" ? t("teach") : t("learn");
            const level = t(skill.level) || skill.level;

            meta.textContent = `${skill.category} · ${type} · ${level}`;
            info.append(name, meta);

            const remove = document.createElement("button");
            remove.className = "secondary-button";
            remove.type = "button";
            remove.textContent = t("remove");
            remove.addEventListener("click", () => removeSkill(skill.user_skill_id));

            item.append(info, remove);
            container.append(item);
        });
    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

async function removeSkill(userSkillId) {
    if (!currentUser || !confirm(t("removeConfirm"))) return;

    try {
        await apiRequest(
            `/users/${currentUser.user_id}/skills/${userSkillId}`,
            { method: "DELETE" }
        );

        showMessage(appMessage, t("removed"));
        loadMySkills();
    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// skill library

async function loadLibrary(search = "") {
    const container = document.getElementById("skillLibrary");
    container.replaceChildren();
    container.append(makeEmptyMessage(t("loadingSkills")));

    try {
        const result = await apiRequest(`/skills?search=${encodeURIComponent(search)}`);
        container.replaceChildren();

        if (!result.skills || !result.skills.length) {
            container.append(makeEmptyMessage(t("noSkillsFound")));
            return;
        }

        result.skills.forEach(skill => {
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
            typeLabel.textContent = t("wantTo");

            const type = document.createElement("select");
            type.setAttribute("aria-label", t("wantTo"));
            type.innerHTML = `
                <option value="teach">${t("teach")}</option>
                <option value="learn">${t("learn")}</option>
            `;

            typeGroup.append(typeLabel, type);

            const levelGroup = document.createElement("div");
            levelGroup.className = "select-group";

            const levelLabel = document.createElement("label");
            levelLabel.textContent = t("level");

            const level = document.createElement("select");
            level.setAttribute("aria-label", t("level"));
            level.innerHTML = `
                <option value="beginner">${t("beginner")}</option>
                <option value="intermediate">${t("intermediate")}</option>
                <option value="advanced">${t("advanced")}</option>
            `;

            levelGroup.append(levelLabel, level);

            const add = document.createElement("button");
            add.className = "primary-button add-skill-button";
            add.type = "button";
            add.textContent = t("add");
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

async function addSkill(skillId, skillType, level) {
    if (!currentUser) return;

    try {
        await apiRequest(`/users/${currentUser.user_id}/skills`, {
            method: "POST",
            body: JSON.stringify({
                skill_id: skillId,
                skill_type: skillType,
                level
            })
        });

        showMessage(appMessage, t("skillAdded"));
        loadMySkills();
    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// suggest a skill

document.getElementById("suggestForm").addEventListener("submit", async event => {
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
        showMessage(appMessage, t("suggestionSent"));
    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
});

// admin suggestions

async function loadSuggestions() {
    if (!currentUser || !currentUser.is_admin) return;

    const container = document.getElementById("adminSuggestions");
    container.replaceChildren();
    container.append(makeEmptyMessage(t("loadingSuggestions")));

    showMessage(document.getElementById("adminMessage"), "");

    try {
        const result = await apiRequest("/admin/skill-suggestions");
        container.replaceChildren();

        if (!result.suggestions || result.suggestions.length === 0) {
            container.append(makeEmptyMessage(t("noSuggestions")));
            return;
        }

        result.suggestions.forEach(suggestion => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = suggestion.name;

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent = `${t("categoryLabel")}: ${suggestion.category}`;

            info.append(name, meta);

            const actions = document.createElement("div");
            actions.className = "actions";

            const approve = document.createElement("button");
            approve.className = "primary-button";
            approve.type = "button";
            approve.textContent = t("approve");

            const reject = document.createElement("button");
            reject.className = "secondary-button";
            reject.type = "button";
            reject.textContent = t("reject");

            approve.addEventListener("click", () => {
                reviewSuggestion(suggestion.suggestion_id, "approve", approve, reject);
            });

            reject.addEventListener("click", () => {
                reviewSuggestion(suggestion.suggestion_id, "reject", approve, reject);
            });

            actions.append(approve, reject);
            item.append(info, actions);
            container.append(item);
        });
    } catch (error) {
        container.replaceChildren();
        showMessage(document.getElementById("adminMessage"), error.message, true);
    }
}

async function reviewSuggestion(id, action, approveButton, rejectButton) {
    approveButton.disabled = true;
    rejectButton.disabled = true;

    try {
        await apiRequest(`/admin/skill-suggestions/${id}/${action}`, {
            method: "POST"
        });

        showMessage(
            document.getElementById("adminMessage"),
            action === "approve" ? t("approved") : t("rejected")
        );

        await loadSuggestions();
    } catch (error) {
        showMessage(document.getElementById("adminMessage"), error.message, true);
        approveButton.disabled = false;
        rejectButton.disabled = false;
    }
}

// matches

async function loadMatches() {
    if (!currentUser) return;

    const container = document.getElementById("matchesList");
    const message = document.getElementById("matchesMessage");

    container.replaceChildren();
    container.append(makeEmptyMessage(t("findingPeople")));
    showMessage(message, "");

    try {
        const result = await apiRequest("/matches");
        container.replaceChildren();

        if (!result.matches || result.matches.length === 0) {
            container.append(makeEmptyMessage(t("noMatches")));
            return;
        }

        result.matches.forEach(match => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent = match.display_name || match.username || "MasterySwap user";

            const username = document.createElement("div");
            username.className = "skill-meta";
            username.textContent = `@${match.username || "user"}`;

            const score = document.createElement("div");
            score.className = "skill-meta";
            score.textContent =
                `${t("matchScore")}: ${match.score ?? 0} · ${t("opportunities")}: ${match.opportunities ?? 0}`;

            info.append(name, username, score);

            if (match.bio) {
                const bio = document.createElement("p");
                bio.className = "muted";
                bio.textContent = match.bio;
                info.append(bio);
            }

            if (match.reasons && match.reasons.length) {
                const reasons = document.createElement("p");
                reasons.className = "skill-meta";
                reasons.textContent = match.reasons.join(" ");
                info.append(reasons);
            }

            if (match.matched_skills && match.matched_skills.length) {
                const skills = document.createElement("p");
                skills.className = "skill-meta";
                skills.textContent = `${t("matchingSkills")}: ` +
                    match.matched_skills.map(skill => {
                        if (typeof skill === "string") return skill;
                        return skill.name || skill.skill_name || "Skill";
                    }).join(", ");
                info.append(skills);
            }

            const invite = document.createElement("button");
            invite.className = "primary-button";
            invite.type = "button";
            invite.textContent = t("invite");

            invite.addEventListener("click", () => {
                const recipientId = match.user_id ?? match.candidate_id ?? match.id;

                if (!recipientId) {
                    showMessage(message, t("noUserId"), true);
                    return;
                }

                sendInvitation(recipientId, match.username, invite);
            });

            item.append(info, invite);
            container.append(item);
        });
    } catch (error) {
        container.replaceChildren(makeEmptyMessage(error.message));
        showMessage(message, error.message, true);
    }
}

// invitations

async function sendInvitation(recipientId, username, button) {
    const message = prompt(
        `${t("invitePrompt")} ${username || "this user"} ${t("optional")}:`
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

        showMessage(appMessage, t("invitationSent"));
    } catch (error) {
        showMessage(appMessage, error.message, true);
    } finally {
        button.disabled = false;
    }
}

async function loadInvitations() {
    if (!currentUser) return;

    const incoming = document.getElementById("incomingInvitations");
    const outgoing = document.getElementById("outgoingInvitations");

    incoming.replaceChildren(makeEmptyMessage(t("loadingReceived")));
    outgoing.replaceChildren(makeEmptyMessage(t("loadingSent")));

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
            incoming.append(makeEmptyMessage(t("noReceived")));
        }

        if (!sent.length) {
            outgoing.append(makeEmptyMessage(t("noSent")));
        }

        received.forEach(invitation => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                invitation.other_display_name || invitation.other_username || "MasterySwap user";

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent = `@${invitation.other_username || "user"} · ${invitation.status}`;

            const note = document.createElement("p");
            note.className = "muted";
            note.textContent = invitation.message || t("noMessage");

            info.append(name, meta, note);

            const actions = document.createElement("div");
            actions.className = "actions";

            if (invitation.status === "pending") {
                const accept = document.createElement("button");
                accept.className = "primary-button";
                accept.type = "button";
                accept.textContent = t("accept");

                const decline = document.createElement("button");
                decline.className = "secondary-button";
                decline.type = "button";
                decline.textContent = t("decline");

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

        sent.forEach(invitation => {
            const item = document.createElement("div");
            item.className = "skill-item";

            const info = document.createElement("div");

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                invitation.other_display_name || invitation.other_username || "MasterySwap user";

            const meta = document.createElement("div");
            meta.className = "skill-meta";
            meta.textContent =
                `@${invitation.other_username || "user"} · ${t("status")}: ${invitation.status}`;

            const note = document.createElement("p");
            note.className = "muted";
            note.textContent = invitation.message || t("noMessage");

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

async function respondToInvitation(invitationId, action) {
    try {
        const result = await apiRequest(`/invitations/${invitationId}/${action}`, {
            method: "POST"
        });

        if (action === "accept") {
            showMessage(appMessage, t("accepted"));
            selectedConversationId = result.conversation_id;
            openPage("chats");
        } else {
            showMessage(appMessage, t("declined"));
            loadInvitations();
        }
    } catch (error) {
        showMessage(appMessage, error.message, true);
    }
}

// chats

async function loadChats() {
    if (!currentUser) return;

    const container = document.getElementById("chatList");
    container.replaceChildren(makeEmptyMessage(t("loadingChats")));

    try {
        const result = await apiRequest("/chats");
        const chats = result.chats || [];

        container.replaceChildren();

        if (!chats.length) {
            container.append(makeEmptyMessage(t("noChats")));
            return;
        }

        chats.forEach(chat => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "chat-list-item";

            const name = document.createElement("div");
            name.className = "skill-name";
            name.textContent =
                chat.other_display_name || chat.other_username || "MasterySwap user";

            const lastMessage = document.createElement("div");
            lastMessage.className = "skill-meta";
            lastMessage.textContent = chat.last_message || t("startConversation");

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
            const selected = chats.find(chat =>
                Number(chat.conversation_id) === Number(selectedConversationId)
            );

            if (selected) {
                selectedChatName =
                    selected.other_display_name || selected.other_username || "Chat";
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
    subtitle.textContent = t("privateConversation");

    header.append(title, subtitle);

    loadChats();
    loadChatMessages();
}

function showEmptyChat() {
    const header = document.getElementById("chatHeader");
    header.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = t("selectConversation");

    const subtitle = document.createElement("p");
    subtitle.className = "muted";
    subtitle.textContent = t("messagesHere");

    header.append(title, subtitle);

    document.getElementById("chatMessages").replaceChildren(
        makeEmptyMessage(t("chooseChat"))
    );

    document.getElementById("chatInput").disabled = true;
    document.getElementById("sendChatButton").disabled = true;
}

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
            container.append(makeEmptyMessage(t("noMessages")));
            return;
        }

        messages.forEach(message => {
            const item = document.createElement("div");
            item.className = "chat-message";

            const mine =
                Number(message.sender_id) === Number(currentUser.user_id);

            item.classList.add(mine ? "my-message" : "other-message");

            const sender = document.createElement("div");
            sender.className = "chat-sender";
            sender.textContent = mine ? t("you") : message.username;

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

// send message

document.getElementById("chatForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedConversationId) return;

    const input = document.getElementById("chatInput");
    const message = input.value.trim();

    if (!message) return;

    const sendButton = document.getElementById("sendChatButton");
    sendButton.disabled = true;

    try {
        await apiRequest(`/chats/${selectedConversationId}/messages`, {
            method: "POST",
            body: JSON.stringify({ message })
        });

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

document.getElementById("refreshSuggestions").addEventListener("click", loadSuggestions);
document.getElementById("refreshMatches").addEventListener("click", loadMatches);
document.getElementById("refreshInvitations").addEventListener("click", loadInvitations);
document.getElementById("refreshChats").addEventListener("click", loadChats);

// search

document.getElementById("searchButton").addEventListener("click", () => {
    loadLibrary(document.getElementById("skillSearch").value.trim());
});

document.getElementById("skillSearch").addEventListener("keydown", event => {
    if (event.key === "Enter") loadLibrary(event.target.value.trim());
});

// navigation

document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => openPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => openPage(button.dataset.go));
});

function openPage(page) {
    document.querySelectorAll(".content-page").forEach(section => {
        section.classList.add("hidden");
    });

    const target = document.getElementById(`${page}Page`);
    if (!target) return;

    target.classList.remove("hidden");

    document.querySelectorAll(".nav-button").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    if (page === "library") {
        loadLibrary(document.getElementById("skillSearch").value.trim());
    }

    if (page === "skills") loadMySkills();
    if (page === "matches") loadMatches();
    if (page === "invitations") loadInvitations();
    if (page === "chats") loadChats();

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

document.getElementById("brandHome").addEventListener("click", event => {
    event.preventDefault();
    if (currentUser) openPage("overview");
});

// theme switch

document.getElementById("themeButton").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    localStorage.setItem("masteryswap_theme", dark ? "dark" : "light");
});

if (localStorage.getItem("masteryswap_theme") === "dark") {
    document.body.classList.add("dark");
}

// start

translateStatic();
loadUserFromToken();
