/* ==========================================
   ACCESSLEARN - LOGIN-DRIVEN ACCESSIBILITY & TOOLS
========================================== */

let studySessionCount = 0;
let studySeconds = 0;
let dailyGoalMinutes = 30;
let studyTimer = null;
let fontSize = 18;
let speechRate = 0.9;
let currentMode = "standard";
let currentLines = [];
let focusIndex = 0;
let isSpeakingActive = false;
let availableVoices = [];
let autoGuidePending = false;

let NEED_LABELS = {
    dyslexia: "Dyslexia-Friendly Mode",
    lowvision: "Low-Vision Mode",
    tts: "Audio-First (Text-to-Speech)",
    contrast: "High-Contrast Mode",
    focus: "Calm Focus Mode",
    standard: "Standard Mode"
};

function getSavedUser() {
    try {
        let raw = localStorage.getItem("accesslearn_user");
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function isVoiceMuted() {
    try {
        return localStorage.getItem("accesslearn_voice_muted") === "true";
    } catch (e) {
        return false;
    }
}

function setVoiceMuted(muted) {
    try {
        localStorage.setItem("accesslearn_voice_muted", muted ? "true" : "false");
    } catch (e) {
        // Ignore storage errors
    }

    let muteBtn = document.getElementById("voiceMuteBtn");
    if (muteBtn) {
        muteBtn.textContent = muted ? "🔇 Voice: OFF" : "🔊 Voice: ON";
        muteBtn.classList.toggle("muted", muted);
    }

    if (muted) {
        stopReading();
    }
}

function toggleVoiceMute() {
    setVoiceMuted(!isVoiceMuted());
}

function isOnLoginPage() {
    return window.location.pathname.toLowerCase().endsWith("login.html");
}

// Redirect to login.html BEFORE showing landing page or inner pages if no user profile exists
(function enforceLoginGate() {
    if (!isOnLoginPage() && !getSavedUser()) {
        window.location.replace("login.html");
    }
})();

function initPage() {
    loadVoices();
    if ("speechSynthesis" in window) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    if (isOnLoginPage()) {
        prefillLoginForm();
        return;
    }

    let user = getSavedUser();
    if (!user) return;

    applyUserProfileAcrossSite(user);
    injectNavbarUserControls(user);
    personalizeHomePage(user);
    loadSavedProgress();
    applyWorkspaceForUserAndURL(user);
    personalizeMyLearning(user);

    if (user.need === "tts") {
        injectAudioGuideBar(user);
        if (!isVoiceMuted()) {
            triggerAutoAudioInstructions(user);
        }
    }
}

document.addEventListener("DOMContentLoaded", initPage);

// Global keyboard shortcuts
document.addEventListener("keydown", function(e) {
    if (e.key === "Escape") {
        stopReading();
        return;
    }

    let tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
    }

    if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        readCurrentPage();
    } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        stopReading();
    } else if (!isOnLoginPage()) {
        if (e.key === "1") window.location.href = "index.html";
        else if (e.key === "2") window.location.href = "features.html";
        else if (e.key === "3") window.location.href = "dashboard.html";
        else if (e.key === "4") window.location.href = "workspace.html";
        else if (e.key === "5") window.location.href = "my-learning.html";
    }
});

/* ==========================================
   LOGIN PAGE LOGIC
========================================== */

function prefillLoginForm() {
    let user = getSavedUser();
    if (!user) return;

    let nameInput = document.getElementById("loginName");
    let emailInput = document.getElementById("loginEmail");
    if (nameInput && user.name) nameInput.value = user.name;
    if (emailInput && user.email) emailInput.value = user.email;

    if (user.need) {
        let radio = document.querySelector('input[name="userNeed"][value="' + user.need + '"]');
        if (radio) radio.checked = true;
    }
}

function announceSelectedNeed(need) {
    if (need === "tts") {
        setVoiceMuted(false);
        speakLineList([
            "Audio mode selected. Enter your name and press Enter to enter AccessLearn. Instructions will play automatically after you log in."
        ], false);
    }
}

function handleLoginSubmit(event) {
    event.preventDefault();

    let name = document.getElementById("loginName").value.trim();
    let email = document.getElementById("loginEmail").value.trim();
    let chosen = document.querySelector('input[name="userNeed"]:checked');

    if (!name || !chosen) {
        alert("Please enter your name and select your learning need.");
        return;
    }

    let user = {
        name: name,
        email: email,
        need: chosen.value
    };

    try {
        localStorage.setItem("accesslearn_user", JSON.stringify(user));
        if (chosen.value === "tts") {
            localStorage.setItem("accesslearn_voice_muted", "false");
        }
    } catch (e) {
        // Ignore storage errors
    }

    stopReading();
    window.location.href = "index.html";
}

function logoutToLogin() {
    stopReading();
    try {
        localStorage.removeItem("accesslearn_user");
    } catch (e) {
        // Ignore storage errors
    }
    window.location.href = "login.html";
}

function toggleLoginContrast() {
    document.body.classList.toggle("site-contrast");
}

function readLoginInstructions() {
    setVoiceMuted(false);
    let lines = [
        "Welcome to AccessLearn.",
        "Enter your name, and choose the learning or accessibility difficulty you have.",
        "Option 1: Dyslexia or Reading Difficulty.",
        "Option 2: Low Vision or Weak Eyesight.",
        "Option 3: Blind or Prefer Audio Text-to-Speech.",
        "Option 4: Light Sensitivity or Contrast Need.",
        "Option 5: ADHD or Focus Difficulty.",
        "Option 6: No Specific Difficulty.",
        "Then press Enter AccessLearn to start."
    ];
    speakLineList(lines, false);
}

