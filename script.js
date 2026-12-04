/* ==========================================
   ACCESSLEARN - COMPLETE JAVASCRIPT
   ========================================== */


/* ==========================================
   1. GENERAL SETTINGS
   ========================================== */

const USER_STORAGE = "accesslearn_user";
const PROGRESS_STORAGE = "accesslearn_progress";
const GOAL_STORAGE = "accesslearn_daily_goal";

const NEED_LABELS = {
    dyslexia: "Dyslexia-Friendly Reading",
    lowvision: "Visual Accessibility",
    tts: "Audio Support",
    contrast: "High Contrast",
    focus: "Focus Support",
    standard: "Standard Learning"
};

let currentSpeech = null;
let availableVoices = [];
let currentFocusIndex = 0;


/* ==========================================
   2. USER PROFILE
   ========================================== */

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem(USER_STORAGE));
    } catch (error) {
        return null;
    }
}


function getUserNeeds(user) {
    if (!user) return ["standard"];

    if (Array.isArray(user.needs) && user.needs.length > 0) {
        return user.needs;
    }

    return user.need ? [user.need] : ["standard"];
}


function prefillLoginForm() {
    const user = getCurrentUser();

    if (!user) return;

    const nameInput = document.getElementById("loginName");
    const emailInput = document.getElementById("loginEmail");

    if (nameInput) nameInput.value = user.name || "";
    if (emailInput) emailInput.value = user.email || "";

    const savedNeeds = getUserNeeds(user);

    document.querySelectorAll('input[name="userNeed"]').forEach(function(input) {
        input.checked = savedNeeds.includes(input.value);
    });

    const otherProblem = document.getElementById("otherProblem");

    if (otherProblem) {
        otherProblem.value = user.otherProblem || "";
    }
}


function handleLoginSubmit(event) {
    event.preventDefault();

    const nameInput = document.getElementById("loginName");
    const emailInput = document.getElementById("loginEmail");
    const otherInput = document.getElementById("otherProblem");

    if (!nameInput || !emailInput) return;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const otherProblem = otherInput ? otherInput.value.trim() : "";

    const selectedNeeds = Array.from(
        document.querySelectorAll('input[name="userNeed"]:checked')
    ).map(function(input) {
        return input.value;
    });

    if (!name || !email) {
        alert("Please enter your name and email.");
        return;
    }

    if (selectedNeeds.includes("standard") && selectedNeeds.length > 1) {
        alert("Please select Standard Learning alone or choose other learning preferences.");
        return;
    }

    if (selectedNeeds.length === 0 && !otherProblem) {
        alert("Please select at least one learning preference or describe your learning needs.");
        return;
    }

    const needs = selectedNeeds.length > 0
        ? selectedNeeds
        : ["standard"];

    const user = {
        name: name,
        email: email,
        needs: needs,
        need: needs[0],
        otherProblem: otherProblem
    };

    localStorage.setItem(USER_STORAGE, JSON.stringify(user));

    window.location.href = "index.html";
}


function logoutToLogin() {
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    window.location.href = "login.html";
}


/* ==========================================
   3. LOGIN PROTECTION
   ========================================== */

function isLoginPage() {
    return window.location.pathname.toLowerCase().endsWith("login.html");
}


function protectPages() {
    if (isLoginPage()) {
        prefillLoginForm();
        return false;
    }

    const user = getCurrentUser();

    if (!user) {
        window.location.href = "login.html";
        return false;
    }

    return true;
}


/* ==========================================
   4. PERSONALISE WEBSITE
   ========================================== */

function applyUserProfileAcrossSite(user) {
    if (!user) return;

    const needs = getUserNeeds(user);

    document.body.classList.remove(
        "site-dyslexia",
        "site-lowvision",
        "site-contrast",
        "site-focus"
    );

    if (needs.includes("dyslexia")) {
        document.body.classList.add("site-dyslexia");
    }

    if (needs.includes("lowvision")) {
        document.body.classList.add("site-lowvision");
    }

    if (needs.includes("contrast")) {
        document.body.classList.add("site-contrast");
    }

    if (needs.includes("focus")) {
        document.body.classList.add("site-focus");
    }
}


