function generateInteractiveQuiz() {
    let input = getAIInput();
    if (input === null) return;

    let aiOutput = document.getElementById("aiOutput");
    if (!aiOutput) return;

    let sentences = input.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [input];

    let stopWords = [
        "about", "these", "those", "their", "there", "which", "where",
        "while", "could", "would", "should", "every", "other", "after",
        "before", "because", "between", "through", "being", "using",
        "often", "also", "from", "that", "this", "with"
    ];

    let questions = [];

    // Create up to five fill-in-the-blank questions.
    for (let i = 0; i < sentences.length && questions.length < 5; i++) {
        let sentence = sentences[i].trim();
        let words = sentence.match(/[A-Za-z][A-Za-z'-]*/g) || [];
        let targetWord = "";

        for (let j = 0; j < words.length; j++) {
            let cleanWord = words[j].replace(/[^a-zA-Z]/g, "");

            if (
                cleanWord.length >= 5 &&
                stopWords.indexOf(cleanWord.toLowerCase()) === -1
            ) {
                targetWord = cleanWord;
                break;
            }
        }

        if (targetWord) {
            let blankedSentence = sentence.replace(
                new RegExp(
                    "\\b" + targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b",
                    "i"
                ),
                "________"
            );

            questions.push({
                question: blankedSentence,
                answer: targetWord
            });
        }
    }

    aiOutput.innerHTML = "";

    let heading = document.createElement("h3");
    heading.textContent = "Interactive Practice Quiz";
    aiOutput.appendChild(heading);

    if (questions.length === 0) {
        let message = document.createElement("p");
        message.textContent =
            "There is not enough text to create questions. Please enter a few more detailed sentences.";
        aiOutput.appendChild(message);
        return;
    }

    let instructions = document.createElement("p");
    instructions.textContent =
        "Fill in each blank and click Submit Quiz to check your answers.";
    aiOutput.appendChild(instructions);

    let quizForm = document.createElement("div");
    quizForm.className = "quiz-form";

    let answerInputs = [];

    questions.forEach(function(question, index) {
        let card = document.createElement("div");
        card.className = "quiz-card";

        let questionText = document.createElement("p");
        questionText.textContent =
            "Q" + (index + 1) + ". " + question.question;

        card.appendChild(questionText);

        let answerInput = document.createElement("input");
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

        let feedback = document.createElement("p");
        feedback.className = "quiz-feedback";
        feedback.setAttribute("aria-live", "polite");

        card.appendChild(feedback);
        quizForm.appendChild(card);
    });

    let submitButton = document.createElement("button");
    submitButton.type = "button";
    submitButton.className = "primary-button";
    submitButton.textContent = "Submit Quiz";

    let result = document.createElement("div");
    result.className = "quiz-result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");

    let retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "secondary-button";
    retryButton.textContent = "Try Again";
    retryButton.hidden = true;

    // Check answers and calculate the score.
    submitButton.addEventListener("click", function() {
        let score = 0;

        questions.forEach(function(question, index) {
            let userAnswer = answerInputs[index].value.trim().toLowerCase();
            let correctAnswer = question.answer.toLowerCase();

            let feedback =
                answerInputs[index].parentElement.querySelector(
                    ".quiz-feedback"
                );

            let isCorrect =
                userAnswer.replace(/[^a-z]/g, "") ===
                correctAnswer.replace(/[^a-z]/g, "");

            answerInputs[index].disabled = true;

            answerInputs[index].classList.toggle("correct", isCorrect);
            answerInputs[index].classList.toggle("incorrect", !isCorrect);

            if (isCorrect) {
                score++;

                feedback.textContent = "Correct!";
                feedback.className =
                    "quiz-feedback correct-feedback";
            } else {
                feedback.textContent =
                    "Correct answer: " + question.answer;

                feedback.className =
                    "quiz-feedback incorrect-feedback";
            }
        });

        result.textContent =
            "Your score: " + score + " out of " + questions.length +
            ". " +
            (score === questions.length
                ? "Excellent work!"
                : "Review the answers and keep practising!");

        submitButton.disabled = true;
        retryButton.hidden = false;
    });

    // Reset the quiz for another attempt.
    retryButton.addEventListener("click", function() {
        answerInputs.forEach(function(answerInput) {
            answerInput.value = "";
            answerInput.disabled = false;

            answerInput.classList.remove("correct", "incorrect");

            let feedback =
                answerInput.parentElement.querySelector(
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