/* ==========================================
   AUTOMATIC AUDIO GUIDE FOR BLIND / TTS USERS
========================================== */

function getPageNameForAudio() {
    let path = window.location.pathname.toLowerCase();
    if (path.endsWith("features.html")) return "Features";
    if (path.endsWith("dashboard.html")) return "Dashboard";
    if (path.endsWith("workspace.html")) return "Workspace";
    if (path.endsWith("my-learning.html")) return "My Learning";
    return "Home";
}

function getAutoInstructionsForPage(user) {
    let page = getPageNameForAudio();
    let base = [
        "Welcome " + user.name + ". You are on the " + page + " page.",
        "Press R to read this page aloud. Press S or Escape anytime to turn off the voice.",
        "Press 1 for Home, 2 for Features, 3 for Dashboard, 4 for Workspace, or 5 for My Learning."
    ];

    if (page === "Workspace") {
        base.push("In Workspace, you can upload a text file, paste notes, or use the Study Assistant.");
    } else if (page === "Dashboard") {
        base.push("On Dashboard, you can review your study sessions, minutes, and daily goal.");
    } else if (page === "My Learning") {
        base.push("On My Learning, pick a subject and learning preference to get your study plan.");
    }

    return base;
}

function injectAudioGuideBar(user) {
    let navbar = document.querySelector(".navbar");
    if (!navbar || document.getElementById("audioGuideBar")) return;

    let bar = document.createElement("div");
    bar.id = "audioGuideBar";
    bar.className = "audio-guide-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Audio Navigation Shortcuts");

    let text = document.createElement("span");
    text.textContent = "🔊 Audio Guide Active (" + user.name + "): R = Read Page | S or Esc = Stop Voice | 1–5 = Switch Pages";
    bar.appendChild(text);

    let actions = document.createElement("div");
    actions.className = "audio-guide-actions";

    let replayBtn = document.createElement("button");
    replayBtn.type = "button";
    replayBtn.className = "nav-pill-btn";
    replayBtn.textContent = "🔊 Repeat Instructions";
    replayBtn.onclick = function() {
        setVoiceMuted(false);
        speakLineList(getAutoInstructionsForPage(user), false);
    };

    let offBtn = document.createElement("button");
    offBtn.type = "button";
    offBtn.className = "nav-pill-btn";
    offBtn.textContent = "🔇 Turn Off Voice";
    offBtn.onclick = function() {
        setVoiceMuted(true);
    };

    actions.appendChild(replayBtn);
    actions.appendChild(offBtn);
    bar.appendChild(actions);

    navbar.insertAdjacentElement("afterend", bar);
}

function triggerAutoAudioInstructions(user) {
    let lines = getAutoInstructionsForPage(user);
    autoGuidePending = true;

    speakLineList(lines, false);

    function startOnFirstGesture() {
        if (!autoGuidePending || isVoiceMuted()) return;
        autoGuidePending = false;
        if (!window.speechSynthesis.speaking) {
            speakLineList(lines, false);
        }
        document.removeEventListener("keydown", startOnFirstGesture);
        document.removeEventListener("pointerdown", startOnFirstGesture);
    }

    setTimeout(function() {
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
            autoGuidePending = false;
        } else {
            document.addEventListener("keydown", startOnFirstGesture, { once: true });
            document.addEventListener("pointerdown", startOnFirstGesture, { once: true });
        }
    }, 350);
}

/* ==========================================
   RUN ENTIRE WEBSITE ACCORDING TO USER NEED
========================================== */

function applyUserProfileAcrossSite(user) {
    document.body.classList.remove("site-dyslexia", "site-lowvision", "site-contrast", "site-focus");

    if (user.need === "dyslexia") {
        document.body.classList.add("site-dyslexia");
    } else if (user.need === "lowvision") {
        document.body.classList.add("site-lowvision");
    } else if (user.need === "contrast") {
        document.body.classList.add("site-contrast");
    } else if (user.need === "focus") {
        document.body.classList.add("site-focus");
    }
}

function injectNavbarUserControls(user) {
    let navbar = document.querySelector(".navbar");
    if (!navbar || document.getElementById("navUserControls")) return;

    let wrap = document.createElement("div");
    wrap.id = "navUserControls";
    wrap.className = "nav-user-controls";

    let badge = document.createElement("span");
    badge.className = "nav-pill-btn";
    badge.textContent = "👤 " + user.name + " (" + (NEED_LABELS[user.need] || "Standard") + ")";
    wrap.appendChild(badge);

    let listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "nav-pill-btn";
    listenBtn.textContent = "🔊 Read Page";
    listenBtn.onclick = function() {
        setVoiceMuted(false);
        readCurrentPage();
    };
    wrap.appendChild(listenBtn);

    let stopBtn = document.createElement("button");
    stopBtn.type = "button";
    stopBtn.className = "nav-pill-btn";
    stopBtn.textContent = "🔇 Stop Voice";
    stopBtn.onclick = stopReading;
    wrap.appendChild(stopBtn);

    let muteBtn = document.createElement("button");
    muteBtn.type = "button";
    muteBtn.id = "voiceMuteBtn";
    muteBtn.className = "nav-pill-btn" + (isVoiceMuted() ? " muted" : "");
    muteBtn.textContent = isVoiceMuted() ? "🔇 Voice: OFF" : "🔊 Voice: ON";
    muteBtn.onclick = toggleVoiceMute;
    wrap.appendChild(muteBtn);

    let switchBtn = document.createElement("button");
    switchBtn.type = "button";
    switchBtn.className = "nav-pill-btn";
    switchBtn.textContent = "Switch Need / Logout";
    switchBtn.onclick = logoutToLogin;
    wrap.appendChild(switchBtn);

    navbar.appendChild(wrap);
}