function personalizeHomePage(user) {
    if (!user) return;

    const needs = getUserNeeds(user);

    const welcomeTag = document.getElementById("welcomeTag");
    const welcomeHeading = document.getElementById("welcomeHeading");
    const welcomeSubtext = document.getElementById("welcomeSubtext");
    const activeSetupDesc = document.getElementById("activeSetupDesc");

    if (welcomeTag) {
        welcomeTag.textContent = "WELCOME TO ACCESSLEARN, " + user.name.toUpperCase();
    }

    if (welcomeHeading) {
        welcomeHeading.innerHTML = "Learn Your Way.<br>Grow Every Day.";
    }

    if (welcomeSubtext) {
        welcomeSubtext.textContent =
            "Your learning space is ready. Explore tools and resources that support your learning preferences.";
    }

    if (activeSetupDesc) {
        activeSetupDesc.textContent =
            "Your selected preferences: " +
            needs.map(function(need) {
                return NEED_LABELS[need] || need;
            }).join(", ");
    }
}


function personalizeMyLearning(user) {
    if (!user) return;

    const learningSelect = document.getElementById("learningSelect");

    if (!learningSelect) return;

    const needs = getUserNeeds(user);

    if (needs.includes("tts")) {
        learningSelect.value = "audio";
    } else if (needs.includes("lowvision") || needs.includes("contrast")) {
        learningSelect.value = "visual";
    } else if (needs.includes("dyslexia")) {
        learningSelect.value = "reading";
    } else if (needs.includes("focus")) {
        learningSelect.value = "step";
    }
}


function injectNavbarUserControls(user) {
    const navbar = document.querySelector(".navbar");

    if (!navbar || document.getElementById("userNavbarControls")) return;

    const controls = document.createElement("div");
    controls.id = "userNavbarControls";
    controls.className = "user-navbar-controls";

    const userLabel = document.createElement("span");
    userLabel.textContent = "Hello, " + user.name;

    const logoutButton = document.createElement("button");
    logoutButton.type = "button";
    logoutButton.textContent = "Logout";
    logoutButton.className = "secondary-button";
    logoutButton.addEventListener("click", logoutToLogin);

    controls.appendChild(userLabel);
    controls.appendChild(logoutButton);

    navbar.appendChild(controls);
}


/* ==========================================
   5. ACCESSIBILITY MODES
   ========================================== */

