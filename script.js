let questionsIT = [
    "Расскажите о вашем самом интересном проекте в программировании.",
    "Что вы делаете, если в коде возникла сложная ошибка?",
    "Почему вы решили развиваться в сфере IT?"
];

let questionsManager = [
    "Как вы решаете споры и конфликты в команде?",
    "Что делать, если команда не успевает сдать проект в срок?",
    "Каким должен быть идеальный руководитель?"
];

let questionsGeneral = [
    "Расскажите немного о себе и своих увлечениях.",
    "Назовите ваши главные сильные стороны.",
    "Кем вы видите себя через пять лет?"
];

let fillerWords = ["э", "ээ", "эээ", "м", "мм", "ммм", "а", "аа", "ааа", "ну", "типа", "короче", "как бы"];

let currentQuestions = [];
let questionIndex = 0;
let timerId = null;
let silenceTimerId = null;
let allAnswersText = "";
let currentAnswer = "";
let isFinished = false;

let lastSpeechTime = 0;
let totalSilenceSeconds = 0;
let longPausesCount = 0;
let isPausedRightNow = false;

// Загрузка системных голосов (на случай запасного режима)
let availableVoices = [];
function loadVoices() {
    availableVoices = window.speechSynthesis.getVoices();
}
loadVoices();
window.speechSynthesis.onvoiceschanged = loadVoices;

function getBestSystemVoice(gender) {
    let ruVoices = [];
    for (let i = 0; i < availableVoices.length; i++) {
        if (availableVoices[i].lang.includes("ru")) {
            ruVoices.push(availableVoices[i]);
        }
    }

    if (gender == "male") {
        for (let i = 0; i < ruVoices.length; i++) {
            let name = ruVoices[i].name.toLowerCase();
            if (name.includes("dmitry") || name.includes("pavel") || name.includes("maxim") || name.includes("yuri") || name.includes("муж")) {
                return ruVoices[i];
            }
        }
    } else {
        for (let i = 0; i < ruVoices.length; i++) {
            let name = ruVoices[i].name.toLowerCase();
            if (name.includes("svetlana") || name.includes("irina") || name.includes("milena") || name.includes("google") || name.includes("жен")) {
                return ruVoices[i];
            }
        }
    }

    if (ruVoices.length > 0) {
        return ruVoices[0];
    }
    return null;
}

// Подключение распознавания речи
let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "ru-RU";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = function(event) {
        if (isFinished) return;

        lastSpeechTime = Date.now();
        isPausedRightNow = false;

        let tempText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
                currentAnswer = currentAnswer + event.results[i][0].transcript + " ";
            } else {
                tempText = tempText + event.results[i][0].transcript;
            }
        }
        document.getElementById("user-speech-live").innerText = currentAnswer + tempText;
    };

    recognition.onerror = function(event) {
        console.log("Ошибка микрофона: " + event.error);
    };
}

// Полная остановка любого звука бота
function stopBotVoice() {
    window.speechSynthesis.cancel();
    if (window.responsiveVoice) {
        responsiveVoice.cancel();
    }
}

function checkCustom() {
    let choice = document.getElementById("prof-select").value;
    let block = document.getElementById("my-questions-block");
    
    if (choice == "my_own") {
        block.style.display = "block";
    } else {
        block.style.display = "none";
    }
}

function startTest() {
    let choice = document.getElementById("prof-select").value;

    if (choice == "it") {
        currentQuestions = questionsIT;
    } else if (choice == "manager") {
        currentQuestions = questionsManager;
    } else if (choice == "general") {
        currentQuestions = questionsGeneral;
    } else if (choice == "my_own") {
        let text = document.getElementById("my-questions-input").value;
        if (text.trim() == "") {
            alert("Вы не ввели ни одного вопроса!");
            return;
        }
        currentQuestions = text.split("\n");
    }

    isFinished = false;
    questionIndex = 0;
    allAnswersText = "";
    currentAnswer = "";
    totalSilenceSeconds = 0;
    longPausesCount = 0;

    document.getElementById("screen-start").style.display = "none";
    document.getElementById("screen-interview").style.display = "block";

    askNext();
}

function askNext() {
    if (isFinished) return;

    clearInterval(timerId);
    clearInterval(silenceTimerId);
    stopBotVoice();

    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }

    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer + ". ";
        currentAnswer = "";
    }

    if (questionIndex >= currentQuestions.length) {
        showResults();
        return;
    }

    let qText = currentQuestions[questionIndex];
    document.getElementById("q-number").innerText = "Вопрос " + (questionIndex + 1) + " из " + currentQuestions.length;
    document.getElementById("question-text").innerText = qText;
    document.getElementById("user-speech-live").innerText = "Ждите, бот говорит...";
    document.getElementById("status-text").innerText = "Бот читает вопрос...";

    let selectedGender = document.getElementById("voice-gender").value;
    let voiceType = "Russian Female";
    if (selectedGender == "male") {
        voiceType = "Russian Male";
    }

    // Пробуем озвучить живым голосом ResponsiveVoice
    if (window.responsiveVoice && responsiveVoice.voiceSupport()) {
        responsiveVoice.speak(qText, voiceType, {
            rate: 1.0,
            onend: function() {
                if (!isFinished) {
                    startAnswerPhase();
                }
            },
            onerror: function() {
                useSystemVoice(qText, selectedGender);
            }
        });
    } else {
        useSystemVoice(qText, selectedGender);
    }
}

