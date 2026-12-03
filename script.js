);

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
    document.getElementById("screen-start").style.display = "block";return;
    }

    let qText = currentQuestions[questionIndex];
    document.getElementById("q-number").innerText = "Вопрос " + (questionIndex + 1) + " из " + currentQuestions.length;
    document.getElementById("question-text").innerText = qText;
    document.getElementById("user-speech-live").innerText = "Ждите, бот говорит...";
    document.getElementById("status-text").innerText = "Бот читает вопрос...";

    window.speechSynthesis.cancel();
    let voice = new SpeechSynthesisUtterance(qText);
    voice.lang = "ru-RU";

    // Когда бот дочитал вопрос, включаем микрофон и оба таймера
    voice.onend = function() {
        document.getElementById("status-text").innerText = "Говорите! Время пошло:";
        document.getElementById("user-speech-live").innerText = "";
        try { recognition.start(); } catch(e) {}
        
        startRandomTimer();
        startSilenceTracker(); // Запускаем слежку за молчанием!
    };

    window.speechSynthesis.speak(voice);
}

// Слежка за тем, сколько человек молчит
function startSilenceTracker() {
    lastSpeechTime = Date.now();
    isPausedRightNow = false;

    // Проверяем каждую секунду (1000 мс)
    silenceTimerId = setInterval(function() {
        // Считаем, сколько секунд прошло с последнего слова
        let secondsSilent = Math.floor((Date.now() - lastSpeechTime) / 1000);

        // Если человек молчит больше 3 секунд
        if (secondsSilent >= 3) {
            totalSilenceSeconds = totalSilenceSeconds + 1;
            document.getElementById("status-text").innerText = "Вы молчите уже " + secondsSilent + " сек.! Отвечайте...";

            // Засчитываем одну затянутую паузу (чтобы не считать её каждую секунду заново)
            if (isPausedRightNow == false) {
                longPausesCount = longPausesCount + 1;
                isPausedRightNow = true;
            }
        }
    }, 1000);
}

// Рандомный таймер от 15 до 30 секунд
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
    clearInterval(silenceTimerId);
    try { recognition.stop(); } catch(e) {}
    
    if (currentAnswer != "") {
        allAnswersText = allAnswersText + currentAnswer;
    }
    showResults();
}

// Показ результатов, пауз и Топ-5 слов
function showResults() {
    clearInterval(timerId);
    clearInterval(silenceTimerId);
    try { recognition.stop(); } catch(e) {}

    document.getElementById("screen-interview").style.display = "none";
    document.getElementById("screen-result").style.display = "block";

    // Выводим статистику молчания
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
    let totalFillers = 0; // Счетчик слов и звуков-паразитовfor (let i = 0; i < wordsArray.length; i++) {
        let word = wordsArray[i].trim();
        if (word != "") {
            // Проверяем, является ли слово звуком-паразитом из нашего списка
            if (fillerWords.includes(word)) {
                totalFillers = totalFillers + 1;
            }

            // Считаем общую частоту всех слов для Топ-5
            if (wordCounts[word] == undefined) {
                wordCounts[word] = 1;
            } else {
                wordCounts[word] = wordCounts[word] + 1;
            }
        }
    }

    // Выводим количество звуков-паразитов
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

// Кнопка "Попробовать еще раз"
function restart() {
    document.getElementById("screen-result").style.display = "none";
    document.getElementById("screen-start").style.display = "block";
}