function setMode(mode, button) {
    const modes = [
        "dyslexia",
        "lowvision",
        "focus",
        "contrast"
    ];

    modes.forEach(function(item) {
        document.body.classList.remove("site-" + item);
    });

    document.body.classList.add("site-" + mode);

    document.querySelectorAll(".mode-button").forEach(function(item) {
        item.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }

    const activeModeLabel = document.getElementById("activeModeLabel");
    const modeDescription = document.getElementById("modeDescription");

    const descriptions = {
        dyslexia: "Dyslexia-friendly reading mode is active.",
        lowvision: "Visual accessibility mode is active.",
        focus: "Focus mode is active.",
        contrast: "High contrast mode is active."
    };

    if (activeModeLabel) {
        activeModeLabel.textContent = NEED_LABELS[mode] || mode;
    }

    if (modeDescription) {
        modeDescription.textContent = descriptions[mode] || "";
    }
}


function resetReading() {
    document.body.classList.remove(
        "site-dyslexia",
        "site-lowvision",
        "site-focus",
        "site-contrast"
    );

    document.querySelectorAll(".mode-button").forEach(function(button) {
        button.classList.remove("active");
    });

    const activeModeLabel = document.getElementById("activeModeLabel");
    const modeDescription = document.getElementById("modeDescription");

    if (activeModeLabel) {
        activeModeLabel.textContent = "Standard Reading";
    }

    if (modeDescription) {
        modeDescription.textContent = "All reading adjustments have been reset.";
    }

    changeFont(0);
}


/* ==========================================
   6. FONT SIZE CONTROLS
   ========================================== */

let currentFontSize = 18;

function changeFont(amount) {
    if (amount === 0) {
        currentFontSize = 18;
    } else {
        currentFontSize = Math.min(
            32,
            Math.max(12, currentFontSize + amount)
        );
    }

    const readingContent = document.getElementById("readingContent");
    const readingAreaFontLabel = document.getElementById("readingAreaFontLabel");
    const fontSizeLabel = document.getElementById("fontSizeLabel");
    const fontSizeSelect = document.getElementById("fontSizeSelect");

    if (readingContent) {
        readingContent.style.fontSize = currentFontSize + "px";
    }

    if (readingAreaFontLabel) {
        readingAreaFontLabel.textContent = currentFontSize + "px";
    }

    if (fontSizeLabel) {
        fontSizeLabel.textContent = currentFontSize + "px";
    }

    if (fontSizeSelect) {
        fontSizeSelect.value = String(currentFontSize);
    }
}


function setExactFont(value) {
    const size = Number(value);

    if (!Number.isFinite(size)) return;

    currentFontSize = Math.min(32, Math.max(12, size));
    changeFont(0);

    currentFontSize = size;
    changeFont(0);
}


/* ==========================================
   7. TEXT TO SPEECH
   ========================================== */

function loadAvailableVoices() {
    if (!("speechSynthesis" in window)) return;

    availableVoices = window.speechSynthesis.getVoices();

    const voiceSelect = document.getElementById("voiceSelect");

    if (!voiceSelect) return;

    const previousValue = voiceSelect.value;

    voiceSelect.innerHTML = "";

    availableVoices.forEach(function(voice, index) {
        const option = document.createElement("option");

        option.value = String(index);
        option.textContent = voice.name + " (" + voice.lang + ")";

        voiceSelect.appendChild(option);
    });

    if (previousValue !== "") {
        voiceSelect.value = previousValue;
    }
}


function getSpeechText() {
    const studyInput = document.getElementById("studyInput");

    if (studyInput && studyInput.value.trim()) {
        return studyInput.value.trim();
    }

    const readingContent = document.getElementById("readingContent");

    if (readingContent && readingContent.innerText.trim()) {
        return readingContent.innerText.trim();
    }

    return "";
}


function readAloud() {
    if (!("speechSynthesis" in window)) {
        alert("Text-to-speech is not supported in this browser.");
        return;
    }

    const text = getSpeechText();

    if (!text) {
        alert("Please enter or display some text first.");
        return;
    }

    window.speechSynthesis.cancel();

    currentSpeech = new SpeechSynthesisUtterance(text);

    const voiceSelect = document.getElementById("voiceSelect");

    if (voiceSelect && availableVoices.length > 0) {
        const selectedVoice = availableVoices[Number(voiceSelect.value)];

        if (selectedVoice) {
            currentSpeech.voice = selectedVoice;
        }
    }

    currentSpeech.rate = 1;

    currentSpeech.onstart = function() {
        const status = document.getElementById("ttsStatus");
        if (status) status.textContent = "Reading...";
    };

    currentSpeech.onend = function() {
        const status = document.getElementById("ttsStatus");
        if (status) status.textContent = "Reading completed.";
    };

    window.speechSynthesis.speak(currentSpeech);
}


function readCurrentPage() {
    if (!("speechSynthesis" in window)) {
        alert("Text-to-speech is not supported in this browser.");
        return;
    }

    window.speechSynthesis.cancel();

    const pageText = document.body.innerText;

    currentSpeech = new SpeechSynthesisUtterance(pageText);
    window.speechSynthesis.speak(currentSpeech);
}


function pauseResumeReading() {
    if (!("speechSynthesis" in window)) return;

    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
    } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
    } else {
        readAloud();
    }
}


function stopReading() {
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    const status = document.getElementById("ttsStatus");

    if (status) {
        status.textContent = "Reading stopped.";
    }
}


function setSpeechRate(rate, label, button) {
    const speechSpeedLabel = document.getElementById("speechSpeedLabel");

    if (speechSpeedLabel) {
        speechSpeedLabel.textContent = label;
    }

    if (currentSpeech) {
        currentSpeech.rate = Number(rate);
    }

    if (button) {
        document.querySelectorAll(".speed-button").forEach(function(item) {
            item.classList.remove("active");
        });

        button.classList.add("active");
    }
}