function personalizeHomePage(user) {
    let tag = document.getElementById("welcomeTag");
    let heading = document.getElementById("welcomeHeading");
    let desc = document.getElementById("activeSetupDesc");

    if (tag) {
        tag.textContent = "WELCOME, " + user.name.toUpperCase() + " • " + (NEED_LABELS[user.need] || "STANDARD").toUpperCase();
    }

    if (heading) {
        heading.innerHTML = "Hi " + escapeHtml(user.name) + ",<br>Learn Your Way.";
    }

    if (desc) {
        let messages = {
            dyslexia: "Website is running in Dyslexia-Friendly view with warm cream paper & wider spacing.",
            lowvision: "Website is running in Low-Vision view with enlarged bold text across every page.",
            tts: "Audio-First mode is active. Instructions play automatically; press R to read any page or S to stop.",
            contrast: "Website is running in High-Contrast black & yellow mode across all pages.",
            focus: "Calm Focus setup is active. Open Workspace for line-by-line focus reading.",
            standard: "Standard view active. Every accessibility tool is ready whenever you need it."
        };
        desc.textContent = messages[user.need] || messages.standard;
    }
}

function escapeHtml(text) {
    let div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function personalizeMyLearning(user) {
    let learningSelect = document.getElementById("learningSelect");
    if (!learningSelect || learningSelect.value !== "") return;

    let map = {
        tts: "audio",
        dyslexia: "reading",
        lowvision: "visual",
        focus: "step"
    };

    if (map[user.need]) {
        learningSelect.value = map[user.need];
    }
}

function applyWorkspaceForUserAndURL(user) {
    let params = new URLSearchParams(window.location.search);
    let feature = params.get("feature");

    let targetFeature = feature;
    if (!targetFeature) {
        if (user.need === "dyslexia") targetFeature = "dyslexia";
        else if (user.need === "lowvision") targetFeature = "visual";
        else if (user.need === "contrast") targetFeature = "contrast";
        else if (user.need === "focus") targetFeature = "focus";
        else if (user.need === "tts") targetFeature = "tts";
    }

    if (!targetFeature) return;

    let banner = document.getElementById("featureBanner");
    let bannerText = document.getElementById("featureBannerText");

    let messages = {
        tts: "🔊 Audio Mode Active for " + user.name + " — Upload a file or click Read Aloud.",
        visual: "👁️ Low-Vision Mode Active for " + user.name + " — 28px bold text enabled.",
        dyslexia: "📖 Dyslexia Mode Active for " + user.name + " — Warm cream paper & reading ruler enabled.",
        focus: "🎯 Focus Mode Active for " + user.name + " — Step through one line at a time.",
        contrast: "🌓 High-Contrast Mode Active for " + user.name + " — Maximum readability enabled.",
        assistant: "🤖 Study Assistant Ready — Upload a file or paste notes below.",
        quiz: "📝 Interactive Quiz Ready — Upload a file or paste notes below, then click Interactive Quiz."
    };

    if (banner && bannerText && messages[targetFeature]) {
        bannerText.innerText = messages[targetFeature];
        banner.classList.add("visible");
    }

    if (targetFeature === "dyslexia") {
        setMode("dyslexia", document.getElementById("btnDyslexia"));
    } else if (targetFeature === "visual") {
        setMode("lowvision", document.getElementById("btnLowVision"));
    } else if (targetFeature === "focus") {
        setMode("focus", document.getElementById("btnFocus"));
    } else if (targetFeature === "contrast") {
        setMode("contrast", document.getElementById("btnContrast"));
    } else if (targetFeature === "assistant" || targetFeature === "quiz") {
        let assistantEl = document.getElementById("assistant");
        if (assistantEl) {
            assistantEl.scrollIntoView({ behavior: "smooth" });
        }
    }
}

/* ==========================================
   READ CURRENT PAGE ALOUD (ANY PAGE)
========================================== */

function readCurrentPage() {
    if (!("speechSynthesis" in window)) {
        alert("Text-to-Speech is not supported in this browser.");
        return;
    }

    setVoiceMuted(false);

    let elements = document.querySelectorAll("h1, h2, h3, p, .visual-option, .feature-module, .dashboard-card");
    let parts = [];
    elements.forEach(function(el) {
        if (el.closest(".navbar") || el.closest("footer") || el.closest(".audio-guide-bar")) return;
        let txt = el.innerText ? el.innerText.replace(/\s+/g, " ").trim() : "";
        if (txt && parts.indexOf(txt) === -1) {
            parts.push(txt);
        }
    });

    if (parts.length > 0) {
        speakLineList(parts, false);
    }
}

/* ==========================================
   PROGRESS STORAGE (DASHBOARD & WORKSPACE)
========================================== */

function loadSavedProgress() {
    try {
        let savedSessions = localStorage.getItem("accesslearn_sessions");
        let savedSeconds = localStorage.getItem("accesslearn_seconds");
        let savedGoal = localStorage.getItem("accesslearn_goal");

        if (savedSessions !== null) studySessionCount = Number(savedSessions);
        if (savedSeconds !== null) studySeconds = Number(savedSeconds);
        if (savedGoal !== null) dailyGoalMinutes = Number(savedGoal);
    } catch (e) {
        // Ignore storage errors
    }

    let sessionCountEl = document.getElementById("sessionCount");
    if (sessionCountEl) sessionCountEl.innerText = studySessionCount;

    let studyMinutesEl = document.getElementById("studyMinutes");
    if (studyMinutesEl) studyMinutesEl.innerText = Math.floor(studySeconds / 60) + " min";

    let goalInputEl = document.getElementById("goalInput");
    if (goalInputEl) goalInputEl.value = dailyGoalMinutes;

    updateGoalProgress();
}

function saveProgress() {
    try {
        localStorage.setItem("accesslearn_sessions", studySessionCount);
        localStorage.setItem("accesslearn_seconds", studySeconds);
        localStorage.setItem("accesslearn_goal", dailyGoalMinutes);
    } catch (e) {
        // Ignore storage errors
    }
}

/* ==========================================
   VOICES & SPEECH ENGINE
========================================== */

function loadVoices() {
    if (!("speechSynthesis" in window)) return;

    availableVoices = window.speechSynthesis.getVoices() || [];
    let voiceSelect = document.getElementById("voiceSelect");
    if (!voiceSelect || availableVoices.length === 0) return;

    let previous = voiceSelect.value;
    voiceSelect.innerHTML = "";

    let defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = "Auto (Best English Voice)";
    voiceSelect.appendChild(defaultOpt);

    availableVoices.forEach(function(voice, idx) {
        let opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = voice.name + " (" + voice.lang + ")";
        voiceSelect.appendChild(opt);
    });

    if (previous) voiceSelect.value = previous;
}

function pickBestVoice() {
    let voiceSelect = document.getElementById("voiceSelect");
    if (voiceSelect && voiceSelect.value !== "") {
        let chosen = availableVoices[Number(voiceSelect.value)];
        if (chosen) return chosen;
    }

    if (availableVoices.length === 0) {
        availableVoices = window.speechSynthesis.getVoices() || [];
    }

    for (let i = 0; i < availableVoices.length; i++) {
        if (availableVoices[i].lang && availableVoices[i].lang.toLowerCase().startsWith("en")) {
            return availableVoices[i];
        }
    }

    return availableVoices[0] || null;
}

function speakLineList(lines, highlightInWorkspace) {
    if (!("speechSynthesis" in window) || !lines || lines.length === 0) return;

    isSpeakingActive = false;

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
    }
    if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
    }

    updateTTSStatus("🔊 Starting speech...");

    setTimeout(function() {
        isSpeakingActive = true;
        speakLineFromList(lines, 0, highlightInWorkspace);
    }, 80);
}

