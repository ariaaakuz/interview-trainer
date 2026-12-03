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

let lastSpeechTime = 0;
let totalSilenceSeconds = 0;
let longPausesCount = 0;
let isPausedRightNow = false;

// Загружаем список всех доступных голосов в браузере
let availableVoices = [];
function loadVoices() {
    availableVoices = window.speechSynthesis.getVoices();
}
loadVoices();
window.speechSynthesis.onvoiceschanged = loadVoices;

// Функция подбирает самый естественный русский голос (мужской или женский)
function getBestRussianVoice(gender) {
    let ruVoices = [];
    for (let i = 0; i < availableVoices.length; i++) {
        if (availableVoices[i].lang.includes("ru")) {
            ruVoices.push(availableVoices[i]);
        }
    }

    if (gender == "male") {
        // Ищем известные мужские русские голоса (Dmitry, Pavel, Maxim, Yuri)
        for (let i = 0; i < ruVoices.length; i++) {
            let name = ruVoices[i].name.toLowerCase();
            if (name.includes("dmitry") || name.includes("pavel") || name.includes("maxim") || name.includes("yuri") || name.includes("муж")) {
                return ruVoices[i];
            }
        }
    } else {
        // Ищем известные естественные женские голоса (Svetlana, Irina, Milena, Google)
        for (let i = 0; i < ruVoices.length; i++) {
            let name = ruVoices[i].name.toLowerCase();
            if (name.includes("svetlana") || name.includes("irina") || name.includes("milena") || name.includes("google") || name.includes("жен")) {
                return ruVoices[i];
            }
        }
    }

    // Если точное имя не найдено, берем первый попавшийся русский голос
    if (ruVoices.length > 0) {
        return ruVoices[0];
    }
    return null;
}

// Подключаем распознавание речи
let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "ru-RU";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = function(event) {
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

function askNext() {
    clearInterval(timerId);
    clearInterval(silenceTimerId);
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

    // Определяем выбранный пол голоса
    let selectedGender = document.getElementById("voice-gender").value;
    
    // Выбираем живой нейросетевой голос: Tatyana (женский) или Maxim (мужской)
    let voiceName = "Tatyana";
    if (selectedGender == "male") {
        voiceName = "Maxim";
    }

    // Формируем ссылку на живую озвучку текста
    let audioUrl = "https://streamelements.com" + voiceName + "&text=" + encodeURIComponent(qText);
    let audio = new Audio(audioUrl);

    // Когда живой голос договорил — включаем микрофон и таймер
    audio.onended = function() {
        startAnswerPhase();
    };

    // Если вдруг нет интернета, включаем запасной встроенный голос браузера
    audio.onerror = function() {
        window.speechSynthesis.cancel();
        let fallbackVoice = new SpeechSynthesisUtterance(qText);
        fallbackVoice.lang = "ru-RU";
        if (selectedGender == "male") {
            fallbackVoice.pitch = 0.6; // Сильно понижаем тон для мужского эффекта
        }
        fallbackVoice.onend = function() {
            startAnswerPhase();
        };
        window.speechSynthesis.speak(fallbackVoice);
    };

    audio.play();
}
function askNext() {
    clearInterval(timerId);
    clearInterval(silenceTimerId);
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

    window.speechSynthesis.cancel();
    let voice = new SpeechSynthesisUtterance(qText);
    voice.lang = "ru-RU";

    // Применяем выбранный пол голоса и делаем интонацию более живой
    let selectedGender = document.getElementById("voice-gender").value;
    let chosenVoice = getBestRussianVoice(selectedGender);
    
    if (chosenVoice != null) {
        voice.voice = chosenVoice;
    }

    // Если в системе нет отдельного мужского голоса, немного понижаем тон для мужского и делаем плавнее для женского
    if (selectedGender == "male") {
        voice.pitch = 0.85; // Более низкий, уверенный тембр
        voice.rate = 0.96;  // Спокойный темп речи
    } else {
        voice.pitch = 1.05; // Мягкий, естественный тембр
        voice.rate = 0.98;
    }

    voice.onend = function() {
        startAnswerPhase();
    };

    voice.onerror = function() {
        startAnswerPhase();
    };

    window.speechSynthesis.speak(voice);
}

function startAnswerPhase() {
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
    window.speechSynthesis.cancel();
    questionIndex = questionIndex + 1;
    askNext();
}

function stopAll() {
    window.speechSynthesis.cancel();
    clearInterval(timerId);
    clearInterval(silenceTimerId);
    if (recognition) {
        try { recognition.stop(); } catch(e) {}
    }
    
    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer;
    }
    showResults();
}

function showResults() {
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
document.getElementById("screen-result").style.display = "none";
document.getElementById("screen-start").style.display = "block";
}