/* ==========================================
   8. SAMPLE TEXT AND READING AREA
   ========================================== */

function loadSampleText() {
    const studyInput = document.getElementById("studyInput");

    if (!studyInput) return;

    studyInput.value =
        "Photosynthesis is the process by which green plants prepare their own food. " +
        "Plants use sunlight, water and carbon dioxide to produce glucose and oxygen. " +
        "Chlorophyll, the green pigment in leaves, helps absorb sunlight. " +
        "This process is important because it provides food and oxygen for living organisms.";

    displayText();
}


function displayText() {
    const studyInput = document.getElementById("studyInput");
    const readingContent = document.getElementById("readingContent");
    const readingBox = document.getElementById("readingBox");

    if (!studyInput || !readingContent) return;

    const text = studyInput.value.trim();

    if (!text) {
        alert("Please enter some text first.");
        return;
    }

    readingContent.textContent = text;
    currentFocusIndex = 0;

    if (readingBox) {
        readingBox.style.display = "block";
    }

    updateFocusLine();
}


function sendToAssistant() {
    const studyInput = document.getElementById("studyInput");
    const aiInput = document.getElementById("aiInput");

    if (!studyInput || !aiInput) return;

    if (!studyInput.value.trim()) {
        alert("Please enter some text first.");
        return;
    }

    aiInput.value = studyInput.value;

    const aiOutput = document.getElementById("aiOutput");

    if (aiOutput) {
        aiOutput.textContent = "Your text is ready for the Study Assistant.";
    }
}


/* ==========================================
   9. FILE UPLOAD
   ========================================== */

function handleFileUpload(input, targetId, statusId, displayInReading) {
    if (!input || !input.files || !input.files[0]) return;

    const file = input.files[0];
    const allowedExtensions = [
        "txt", "md", "csv", "html", "json", "log"
    ];

    const extension = file.name.split(".").pop().toLowerCase();

    const status = document.getElementById(statusId);

    if (!allowedExtensions.includes(extension)) {
        if (status) {
            status.textContent =
                "This file type is not supported. Please choose a text-based file.";
        }

        input.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        if (status) {
            status.textContent = "Please upload a file smaller than 2 MB.";
        }

        input.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        const target = document.getElementById(targetId);

        if (!target) return;

        target.value = String(event.target.result || "");

        if (status) {
            status.textContent = "File uploaded: " + file.name;
        }

        if (displayInReading) {
            displayText();
        }
    };

    reader.onerror = function() {
        if (status) {
            status.textContent = "Unable to read this file.";
        }
    };

    reader.readAsText(file);
}


/* ==========================================
   10. FOCUS READING SUPPORT
   ========================================== */

function getReadingSentences() {
    const readingContent = document.getElementById("readingContent");

    if (!readingContent) return [];

    return (readingContent.innerText.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [])
        .map(function(sentence) {
            return sentence.trim();
        })
        .filter(Boolean);
}


function updateFocusLine() {
    const readingContent = document.getElementById("readingContent");
    const focusLineStatus = document.getElementById("focusLineStatus");

    if (!readingContent) return;

    const sentences = getReadingSentences();

    if (sentences.length === 0) return;

    currentFocusIndex = Math.max(
        0,
        Math.min(currentFocusIndex, sentences.length - 1)
    );

    readingContent.innerHTML = "";

    sentences.forEach(function(sentence, index) {
        const paragraph = document.createElement("p");

        paragraph.textContent = sentence;

        if (index === currentFocusIndex) {
            paragraph.classList.add("focus-active-line");
        }

        readingContent.appendChild(paragraph);
    });

    if (focusLineStatus) {
        focusLineStatus.textContent =
            "Sentence " + (currentFocusIndex + 1) +
            " of " + sentences.length;
    }
}