function speakLineFromList(lines, index, highlightInWorkspace) {
    if (!isSpeakingActive || index >= lines.length) {
        isSpeakingActive = false;
        clearSpeakingHighlight();
        updateTTSStatus("✅ Finished reading.");
        return;
    }

    let speech = new SpeechSynthesisUtterance(lines[index]);
    let voice = pickBestVoice();

    if (voice) {
        speech.voice = voice;
        speech.lang = voice.lang;
    }

    speech.rate = speechRate;
    speech.volume = 1;
    speech.pitch = 1;

    if (highlightInWorkspace) highlightSpeakingLine(index);
    updateTTSStatus("🔊 Speaking line " + (index + 1) + " of " + lines.length + "...");

    speech.onend = function() {
        if (isSpeakingActive) speakLineFromList(lines, index + 1, highlightInWorkspace);
    };

    speech.onerror = function(event) {
        isSpeakingActive = false;
        clearSpeakingHighlight();
        if (event.error !== "interrupted" && event.error !== "canceled") {
            updateTTSStatus("⚠️ Speech paused by browser. Press R or click Read Page to listen.");
        }
    };

    window.speechSynthesis.speak(speech);
}

/* ==========================================
   WORKSPACE FILE UPLOAD & READING MODES
========================================== */

function startLearning() {
    let workspace = document.getElementById("workspace");
    if (workspace) {
        workspace.scrollIntoView({ behavior: "smooth" });
    } else {
        window.location.href = "workspace.html";
    }
}

function handleFileUpload(inputEl, targetTextareaId, statusId, autoDisplay) {
    let file = inputEl.files && inputEl.files[0];
    if (!file) return;

    let statusEl = document.getElementById(statusId);
    let fileName = file.name.toLowerCase();

    if (
        fileName.endsWith(".pdf") ||
        fileName.endsWith(".doc") ||
        fileName.endsWith(".docx") ||
        fileName.endsWith(".ppt") ||
        fileName.endsWith(".pptx")
    ) {
        let msg = "PDF/Word files cannot be decoded offline in the browser. Please save as .txt or paste the text below.";
        if (statusEl) statusEl.innerText = msg;
        alert(msg);
        inputEl.value = "";
        return;
    }

    let reader = new FileReader();

    reader.onload = function(event) {
        let content = String(event.target.result || "").trim();
        if (content === "") {
            alert("The selected file appears to be empty.");
            return;
        }

        let targetTextarea = document.getElementById(targetTextareaId);
        if (targetTextarea) targetTextarea.value = content;
        if (statusEl) statusEl.innerText = "Loaded: " + file.name + " (" + content.length + " characters)";
        if (autoDisplay) displayText();
    };

    reader.onerror = function() {
        alert("Could not read this file. Please try a .txt or .md file.");
    };

    reader.readAsText(file);
}