function useSystemVoice(qText, selectedGender) {
    if (isFinished) return;
    window.speechSynthesis.cancel();
    let voice = new SpeechSynthesisUtterance(qText);
    voice.lang = "ru-RU";

    let chosenVoice = getBestSystemVoice(selectedGender);
    if (chosenVoice != null) {
        voice.voice = chosenVoice;
    }

    if (selectedGender == "male") {
        voice.pitch = 0.75;
        voice.rate = 0.96;
    } else {
        voice.pitch = 1.05;
        voice.rate = 0.98;
    }

    voice.onend = function() {
        if (!isFinished) {
            startAnswerPhase();
        }
    };

    voice.onerror = function() {
        if (!isFinished) {
            startAnswerPhase();
        }
    };

    window.speechSynthesis.speak(voice);
}

function startAnswerPhase() {
    if (isFinished) return;
    document.getElementById("status-text").innerText = "Говорите! Время пошло:";
    document.getElementById("user-speech-live").innerText = "";
    if (recognition) {
        try { recognition.start(); } catch(e) {}
    }
    startRandomTimer();
    startSilenceTracker();
}

function startSilenceTracker() {
    lastSpeechTime = Date.now();
    isPausedRightNow = false;

    silenceTimerId = setInterval(function() {
        if (isFinished) {
            clearInterval(silenceTimerId);
            return;
        }

        let secondsSilent = Math.floor((Date.now() - lastSpeechTime) / 1000);

        if (secondsSilent >= 3) {
            totalSilenceSeconds = totalSilenceSeconds + 1;
            document.getElementById("status-text").innerText = "Вы молчите уже " + secondsSilent + " сек.! Отвечайте...";

            if (isPausedRightNow == false) {
                longPausesCount = longPausesCount + 1;
                isPausedRightNow = true;
            }
        }
    }, 1000);
}

function startRandomTimer() {
    let seconds = Math.floor(Math.random() * 16) + 15;
    document.getElementById("timer").innerText = seconds;

    timerId = setInterval(function() {
        if (isFinished) {
            clearInterval(timerId);
            return;
        }

        seconds = seconds - 1;
        document.getElementById("timer").innerText = seconds;

        if (seconds <= 0) {
            clearInterval(timerId);
            clearInterval(silenceTimerId);
            questionIndex = questionIndex + 1;
            askNext();
        }
    }, 1000);
}

function nextQuestion() {
    stopBotVoice();
    questionIndex = questionIndex + 1;
    askNext();
}

function stopAll() {
    isFinished = true;
    stopBotVoice();
    clearInterval(timerId);
    clearInterval(silenceTimerId);
    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }
    
    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer;
        currentAnswer = "";
    }
    showResults();
}

function showResults() {
    isFinished = true;
    stopBotVoice();
    clearInterval(timerId);
    clearInterval(silenceTimerId);
    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }

    document.getElementById("screen-interview").style.display = "none";
    document.getElementById("screen-result").style.display = "block";

    document.getElementById("pause-count").innerText = longPausesCount;
    document.getElementById("silence-time").innerText = totalSilenceSeconds;

    if (allAnswersText.trim() == "") {
        document.getElementById("final-text").innerText = "Вы ничего не сказали или микрофон не сработал.";
        document.getElementById("filler-count").innerText = "0";
        document.getElementById("top-5-list").innerHTML = "";
        return;
    }

    document.getElementById("final-text").innerText = allAnswersText;

    let cleanText = cleanText.replaceAll(".", "").replaceAll(",", "").replaceAll("!", "").replaceAll("?", "");

    let wordsArray = cleanText.split(" ");
    let wordCounts = {};
    let totalFillers = 0;

    for (let i = 0; i < wordsArray.length; i++) {
        let word = wordsArray[i].trim();
        if (word != "") {
            if (fillerWords.includes(word)) {
                totalFillers = totalFillers + 1;
            }

            if (wordCounts[word] == undefined) {
                wordCounts[word] = 1;
            } else {
                wordCounts[word] = wordCounts[word] + 1;
            }
        }
    }

    document.getElementById("filler-count").innerText = totalFillers;

    let sortableList = [];
    for (let key in wordCounts) {
        sortableList.push([key, wordCounts[key]]);
    }

    sortableList.sort(function(a, b) {
        return b[1] - a[1];
    });

    let listElement = document.getElementById("top-5-list");
    listElement.innerHTML = "";

    let limit = 5;
    if (sortableList.length < 5) {
        limit = sortableList.length;
    }

    for (let i = 0; i < limit; i++) {
        let item = document.createElement("li");
        item.innerText = "Слово «" + sortableList[i][0] + "» — сказано " + sortableList[i][1] + " раз(а)";
        listElement.appendChild(item);
    }
}

function restart() {
    isFinished = false;
    stopBotVoice();
    document.getElementById("screen-result").style.display = "none";
    document.getElementById("screen-start").style.display = "block";
}