function moveFocusLine(amount) {
    const sentences = getReadingSentences();

    if (sentences.length === 0) return;

    currentFocusIndex = Math.max(
        0,
        Math.min(currentFocusIndex + amount, sentences.length - 1)
    );

    updateFocusLine();
}


/* ==========================================
   11. STUDY ASSISTANT
   ========================================== */

function getAIInput() {
    const aiInput = document.getElementById("aiInput");

    if (!aiInput || !aiInput.value.trim()) {
        alert("Please enter or upload some study text first.");
        return null;
    }

    return aiInput.value.trim();
}


function showAIOutput(content) {
    const aiOutput = document.getElementById("aiOutput");

    if (!aiOutput) return;

    aiOutput.innerHTML = "";

    const paragraph = document.createElement("p");
    paragraph.textContent = content;

    aiOutput.appendChild(paragraph);
}


function simplifyText() {
    const input = getAIInput();

    if (!input) return;

    const replacements = {
        "approximately": "about",
        "demonstrate": "show",
        "commence": "begin",
        "terminate": "end",
        "utilize": "use",
        "numerous": "many",
        "therefore": "so",
        "additional": "extra",
        "obtain": "get",
        "require": "need",
        "sufficient": "enough",
        "fundamental": "basic",
        "characteristics": "features",
        "assistance": "help"
    };

    let output = input;

    Object.keys(replacements).forEach(function(word) {
        const pattern = new RegExp("\\b" + word + "\\b", "gi");

        output = output.replace(pattern, replacements[word]);
    });

    showAIOutput(output);
}


function summarizeText() {
    const input = getAIInput();

    if (!input) return;

    const sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];

    const summary = sentences
        .map(function(sentence) {
            return sentence.trim();
        })
        .filter(Boolean)
        .slice(0, Math.max(1, Math.ceil(sentences.length / 3)))
        .join(" ");

    showAIOutput(summary);
}


function extractKeyPoints() {
    const input = getAIInput();

    if (!input) return;

    const sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];

    const output = document.getElementById("aiOutput");

    if (!output) return;

    output.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Key Points";

    const list = document.createElement("ul");

    sentences.slice(0, 5).forEach(function(sentence) {
        const item = document.createElement("li");
        item.textContent = sentence.trim();
        list.appendChild(item);
    });

    output.appendChild(heading);
    output.appendChild(list);
}


/* ==========================================
   12. INTERACTIVE QUIZ
   ========================================== */