function loadSampleText() {
    let sample =
        "Artificial Intelligence enables computer systems to learn from data and recognize patterns. " +
        "Instead of following only fixed instructions, modern machine learning models analyze examples to make predictions. " +
        "Accessibility tools utilize AI to convert speech to text, simplify complex sentences, and personalize education. " +
        "When learners commence studying with comfortable reading layouts, they retain concepts approximately twice as well. " +
        "Every student can obtain better results when tools adapt to their individual pace.";

    let studyInput = document.getElementById("studyInput");
    let aiInput = document.getElementById("aiInput");

    if (studyInput) {
        studyInput.value = sample;
        displayText();
    }

    if (aiInput && aiInput.value.trim() === "") {
        aiInput.value = sample;
    }
}

function sendToAssistant() {
    let studyInput = document.getElementById("studyInput");
    let aiInput = document.getElementById("aiInput");
    let assistantEl = document.getElementById("assistant");
    if (!studyInput || !aiInput) return;

    let text = studyInput.value.trim();
    if (text === "") {
        alert("Please upload a file or enter study material in the Workspace first.");
        return;
    }

    aiInput.value = text;
    if (assistantEl) assistantEl.scrollIntoView({ behavior: "smooth" });
}

function ensureStudyText() {
    let studyInput = document.getElementById("studyInput");
    if (!studyInput) return "";

    if (studyInput.value.trim() === "") {
        loadSampleText();
    } else if (currentLines.length === 0) {
        renderReadingLines(studyInput.value.trim());
    }

    return studyInput.value.trim();
}

function renderReadingLines(text) {
    let readingContent = document.getElementById("readingContent");
    if (!readingContent) return;

    let rawParts = text.match(/[^.!?\n]+[.!?]?/g) || [text];
    currentLines = rawParts.map(function(part) {
        return part.trim();
    }).filter(function(part) {
        return part.length > 0;
    });

    readingContent.innerHTML = "";
    focusIndex = 0;

    currentLines.forEach(function(lineText, idx) {
        let lineDiv = document.createElement("div");
        lineDiv.className = "reading-line";
        lineDiv.textContent = lineText;
        lineDiv.dataset.index = String(idx);
        lineDiv.onclick = function() {
            highlightReadingLine(idx);
        };
        readingContent.appendChild(lineDiv);
    });

    applyFocusSpotlight();
}

function highlightReadingLine(index) {
    let lines = document.querySelectorAll("#readingContent .reading-line");
    lines.forEach(function(el) {
        el.classList.remove("ruler-active");
    });

    if (lines[index]) {
        lines[index].classList.add("ruler-active");
        focusIndex = index;
        applyFocusSpotlight();
    }
}

function moveFocusLine(step) {
    if (currentLines.length === 0) return;
    focusIndex += step;
    if (focusIndex < 0) focusIndex = 0;
    if (focusIndex >= currentLines.length) focusIndex = currentLines.length - 1;
    applyFocusSpotlight();
}

function applyFocusSpotlight() {
    let focusStatus = document.getElementById("focusLineStatus");
    let lines = document.querySelectorAll("#readingContent .reading-line");

    if (currentMode !== "focus" || lines.length === 0) {
        lines.forEach(function(el) {
            el.classList.remove("dimmed", "focused-line");
        });
        return;
    }

    lines.forEach(function(el, idx) {
        if (idx === focusIndex) {
            el.classList.remove("dimmed");
            el.classList.add("focused-line");
        } else {
            el.classList.remove("focused-line");
            el.classList.add("dimmed");
        }
    });

    if (focusStatus) {
        focusStatus.innerText = "Focusing on Line " + (focusIndex + 1) + " of " + lines.length;
    }
}

function displayText() {
    let studyInput = document.getElementById("studyInput");
    if (!studyInput) return;

    let input = studyInput.value.trim();
    if (input === "") {
        alert("Please upload a file or enter some study material first.");
        return;
    }

    renderReadingLines(input);

    studySessionCount++;
    saveProgress();

    let sessionCountEl = document.getElementById("sessionCount");
    if (sessionCountEl) sessionCountEl.innerText = studySessionCount;

    startStudyTimer();
}

function startStudyTimer() {
    if (studyTimer !== null) return;

    studyTimer = setInterval(function() {
        studySeconds++;
        saveProgress();

        let minutes = Math.floor(studySeconds / 60);
        let studyMinutesEl = document.getElementById("studyMinutes");
        if (studyMinutesEl) studyMinutesEl.innerText = minutes + " min";

        updateGoalProgress();
    }, 1000);
}

function setDailyGoal() {
    let goalInput = document.getElementById("goalInput");
    if (!goalInput) return;

    let goal = Number(goalInput.value);
    if (goal <= 0 || goal > 600 || !Number.isInteger(goal)) {
        alert("Please enter a whole number between 1 and 600 minutes.");
        return;
    }

    dailyGoalMinutes = goal;
    saveProgress();
    updateGoalProgress();
    alert("Your daily study goal has been updated!");
}

function updateGoalProgress() {
    let goalSeconds = dailyGoalMinutes * 60;
    let percentage = Math.floor((studySeconds / goalSeconds) * 100);
    if (percentage > 100) percentage = 100;

    let goalProgressEl = document.getElementById("goalProgress");
    if (goalProgressEl) goalProgressEl.innerText = percentage + "%";

    let progressFillEl = document.getElementById("progressFill");
    if (progressFillEl) progressFillEl.style.width = percentage + "%";

    let goalMessageEl = document.getElementById("goalMessage");
    if (goalMessageEl) {
        if (percentage >= 100) {
            goalMessageEl.innerText = "Amazing! You have achieved your daily study goal!";
        } else {
            let remaining = Math.ceil((goalSeconds - studySeconds) / 60);
            goalMessageEl.innerText = remaining + " more minutes to reach your daily goal. Keep going!";
        }
    }
}

