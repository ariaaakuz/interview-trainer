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
let currentAudio = null;

let lastSpeechTime = 0;
let totalSilenceSeconds = 0;
let longPausesCount = 0;
let isPausedRightNow = false;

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

// Остановка любого звука бота
function stopBotVoice() {
    window.speechSynthesis.cancel();
    if (currentAudio != null) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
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
    
    // Выбираем живого диктора: oksana (женский) или filipp (мужской)
    let speaker = "oksana";
    if (selectedGender == "male") {
        speaker = "filipp";
    }

    // Формируем прямую ссылку на генерацию живой речи
    let url = "https://yandex.net" + encodeURIComponent(qText) + "&lang=ru_RU&format=mp3&speaker=" + speaker;
    currentAudio = new Audio(url);

    currentAudio.onended = function() {
        if (!isFinished) {
            startAnswerPhase();
        }
    };

    // Запасной вариант, если внешний аудио-поток заблокирован браузером
    currentAudio.onerror = function() {
        useFallbackVoice(qText, selectedGender);
    };

    currentAudio.play().catch(function() {
        useFallbackVoice(qText, selectedGender);
    });
}

function useFallbackVoice(qText, selectedGender) {
    if (isFinished) return;
    window.speechSynthesis.cancel();
    let utterance = new SpeechSynthesisUtterance(qText);
    utterance.lang = "ru-RU";

    if (selectedGender == "male") {
        utterance.pitch = 0.45; // Сильное понижение тона для отчетливого мужского звучания
        utterance.rate = 0.92;
    } else {
        utterance.pitch = 1.15;
        utterance.rate = 1.0;
    }

    utterance.onend = function() {
        if (!isFinished) {
            startAnswerPhase();
        }
    };

    utterance.onerror = function() {
        if (!isFinished) {
            startAnswerPhase();
        }
    };

    window.speechSynthesis.speak(utterance);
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

    let cleanText = allAnswersText.toLowerCase();
    cleanText = cleanText.replaceAll(".", "").replaceAll(",", "").replaceAll("!", "").replaceAll("?", "");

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