function generateInteractiveQuiz() {
    const input = getAIInput();

    if (!input) return;

    const aiOutput = document.getElementById("aiOutput");

    if (!aiOutput) return;

    const sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];

    const stopWords = [
        "about", "these", "those", "their", "there", "which", "where",
        "while", "could", "would", "should", "every", "other", "after",
        "before", "because", "between", "through", "being", "using",
        "often", "also", "from", "that", "this", "with"
    ];

    const questions = [];

    for (let i = 0; i < sentences.length && questions.length < 5; i++) {
        const sentence = sentences[i].trim();
        const words = sentence.match(/[A-Za-z][A-Za-z'-]*/g) || [];

        let targetWord = "";

        for (let j = 0; j < words.length; j++) {
            const cleanWord = words[j].replace(/[^a-zA-Z]/g, "");

            if (
                cleanWord.length >= 5 &&
                !stopWords.includes(cleanWord.toLowerCase())
            ) {
                targetWord = cleanWord;
                break;
            }
        }

        if (targetWord) {
            const escapedWord = targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            const blankedSentence = sentence.replace(
                new RegExp("\\b" + escapedWord + "\\b", "i"),
                "________"
            );

            questions.push({
                question: blankedSentence,
                answer: targetWord
            });
        }
    }

    aiOutput.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Interactive Practice Quiz";
    aiOutput.appendChild(heading);

    if (questions.length === 0) {
        const message = document.createElement("p");

        message.textContent =
            "There is not enough text to create questions. Please enter a few more detailed sentences.";

        aiOutput.appendChild(message);
        return;
    }

    const instructions = document.createElement("p");

    instructions.textContent =
        "Fill in each blank and click Submit Quiz to check your answers.";

    aiOutput.appendChild(instructions);

    const quizForm = document.createElement("div");
    quizForm.className = "quiz-form";

    const answerInputs = [];

    questions.forEach(function(question, index) {
        const card = document.createElement("div");
        card.className = "quiz-card";

        const questionText = document.createElement("p");

        questionText.textContent =
            "Q" + (index + 1) + ". " + question.question;

        card.appendChild(questionText);

        const answerInput = document.createElement("input");

        answerInput.type = "text";
        answerInput.className = "quiz-answer-input";
        answerInput.placeholder = "Type your answer";
        answerInput.setAttribute(
            "aria-label",
            "Answer for question " + (index + 1)
        );

        answerInput.autocomplete = "off";

        card.appendChild(answerInput);
        answerInputs.push(answerInput);

        const feedback = document.createElement("p");

        feedback.className = "quiz-feedback";
        feedback.setAttribute("aria-live", "polite");

        card.appendChild(feedback);
        quizForm.appendChild(card);
    });

    const submitButton = document.createElement("button");

    submitButton.type = "button";
    submitButton.className = "primary-button";
    submitButton.textContent = "Submit Quiz";

    const result = document.createElement("div");

    result.className = "quiz-result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");

    const retryButton = document.createElement("button");

    retryButton.type = "button";
    retryButton.className = "secondary-button";
    retryButton.textContent = "Try Again";
    retryButton.hidden = true;

    submitButton.addEventListener("click", function() {
        const unanswered = answerInputs.some(function(input) {
            return !input.value.trim();
        });

        if (unanswered) {
            alert("Please answer all questions before submitting.");
            return;
        }

        let score = 0;

        questions.forEach(function(question, index) {
            const userAnswer = answerInputs[index].value.trim().toLowerCase();
            const correctAnswer = question.answer.toLowerCase();

            const feedback = answerInputs[index].parentElement.querySelector(
                ".quiz-feedback"
            );

            const isCorrect =
                userAnswer.replace(/[^a-z]/g, "") ===
                correctAnswer.replace(/[^a-z]/g, "");

            answerInputs[index].disabled = true;

            answerInputs[index].classList.toggle("correct", isCorrect);
            answerInputs[index].classList.toggle("incorrect", !isCorrect);

            if (isCorrect) {
                score++;

                feedback.textContent = "Correct!";
                feedback.className = "quiz-feedback correct-feedback";
            } else {
                feedback.textContent =
                    "Correct answer: " + question.answer;

                feedback.className = "quiz-feedback incorrect-feedback";
            }
        });

        result.textContent =
            "Your score: " + score + " out of " + questions.length + ". " +
            (score === questions.length
                ? "Excellent work!"
                : "Review the answers and keep practising!");

        submitButton.disabled = true;
        retryButton.hidden = false;
    });

    retryButton.addEventListener("click", function() {
        answerInputs.forEach(function(answerInput) {
            answerInput.value = "";
            answerInput.disabled = false;

            answerInput.classList.remove("correct", "incorrect");

            const feedback = answerInput.parentElement.querySelector(
                ".quiz-feedback"
            );

            feedback.textContent = "";
            feedback.className = "quiz-feedback";
        });

        result.textContent = "";
        submitButton.disabled = false;
        retryButton.hidden = true;

        answerInputs[0].focus();
    });

    quizForm.appendChild(submitButton);
    quizForm.appendChild(result);
    quizForm.appendChild(retryButton);

    aiOutput.appendChild(quizForm);
}


/* ==========================================
   13. PERSONALised LEARNING
   ========================================== */