function syncFontLabels() {
    let sizeLabel = document.getElementById("fontSizeLabel");
    if (sizeLabel) sizeLabel.innerText = "Current Size: " + fontSize + "px";

    let areaLabel = document.getElementById("readingAreaFontLabel");
    if (areaLabel) areaLabel.innerText = fontSize + "px";

    let selectEl = document.getElementById("fontSizeSelect");
    if (selectEl) {
        let matched = false;
        for (let i = 0; i < selectEl.options.length; i++) {
            if (Number(selectEl.options[i].value) === fontSize) {
                selectEl.value = String(fontSize);
                matched = true;
                break;
            }
        }
        if (!matched) {
            selectEl.value = "";
        }
    }
}

function changeFont(amount) {
    let readingContent = document.getElementById("readingContent");
    if (!readingContent) return;

    fontSize += amount;
    if (fontSize < 14) fontSize = 14;
    if (fontSize > 38) fontSize = 38;

    readingContent.style.fontSize = fontSize + "px";
    syncFontLabels();
}

function setExactFont(sizeValue) {
    let readingContent = document.getElementById("readingContent");
    if (!readingContent || !sizeValue) return;

    let parsed = Number(sizeValue);
    if (parsed >= 14 && parsed <= 38) {
        fontSize = parsed;
        readingContent.style.fontSize = fontSize + "px";
        syncFontLabels();
    }
}

function setMode(mode, button) {
    let readingBox = document.getElementById("readingBox");
    let readingContent = document.getElementById("readingContent");
    let workspaceSection = document.getElementById("workspace");
    let focusControls = document.getElementById("focusControls");
    if (!readingBox) return;

    ensureStudyText();
    currentMode = mode;

    readingBox.classList.remove("dyslexia-mode", "low-vision-mode", "focus-mode", "high-contrast-mode");

    if (workspaceSection) {
        workspaceSection.classList.remove("workspace-lowvision", "workspace-focus-active");
    }

    if (focusControls) focusControls.classList.remove("visible");

    document.querySelectorAll(".mode-btn").forEach(function(btn) {
        btn.classList.remove("active");
    });

    let modeInfo = {
        dyslexia: {
            label: "Dyslexia-Friendly",
            tip: "Warm cream paper, wide letter/word spacing, separated lines. Click any line to use as a reading ruler."
        },
        lowvision: {
            label: "Low Vision (28px Bold)",
            tip: "Extra-large 28px bold text and enlarged buttons. You can still adjust size in the Reading Area."
        },
        focus: {
            label: "Focus Mode",
            tip: "Surroundings dimmed. Use 'Prev / Next Line' or click any sentence to focus on one line at a time."
        },
        contrast: {
            label: "High Contrast",
            tip: "Maximum black-and-white contrast with bright yellow highlights to reduce eye strain."
        }
    };

    if (mode === "dyslexia") {
        readingBox.classList.add("dyslexia-mode");
    } else if (mode === "lowvision") {
        readingBox.classList.add("low-vision-mode");
        if (workspaceSection) workspaceSection.classList.add("workspace-lowvision");
        fontSize = 28;
        if (readingContent) readingContent.style.fontSize = "28px";
        syncFontLabels();
    } else if (mode === "focus") {
        readingBox.classList.add("focus-mode");
        if (workspaceSection) workspaceSection.classList.add("workspace-focus-active");
        if (focusControls) focusControls.classList.add("visible");
    } else if (mode === "contrast") {
        readingBox.classList.add("high-contrast-mode");
    }

    if (button) button.classList.add("active");

    let modeLabel = document.getElementById("activeModeLabel");
    let modeDesc = document.getElementById("modeDescription");

    if (modeLabel && modeInfo[mode]) modeLabel.innerText = "Active Mode: " + modeInfo[mode].label;
    if (modeDesc && modeInfo[mode]) modeDesc.innerText = modeInfo[mode].tip;

    applyFocusSpotlight();
}

function resetReading() {
    let readingBox = document.getElementById("readingBox");
    let readingContent = document.getElementById("readingContent");
    let workspaceSection = document.getElementById("workspace");
    let focusControls = document.getElementById("focusControls");
    if (!readingBox || !readingContent) return;

    currentMode = "standard";
    readingBox.classList.remove("dyslexia-mode", "low-vision-mode", "focus-mode", "high-contrast-mode");

    if (workspaceSection) {
        workspaceSection.classList.remove("workspace-lowvision", "workspace-focus-active");
    }
    if (focusControls) focusControls.classList.remove("visible");

    fontSize = 18;
    readingContent.style.fontSize = "18px";
    syncFontLabels();

    document.querySelectorAll(".mode-btn").forEach(function(btn) {
        btn.classList.remove("active");
    });

    let modeLabel = document.getElementById("activeModeLabel");
    let modeDesc = document.getElementById("modeDescription");

    if (modeLabel) modeLabel.innerText = "Active Mode: Standard";
    if (modeDesc) modeDesc.innerText = "Choose a mode below to adapt spacing, size, focus, or contrast.";

    applyFocusSpotlight();
}

function setSpeechRate(rate, labelText, button) {
    speechRate = rate;
    document.querySelectorAll(".speed-btn").forEach(function(btn) {
        btn.classList.remove("active");
    });
    if (button) button.classList.add("active");

    let labelEl = document.getElementById("speechSpeedLabel");
    if (labelEl) labelEl.innerText = "Speed: " + labelText;
}

