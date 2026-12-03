// База готовых вопросов для разных профессий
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

// Переменные для работы программы
let currentQuestions = [];
let questionIndex = 0;
let timerId = null;
let allAnswersText = "";
let currentAnswer = "";

// Подключаем встроенное в браузер распознавание речи
let SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = new SpeechRecognition();
recognition.lang = "ru-RU";
recognition.continuous = true;
recognition.interimResults = true;

// Когда микрофон слышит слова, записываем их на экран
recognition.onresult = function(event) {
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

// Показываем или прячем поле для своих вопросов
function checkCustom() {
    let choice = document.getElementById("prof-select").value;
    let block = document.getElementById("my-questions-block");
    
    if (choice == "my_own") {
        block.style.display = "block";
    } else {
        block.style.display = "none";
    }
}

// Начало собеседования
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
        // Делим текст по строчкам
        currentQuestions = text.split("\n");
    }

    // Обнуляем прошлые результаты
    questionIndex = 0;
    allAnswersText = "";
    currentAnswer = "";

    // Меняем экраны
    document.getElementById("screen-start").style.display = "none";
    document.getElementById("screen-interview").style.display = "block";

    askNext();
}

// Функция задает вопрос и запускает озвучку
function askNext() {
    clearInterval(timerId);
    try { recognition.stop(); } catch(e) {}

    // Сохраняем ответ на прошлый вопрос
    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer + ". ";
        currentAnswer = "";
    }

    // Если вопросы кончились — переходим к итогам
    if (questionIndex >= currentQuestions.length) {
        showResults();
        return;
    }

    let qText = currentQuestions[questionIndex];
    document.getElementById("q-number").innerText = "Вопрос " + (questionIndex + 1) + " из " + currentQuestions.length;
    document.getElementById("question-text").innerText = qText;
    document.getElementById("user-speech-live").innerText = "Ждите, бот говорит...";
    document.getElementById("status-text").innerText = "Бот читает вопрос...";

    // Озвучка вопроса голосом
    window.speechSynthesis.cancel();
    let voice = new SpeechSynthesisUtterance(qText);
    voice.lang = "ru-RU";

    // Когда бот дочитал вопрос, включаем микрофон и таймер
    voice.onend = function() {
        document.getElementById("status-text").innerText = "Говорите! Время пошло:";
	document.getElementById("user-speech-live").innerText = "";
        try { recognition.start(); } catch(e) {}
        startRandomTimer();
    };

    window.speechSynthesis.speak(voice);
}

// Рандомный таймер от 15 до 30 секунд
function startRandomTimer() {
    // Генерируем случайное число от 15 до 30
    let seconds = Math.floor(Math.random() * 16) + 15;
    document.getElementById("timer").innerText = seconds;

    timerId = setInterval(function() {
        seconds = seconds - 1;
        document.getElementById("timer").innerText = seconds;

        // Если время вышло — перебиваем пользователя следующим вопросом!
        if (seconds <= 0) {
            clearInterval(timerId);
            questionIndex = questionIndex + 1;
            askNext();
        }
    }, 1000);
}

// Кнопка "Следующий вопрос"
function nextQuestion() {
    window.speechSynthesis.cancel();
    questionIndex = questionIndex + 1;
    askNext();
}

// Кнопка "Закончить"
function stopAll() {
    window.speechSynthesis.cancel();
    clearInterval(timerId);
    try { recognition.stop(); } catch(e) {}
    
    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer;
    }
    showResults();
}

// Показ результатов и подсчет Топ-5 слов
function showResults() {
    clearInterval(timerId);
    try { recognition.stop(); } catch(e) {}

    document.getElementById("screen-interview").style.display = "none";
    document.getElementById("screen-result").style.display = "block";

    if (allAnswersText.trim() == "") {
        document.getElementById("final-text").innerText = "Вы ничего не сказали или микрофон не сработал.";
        return;
    }

    document.getElementById("final-text").innerText = allAnswersText;

    // Убираем точки и запятые, переводим все в маленькие буквы
    let cleanText = allAnswersText.toLowerCase();
    cleanText = cleanText.replaceAll(".", "").replaceAll(",", "").replaceAll("!", "").replaceAll("?", "");

    // Разбиваем текст на массив отдельных слов
    let wordsArray = cleanText.split(" ");

    // Считаем, сколько раз встретилось каждое слово
    let wordCounts = {};
    for (let i = 0; i < wordsArray.length; i++) {
        let word = wordsArray[i].trim();
        if (word != "") {
            if (wordCounts[word] == undefined) {
                wordCounts[word] = 1;
            } else {
                wordCounts[word] = wordCounts[word] + 1;
            }
        }
    }

    // Переводим в список для сортировки
    let sortableList = [];
    for (let key in wordCounts) {
        sortableList.push([key, wordCounts[key]]);
    }

    // Сортируем от большего к меньшему
    sortableList.sort(function(a, b) {
        return b[1] - a[1];
    });

    // Выводим первые 5 слов на экран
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

// Кнопка "Попробовать еще раз"
function restart() {
    document.getElementById("screen-result").style.display = "none";
    document.getElementById("screen-start").style.display = "block";
}