function getRecommendations() {
    const subjectSelect = document.getElementById("subjectSelect");
    const learningSelect = document.getElementById("learningSelect");
    const result = document.getElementById("recommendationResult");

    if (!subjectSelect || !learningSelect || !result) return;

    const subject = subjectSelect.value;
    const method = learningSelect.value;

    if (!subject || !method) {
        result.textContent = "Please select a subject and learning method.";
        return;
    }

    const recommendations = {
        visual: "Use diagrams, charts, colour-coded notes and visual examples.",
        audio: "Read the topic aloud, listen to explanations and repeat important points.",
        reading: "Use short paragraphs, clear headings and simple explanations.",
        practice: "Solve practice questions and check your answers.",
        step: "Divide the topic into small steps and complete one step at a time.",
        quiz: "Test your understanding with short quizzes.",
        examples: "Learn the topic through practical and everyday examples.",
        project: "Build a small project related to the topic.",
        flashcards: "Create question-and-answer flashcards for revision.",
        video: "Use educational videos and pause to write important points."
    };

    result.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = "Your Learning Plan";

    const subjectText = document.createElement("p");
    subjectText.textContent = "Subject: " + subject;

    const methodText = document.createElement("p");
    methodText.textContent = "Learning method: " + method;

    const suggestion = document.createElement("p");
    suggestion.textContent = recommendations[method] || "Explore this subject using different learning methods.";

    result.appendChild(heading);
    result.appendChild(subjectText);
    result.appendChild(methodText);
    result.appendChild(suggestion);
}


/* ==========================================
   14. DASHBOARD AND STUDY PROGRESS
   ========================================== */

function getTodayDate() {
    return new Date().toLocaleDateString("en-CA");
}


function getProgressData() {
    try {
        const data = JSON.parse(localStorage.getItem(PROGRESS_STORAGE));

        if (!data || data.date !== getTodayDate()) {
            return {
                date: getTodayDate(),
                sessions: 0,
                minutes: 0
            };
        }

        return data;
    } catch (error) {
        return {
            date: getTodayDate(),
            sessions: 0,
            minutes: 0
        };
    }
}


function saveProgressData(data) {
    localStorage.setItem(PROGRESS_STORAGE, JSON.stringify(data));
}


function updateDashboard() {
    const data = getProgressData();

    const sessionCount = document.getElementById("sessionCount");
    const studyMinutes = document.getElementById("studyMinutes");

    if (sessionCount) {
        sessionCount.textContent = data.sessions;
    }

    if (studyMinutes) {
        studyMinutes.textContent = data.minutes;
    }

    updateGoalProgress();
}


function recordStudySession(minutes) {
    const data = getProgressData();

    data.sessions += 1;
    data.minutes += Math.max(0, Math.round(minutes));

    saveProgressData(data);
    updateDashboard();
}


function setDailyGoal() {
    const goalInput = document.getElementById("goalInput");

    if (!goalInput) return;

    const goal = Number(goalInput.value);

    if (!Number.isFinite(goal) || goal < 1 || goal > 600) {
        alert("Please enter a daily goal between 1 and 600 minutes.");
        return;
    }

    localStorage.setItem(GOAL_STORAGE, String(goal));

    updateGoalProgress();

    const message = document.getElementById("goalMessage");

    if (message) {
        message.textContent = "Your daily goal has been updated.";
    }
}


function updateGoalProgress() {
    const data = getProgressData();

    const savedGoal = Number(localStorage.getItem(GOAL_STORAGE)) || 30;

    const goalInput = document.getElementById("goalInput");
    const goalProgress = document.getElementById("goalProgress");
    const goalProgressLabel = document.getElementById("goalProgressLabel");
    const goalProgressBar = document.getElementById("goalProgressBar");
    const progressFill = document.getElementById("progressFill");
    const goalMessage = document.getElementById("goalMessage");

    if (goalInput) {
        goalInput.value = savedGoal;
    }

    const percentage = Math.min(
        100,
        Math.round((data.minutes / savedGoal) * 100)
    );

    if (goalProgress) {
        goalProgress.textContent = percentage + "%";
    }

    if (goalProgressLabel) {
        goalProgressLabel.textContent =
            data.minutes + " / " + savedGoal + " minutes";
    }

    if (goalProgressBar) {
        goalProgressBar.setAttribute("aria-valuenow", String(percentage));
    }

    if (progressFill) {
        progressFill.style.width = percentage + "%";
    }

    if (goalMessage) {
        goalMessage.textContent = percentage >= 100
            ? "Great work! You have reached your daily study goal."
            : "Keep going. You are making progress towards your daily goal.";
    }
}