function updateTTSStatus(text) {
    let statusEl = document.getElementById("ttsStatus");
    if (statusEl) statusEl.innerText = text;
}

function highlightSpeakingLine(index) {
    let lines = document.querySelectorAll("#readingContent .reading-line");
    lines.forEach(function(el, i) {
        el.classList.toggle("speaking-now", i === index);
    });
}

function clearSpeakingHighlight() {
    document.querySelectorAll("#readingContent .reading-line").forEach(function(el) {
        el.classList.remove("speaking-now");
    });
}

function readAloud() {
    if (!("speechSynthesis" in window)) {
        alert("Read Aloud is not supported by this browser.");
        return;
    }

    setVoiceMuted(false);
    ensureStudyText();
    if (currentLines.length === 0) {
        alert("Please upload a file or enter study material first.");
        return;
    }

    speakLineList(currentLines, true);
}

function pauseResumeReading() {
    if (!("speechSynthesis" in window)) return;

    if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        updateTTSStatus("🔊 Resumed reading...");
    } else if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        updateTTSStatus("⏸ Paused.");
    }
}

function stopReading() {
    autoGuidePending = false;
    isSpeakingActive = false;
    clearSpeakingHighlight();
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
    updateTTSStatus("⏹ Voice stopped.");
}

/* ==========================================
   STUDY ASSISTANT & INTERACTIVE QUIZZES
========================================== */

function getAIInput() {
    let aiInput = document.getElementById("aiInput");
    if (!aiInput) return null;

    let input = aiInput.value.trim();
    if (input === "") {
        let studyInput = document.getElementById("studyInput");
        if (studyInput && studyInput.value.trim() !== "") {
            input = studyInput.value.trim();
            aiInput.value = input;
        } else {
            alert("Please upload a file or enter text for the Study Assistant.");
            return null;
        }
    }

    return input;
}

function showAIResult(result) {
    let aiOutput = document.getElementById("aiOutput");
    if (aiOutput) aiOutput.innerText = result;
}

function simplifyText() {
    let input = getAIInput();
    if (input === null) return;

    let simpleText = input
        .replace(/\butilize\b/gi, "use")
        .replace(/\bcommence\b/gi, "start")
        .replace(/\bterminate\b/gi, "end")
        .replace(/\bapproximately\b/gi, "about")
        .replace(/\bdemonstrate\b/gi, "show")
        .replace(/\badditional\b/gi, "extra")
        .replace(/\bobtain\b/gi, "get")
        .replace(/\bfacilitate\b/gi, "help")
        .replace(/\bsubsequently\b/gi, "later")
        .replace(/\bconsequently\b/gi, "so")
        .replace(/\bnumerous\b/gi, "many")
        .replace(/\brequire\b/gi, "need")
        .replace(/\bcomprehend\b/gi, "understand")
        .replace(/\bindividuals\b/gi, "people");

    let sentences = simpleText.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [simpleText];
    let formatted = sentences.map(function(s) {
        return "• " + s.trim();
    }).join("\n\n");

    showAIResult("SIMPLIFIED EASY-TO-READ VERSION\n\n" + formatted);
}

function summarizeText() {
    let input = getAIInput();
    if (input === null) return;

    let sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
    if (sentences === null) {
        showAIResult(input);
        return;
    }

    let summary = sentences.slice(0, 3).map(function(s) {
        return s.trim();
    }).join(" ");

    showAIResult("SHORT SUMMARY\n\n" + summary);
}

function extractKeyPoints() {
    let input = getAIInput();
    if (input === null) return;

    let sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];
    let points = sentences.slice(0, 6).map(function(s, index) {
        return (index + 1) + ". " + s.trim();
    }).join("\n\n");

    showAIResult("KEY STUDY POINTS\n\n" + points);
}

function generateInteractiveQuiz() {
    let input = getAIInput();
    if (input === null) return;

    let aiOutput = document.getElementById("aiOutput");
    if (!aiOutput) return;

    let sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];
    aiOutput.innerHTML = "";

    let heading = document.createElement("p");
    heading.style.fontWeight = "700";
    heading.style.marginBottom = "12px";
    heading.textContent = "INTERACTIVE PRACTICE QUIZ (Click 'Show Answer' to check yourself)";
    aiOutput.appendChild(heading);

    let stopWords = ["about", "these", "those", "their", "there", "which", "where", "while", "could", "would", "should", "every", "other", "after", "before"];

    for (let i = 0; i < Math.min(sentences.length, 5); i++) {
        let sentence = sentences[i].trim();
        let words = sentence.split(/\s+/);
        let targetWord = "";

        for (let w = 0; w < words.length; w++) {
            let clean = words[w].replace(/[^a-zA-Z]/g, "");
            if (clean.length >= 5 && stopWords.indexOf(clean.toLowerCase()) === -1) {
                targetWord = clean;
                break;
            }
        }

        let card = document.createElement("div");
        card.className = "quiz-card";

        let qText = document.createElement("p");
        let answerDiv = document.createElement("div");
        answerDiv.className = "quiz-answer";

        if (targetWord !== "") {
            let blanked = sentence.replace(new RegExp("\\b" + targetWord + "\\b"), "________");
            qText.textContent = "Q" + (i + 1) + ". Fill in the blank: " + blanked;
            answerDiv.textContent = "Answer: " + targetWord + " — Full point: " + sentence;
        } else {
            qText.textContent = "Q" + (i + 1) + ". Explain this in your own words: " + sentence;
            answerDiv.textContent = "Key Point: " + sentence;
        }

        let toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "secondary-button";
        toggleBtn.textContent = "Show Answer";
        toggleBtn.onclick = function() {
            let isShown = answerDiv.classList.toggle("visible");
            toggleBtn.textContent = isShown ? "Hide Answer" : "Show Answer";
        };

        card.appendChild(qText);
        card.appendChild(toggleBtn);
        card.appendChild(answerDiv);
        aiOutput.appendChild(card);
    }
}

