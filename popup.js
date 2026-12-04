
// ==========================================
// ACCESSLEARN - COMPLETE EXTENSION JAVASCRIPT
// ==========================================

const supportOptions = document.querySelectorAll(
    'input[name="support"]'
);

const applyButton = document.getElementById("applySupport");
const readButton = document.getElementById("readAloud");
const pauseButton = document.getElementById("pauseReading");
const stopButton = document.getElementById("stopReading");
const speedSelect = document.getElementById("speechSpeed");

// ==========================================
// SELECT AND DESELECT SUPPORT OPTIONS
// ==========================================

supportOptions.forEach(option => {
    option.addEventListener("click", function () {
        if (this.dataset.wasChecked === "true") {
            this.checked = false;
            this.dataset.wasChecked = "false";
        } else {
            supportOptions.forEach(item => {
                item.dataset.wasChecked = "false";
            });

            this.dataset.wasChecked = "true";
        }
    });
});

function getSelectedSupport() {
    return document.querySelector(
        'input[name="support"]:checked'
    )?.value || null;
}

// ==========================================
// RUN CODE ON ACTIVE WEBPAGE
// ==========================================

async function runOnPage(func, args = []) {
    const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
    });

    if (!tab || !tab.id) return;

    try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: func,
            args: args
        });
    } catch (error) {
        console.error("AccessLearn Error:", error);
    }
}

// ==========================================
// APPLY SUPPORT
// ==========================================

applyButton.addEventListener("click", async function () {
    const selectedSupport = getSelectedSupport();

    await runOnPage(applySupportOnPage, [selectedSupport]);

    if (selectedSupport === "textToSpeech") {
        await runOnPage(startReading, [
            Number(speedSelect.value)
        ]);
    }
});