/* ==========================================
   15. WORKSPACE FEATURE LINKS
   ========================================== */

function applyWorkspaceForUserAndURL(user) {
    const params = new URLSearchParams(window.location.search);
    const feature = params.get("feature");

    const featureModes = {
        dyslexia: "dyslexia",
        visual: "lowvision",
        focus: "focus",
        contrast: "contrast"
    };

    if (feature && featureModes[feature]) {
        setMode(featureModes[feature]);
    }

    const banner = document.getElementById("featureBanner");
    const bannerText = document.getElementById("featureBannerText");

    if (banner && feature) {
        banner.style.display = "block";
    }

    if (bannerText && feature) {
        const messages = {
            tts: "Use the audio controls to listen to your study material.",
            visual: "Use visual accessibility tools to adjust your reading experience.",
            assistant: "Enter your study material to use the Study Assistant.",
            dyslexia: "Dyslexia-friendly reading mode is ready.",
            focus: "Use focus controls to read one sentence at a time.",
            quiz: "Create a practice quiz from your study material."
        };

        bannerText.textContent =
            messages[feature] || "Explore your learning workspace.";
    }

    if (user && !feature) {
        const needs = getUserNeeds(user);

        if (needs.includes("dyslexia")) setMode("dyslexia");
        else if (needs.includes("lowvision")) setMode("lowvision");
        else if (needs.includes("contrast")) setMode("contrast");
        else if (needs.includes("focus")) setMode("focus");
    }
}


/* ==========================================
   16. INITIALISE WEBSITE
   ========================================== */

function initPage() {
    if (!protectPages()) return;

    const user = getCurrentUser();

    if (!user) return;

    applyUserProfileAcrossSite(user);
    injectNavbarUserControls(user);
    personalizeHomePage(user);
    personalizeMyLearning(user);
    applyWorkspaceForUserAndURL(user);

    updateDashboard();

    if ("speechSynthesis" in window) {
        loadAvailableVoices();

        window.speechSynthesis.onvoiceschanged = loadAvailableVoices;
    }
}


/* ==========================================
   17. START WEBSITE
   ========================================== */

document.addEventListener("DOMContentLoaded", initPage);


/* ==========================================
   END OF ACCESSLEARN JAVASCRIPT
   ========================================== */

/* ==========================================
   STUDY ASSISTANT - TEXT EDITING
========================================== */

let previousAIText = "";
let originalAIText = "";

function saveAITextHistory() {
    const input = document.getElementById("aiInput");

    if (!input) return;

    previousAIText = input.value;
    originalAIText = input.value;

    const status = document.getElementById("aiEditStatus");

    if (status) {
        status.textContent = "Original text saved.";
    }
}

function undoAIText() {
    const input = document.getElementById("aiInput");

    if (!input) return;

    const currentText = input.value;

    if (previousAIText === currentText) {
        alert("There are no previous changes to undo.");
        return;
    }

    input.value = previousAIText;

    const status = document.getElementById("aiEditStatus");

    if (status) {
        status.textContent = "Previous text restored.";
    }
}

function clearAIText() {
    const input = document.getElementById("aiInput");

    if (!input) return;

    if (!input.value.trim()) {
        alert("The text box is already empty.");
        return;
    }

    if (!confirm("Are you sure you want to clear the study text?")) {
        return;
    }

    previousAIText = input.value;
    input.value = "";

    const status = document.getElementById("aiEditStatus");

    if (status) {
        status.textContent = "Text cleared. You can use Undo to restore it.";
    }
}

function restoreAIText() {
    const input = document.getElementById("aiInput");

    if (!input) return;

    if (!originalAIText) {
        alert("No original text has been saved yet.");
        return;
    }

    previousAIText = input.value;
    input.value = originalAIText;

    const status = document.getElementById("aiEditStatus");

    if (status) {
        status.textContent = "Original text restored.";
    }
}

function clearAIOutput() {
    const output = document.getElementById("aiOutput");

    if (output) {
        output.innerHTML = "<p>Your generated result will appear here.</p>";
    }
}