function generateQuestions() {
    generateInteractiveQuiz();
}

/* ==========================================
   PERSONALISED LEARNING PATH
========================================== */

function getRecommendations() {
    let subjectSelect = document.getElementById("subjectSelect");
    let learningSelect = document.getElementById("learningSelect");
    if (!subjectSelect || !learningSelect) return;

    let subject = subjectSelect.value;
    let preference = learningSelect.value;

    if (subject === "" || preference === "") {
        alert("Please select both a subject and a learning preference.");
        return;
    }

    let subjectActivity = "";

    if (subject === "C Programming") {
        subjectActivity = "Practise variables, operators, if-else statements, loops and functions. Try writing small C programs.";
    } else if (subject === "C++ Programming") {
        subjectActivity = "Start with basic syntax, variables, conditions, loops and functions. Practise simple programs.";
    } else if (subject === "Python") {
        subjectActivity = "Learn variables, data types, conditions, loops and functions. Build small beginner-friendly Python programs.";
    } else if (subject === "Java") {
        subjectActivity = "Study Java syntax, variables, data types, conditions, loops and methods. Practise simple programs.";
    } else if (subject === "JavaScript") {
        subjectActivity = "Learn variables, functions, conditions and events. Practise by creating small interactive webpage features.";
    } else if (subject === "Data Structures") {
        subjectActivity = "Understand arrays, stacks, queues and linked lists. Draw simple diagrams and practise basic operations.";
    } else if (subject === "Web Development") {
        subjectActivity = "Learn HTML for structure, CSS for design and JavaScript for interaction. Build a simple personal webpage.";
    } else if (subject === "Artificial Intelligence") {
        subjectActivity = "Explore what AI is, how it learns from data and how it is used in everyday applications. Study simple examples.";
    } else if (subject === "Blockchain") {
        subjectActivity = "Learn about blocks, transactions, distributed ledgers and how blockchain records information.";
    } else if (subject === "Database Management") {
        subjectActivity = "Study tables, records, fields, keys and basic database concepts. Practise organising sample data.";
    } else if (subject === "Digital Logic") {
        subjectActivity = "Practise logic gates, truth tables, Boolean expressions and basic digital circuits.";
    } else if (subject === "Digital Logic and Switching Systems") {
        subjectActivity = "Study number systems, logic gates, Boolean algebra, combinational circuits and sequential circuits. Practise truth tables.";
    } else if (subject === "Mathematics") {
        subjectActivity = "Understand each formula step by step. Solve a few problems and check your working.";
    } else if (subject === "Physics") {
        subjectActivity = "Connect physical concepts with real-life examples. Study important formulas and practise numerical problems.";
    } else if (subject === "Chemistry") {
        subjectActivity = "Create short notes for important concepts, understand chemical reactions and practise relevant problems.";
    } else if (subject === "English") {
        subjectActivity = "Practise reading, vocabulary, grammar and writing. Try explaining a topic in your own words.";
    } else if (subject === "Social Studies") {
        subjectActivity = "Use timelines, maps and short notes to understand important events, places and concepts.";
    }

    let preferenceActivity = "";

    if (preference === "visual") {
        preferenceActivity = "Use diagrams, colourful mind maps, flowcharts and labelled pictures to understand the topic.";
    } else if (preference === "audio") {
        preferenceActivity = "Listen to explanations, use the Read Aloud feature and repeat important points in your own words.";
    } else if (preference === "reading") {
        preferenceActivity = "Read short notes, highlight important points and write a summary after studying.";
    } else if (preference === "practice") {
        preferenceActivity = "Learn the concept and then solve exercises or complete small practical activities.";
    } else if (preference === "step") {
        preferenceActivity = "Divide the topic into small steps. Understand one step, practise it and then move to the next.";
    } else if (preference === "quiz") {
        preferenceActivity = "Test your understanding with short quizzes, multiple-choice questions and quick revision questions.";
    } else if (preference === "examples") {
        preferenceActivity = "Connect every new concept with a real-world example that makes it easier to understand.";
    } else if (preference === "project") {
        preferenceActivity = "Choose a small project related to the topic and apply the concepts you have learned.";
    } else if (preference === "flashcards") {
        preferenceActivity = "Create flashcards with a question on one side and its answer on the other. Use them for quick revision.";
    } else if (preference === "video") {
        preferenceActivity = "Watch short educational videos, pause when needed and write down the important points.";
    }

    let result = "YOUR PERSONALISED LEARNING PATH\n\n";
    result += "Selected Subject: " + subject + "\n\n";
    result += "Subject Learning Activity:\n" + subjectActivity + "\n\n";
    result += "Your Preferred Learning Style:\n" + preferenceActivity + "\n\n";
    result += "Suggested Study Routine:\n";
    result += "1. Spend 10 minutes understanding the topic.\n";
    result += "2. Spend 15 minutes learning using your preferred method.\n";
    result += "3. Spend 10 minutes practising or revising.\n\n";
    result += "Keep learning at your own pace. Every small step counts!";

    let resultEl = document.getElementById("recommendationResult");
    if (resultEl) resultEl.innerText = result;
}