function applySupportOnPage(mode) {

    // Remove previous AccessLearn styles
    document.getElementById("accesslearn-style")?.remove();

    document.documentElement.classList.remove(
        "al-dyslexia",
        "al-low-vision",
        "al-focus",
        "al-high-contrast"
    );

    document.querySelectorAll("[data-al-focus]").forEach(element => {
        element.removeAttribute("data-al-focus");
    });

    // No support selected: restore page styling
    if (!mode) {
        window.speechSynthesis?.cancel();
        return;
    }

    // Text to Speech is handled separately
    if (mode === "textToSpeech") {
        return;
    }

    const style = document.createElement("style");
    style.id = "accesslearn-style";

    // ======================================
    // 1. DYSLEXIA SUPPORT
    // ======================================

    if (mode === "dyslexia") {

        document.documentElement.classList.add("al-dyslexia");

        style.textContent = `
            html.al-dyslexia {
                background: #FFF4D8 !important;
            }

            html.al-dyslexia body {
                background: #FFF4D8 !important;
                background-color: #FFF4D8 !important;
                color: #302B25 !important;
            }

            html.al-dyslexia body *:not(img):not(video):not(canvas):not(svg):not(path) {
                background-color: transparent !important;
                color: #302B25 !important;
                letter-spacing: 0.06em !important;
                word-spacing: 0.12em !important;
                line-height: 1.8 !important;
                font-family: Arial, sans-serif !important;
            }

            html.al-dyslexia body main,
            html.al-dyslexia body article,
            html.al-dyslexia body section,
            html.al-dyslexia body p {
                background-color: #FFF4D8 !important;
            }

            html.al-dyslexia body img,
            html.al-dyslexia body video {
                background: transparent !important;
            }
        `;
    }

    // ======================================
    // 2. LOW VISION SUPPORT
    // ======================================

    if (mode === "lowVision") {

        document.documentElement.classList.add("al-low-vision");

        style.textContent = `
            html.al-low-vision body {
                font-size: 120% !important;
                line-height: 1.7 !important;
            }

            html.al-low-vision body p,
            html.al-low-vision body li,
            html.al-low-vision body label,
            html.al-low-vision body input,
            html.al-low-vision body button,
            html.al-low-vision body a {
                font-size: max(18px, 1.15em) !important;
                line-height: 1.7 !important;
            }

            html.al-low-vision body a {
                text-decoration: underline !important;
                font-weight: bold !important;
            }

            html.al-low-vision body h1 {
                font-size: 2.2em !important;
            }

            html.al-low-vision body h2 {
                font-size: 1.8em !important;
            }

            html.al-low-vision body h3 {
                font-size: 1.5em !important;
            }

            html.al-low-vision body p,
            html.al-low-vision body li {
                color: #171717 !important;
            }
        `;
    }

    // ======================================
    // 3. FOCUS MODE
    // ======================================

    if (mode === "focus") {

        document.documentElement.classList.add("al-focus");

        let candidates = Array.from(
            document.querySelectorAll("main, article")
        );

        if (candidates.length === 0) {
            candidates = Array.from(
                document.querySelectorAll("div, section")
            );
        }

        const content = candidates
            .filter(element => {
                const text = element.innerText || "";
                const rect = element.getBoundingClientRect();

                return text.length > 200 &&
                    rect.width > 250 &&
                    rect.height > 100;
            })
            .sort((a, b) =>
                (b.innerText || "").length -
                (a.innerText || "").length
            )[0];

        if (content) {
            content.setAttribute("data-al-focus", "true");
        }

        style.textContent = `
            html.al-focus body {
                background: #F0EDF5 !important;
            }

            [data-al-focus="true"] {
                max-width: 800px !important;
                margin: 30px auto !important;
                padding: 35px !important;
                background: #FFFFFF !important;
                color: #25202D !important;
                border-radius: 14px !important;
                box-shadow: 0 4px 25px rgba(0,0,0,0.10) !important;
                font-size: 18px !important;
                line-height: 1.8 !important;
            }

            [data-al-focus="true"] p,
            [data-al-focus="true"] li {
                line-height: 1.8 !important;
                margin-bottom: 12px !important;
            }
        `;
    }

    // ======================================
    // 4. HIGH CONTRAST SUPPORT
    // ======================================

    if (mode === "highContrast") {

        document.documentElement.classList.add(
            "al-high-contrast"
        );

        style.textContent = `
            html.al-high-contrast body,
            html.al-high-contrast body *:not(img):not(video):not(canvas):not(svg):not(path) {
                background-color: #000000 !important;
                color: #FFFF00 !important;
                border-color: #FFFF00 !important;
                text-shadow: none !important;
                box-shadow: none !important;
            }

            html.al-high-contrast body a {
                color: #FFFF00 !important;
                text-decoration: underline !important;
                font-weight: bold !important;
            }

            html.al-high-contrast body button,
            html.al-high-contrast body input,
            html.al-high-contrast body select,
            html.al-high-contrast body textarea {
                background: #000000 !important;
                color: #FFFF00 !important;
                border: 2px solid #FFFF00 !important;
            }

            html.al-high-contrast body img,
            html.al-high-contrast body video {
                background: transparent !important;
            }
        `;
    }

    document.head.appendChild(style);
}

// ==========================================
// 5. TEXT TO SPEECH
// ==========================================

function startReading(rate) {

    if (!("speechSynthesis" in window)) {
        return;
    }

    window.speechSynthesis.cancel();

    const text = document.body.innerText
        .replace(/\s+/g, " ")
        .trim();

    if (!text) return;

    const chunks = text.match(/.{1,180}(?:\s|$)/g) || [text];

    let index = 0;

    function speakNext() {

        if (index >= chunks.length) {
            return;
        }

        const utterance = new SpeechSynthesisUtterance(
            chunks[index].trim()
        );

        utterance.rate = Math.max(0.5, Math.min(2, rate));
        utterance.lang = document.documentElement.lang || "en-US";

        utterance.onend = function () {
            index++;
            speakNext();
        };

        window.speechSynthesis.speak(utterance);
    }

    speakNext();
}

// ==========================================
// READ BUTTON
// ==========================================

readButton.addEventListener("click", async function () {
    await runOnPage(startReading, [
        Number(speedSelect.value)
    ]);
});

// ==========================================
// PAUSE / RESUME BUTTON
// ==========================================

pauseButton.addEventListener("click", async function () {
    await runOnPage(function () {

        if (window.speechSynthesis.speaking) {

            if (window.speechSynthesis.paused) {
                window.speechSynthesis.resume();
            } else {
                window.speechSynthesis.pause();
            }
        }
    });
});

// ==========================================
// STOP BUTTON
// ==========================================

stopButton.addEventListener("click", async function () {
    await runOnPage(function () {
        window.speechSynthesis.cancel();
    });
});
