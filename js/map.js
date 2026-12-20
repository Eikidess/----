(function () {
    "use strict";

    // Елементи сторінки
    const { $, surnames, regionNames, formatNumber, loadMap } = window.Site;

    const regionNameEl = $("#region-name");
    const infoPanel = $("#infoContent");
    const inputEl = $("#surnameInput");
    const searchBtn = $("#searchBtn");
    const suggestionsEl = $("#suggestions");
    const mapObject = $("#ukraineMap");

    // Заголовок над картою за замовчуванням
    const DEFAULT_HEADING = "Наведіть курсор на область або введіть прізвище";

    // Скільки підказок показувати під полем пошуку
    const MAX_SUGGESTIONS = 8;

    // Цікаві факти (показуються до пошуку)
    const FUN_FACTS = [
        "Українські прізвища часто пов’язані з професіями. Наприклад, прізвища Мельник, Коваль, Бондар та Швець походять від назв ремесел і професій.",
        "Суфікс -енко є одним із найхарактерніших для українських прізвищ. Спочатку він часто вказував на походження людини від батька або предка: наприклад, Петренко — син Петра.",
        "Прізвище могло виникнути з прізвиська. Особливості зовнішності, характеру чи поведінки людини могли стати основою для майбутнього родового прізвища.",
        "Одне й те саме прізвище може мати кілька версій походження. Для точного визначення його етимології іноді потрібно враховувати історичні документи, місцевість та мовні особливості.",
        "Поширення прізвища може змінюватися з часом. Війни, переселення, міграції та зміни державних кордонів впливали на те, де сьогодні живуть носії певного прізвища.",
        "Деякі українські прізвища походять від назв населених пунктів або географічних об’єктів. Такі прізвища могли вказувати на місце, звідки походила людина або її родина.",
        "Прізвища від назв тварин і рослин також поширені в українській антропонімії. Вони могли виникнути від прізвиськ, пов’язаних із зовнішністю, поведінкою чи певними асоціаціями.",
        "Прізвище — це своєрідний історичний слід. У ньому можуть зберігатися відомості про заняття предків, місце їхнього проживання, особливості зовнішності або навіть давні особові імена.",
        "У різних регіонах України можуть переважати різні моделі творення прізвищ. На їхнє формування впливали місцеві мовні традиції, історія регіону та контакти з іншими мовами.",
        "Дослідження прізвищ поєднує кілька наук. Для вивчення їхнього походження використовують знання з мовознавства, історії, географії, генеалогії та антропоніміки."
    ];

    // П’ять палітр кольорів для карти
    const HEAT_PALETTES = {
        orange: [
            { stop: 0, color: [255, 248, 235] },
            { stop: 0.5, color: [255, 179, 71] },
            { stop: 1, color: [196, 58, 38] }
        ],
        blue: [
            { stop: 0, color: [235, 245, 255] },
            { stop: 0.5, color: [93, 156, 236] },
            { stop: 1, color: [21, 67, 138] }
        ],
        pink: [
            { stop: 0, color: [255, 240, 246] },
            { stop: 0.5, color: [244, 114, 182] },
            { stop: 1, color: [157, 23, 77] }
        ],
        green: [
            { stop: 0, color: [240, 250, 235] },
            { stop: 0.5, color: [110, 190, 90] },
            { stop: 1, color: [27, 94, 32] }
        ],
        yellow: [
            { stop: 0, color: [255, 253, 230] },
            { stop: 0.5, color: [250, 204, 21] },
            { stop: 1, color: [161, 98, 7] }
        ]
    };
    const PALETTE_NAMES = Object.keys(HEAT_PALETTES);

    // Поточний стан сторінки
    let regions = [];
    let currentResult = null;
    let currentRegionView = null;
    let currentPaletteName = null;

    // Заголовок над картою
    function regionLabel(region) {
        return regionNames[region.id] || region.id;
    }

    function idleHeading() {
        if (currentResult) {
            return `Поширення прізвища «${currentResult.surname}»`;
        }
        if (currentRegionView) {
            return `Популярні прізвища: ${regionNames[currentRegionView] || currentRegionView}`;
        }
        return DEFAULT_HEADING;
    }

    function setInsight(text) {
        const insight = $("#regionInsight");
        if (insight) {
            insight.textContent = text;
        }
    }

    // Цікавий факт на початку
    function showPlaceholder() {
        // Алгоритм «випадковий вибір»: Math.random() дає число від 0 до 1,
        // множимо на кількість фактів і відкидаємо дріб (Math.floor) — виходить номер факту.
        const fact = FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)];
        infoPanel.innerHTML = `<p class="info-placeholder info-fact">${fact}</p>`;
    }

    // Вибір палітри (щоразу нова)
    function pickNextPalette() {
        // Алгоритм «нова палітра щоразу інша»: виключаємо поточну й випадково беремо одну з решти.
        const choices = PALETTE_NAMES.filter((name) => name !== currentPaletteName);
        currentPaletteName = choices[Math.floor(Math.random() * choices.length)];
        return HEAT_PALETTES[currentPaletteName];
    }

    // Колір області залежно від частки носіїв
    function heatColor(ratio, stops) {
        // Алгоритм «колір за часткою»: обмежуємо частку межами від 0 до 1 і шукаємо відрізок палітри, до якого вона належить.
        const clamped = Math.max(0, Math.min(1, ratio));
        let lower = stops[0];
        let upper = stops[stops.length - 1];

        for (let i = 0; i < stops.length - 1; i++) {
            if (clamped >= stops[i].stop && clamped <= stops[i + 1].stop) {
                lower = stops[i];
                upper = stops[i + 1];
                break;
            }
        }

        // Формула (2.3): u = (t − t₁) / (t₂ − t₁);  C = round(C₁ + (C₂ − C₁) · u) — окремо для R, G і B.
        const local = (clamped - lower.stop) / (upper.stop - lower.stop);
        const rgb = lower.color.map((channel, i) => Math.round(channel + (upper.color[i] - channel) * local));
        return `rgb(${rgb.join(", ")})`;
    }

    // Розфарбування карти
    function colorRegions(result) {
        if (!result) {
            regions.forEach((path) => {
                path.style.fill = "";
            });
            return;
        }

        const stops = pickNextPalette();
        // Алгоритм «частка від найбільшого», формула (2.2): t = n / M, де M — найбільша кількість носіїв серед областей;
        // одиниця в Math.max захищає від ділення на нуль.
        const maxCount = Math.max(...Object.values(result.regions), 1);

        regions.forEach((path) => {
            const count = result.regions[path.id] || 0;
            path.style.fill = heatColor(count / maxCount, stops);
        });
    }

    // Панель відомостей про прізвище
    function renderInfo(result) {
        if (!result) {
            infoPanel.innerHTML = `
                <h2>Прізвище не знайдено</h2>
                <p>Дані про це прізвище ще не додані до набору даних.</p>
                <p id="regionInsight" class="region-insight"></p>`;
            return;
        }

        infoPanel.innerHTML = `
            <h2>${result.surname}</h2>
            <p><b>Походження:</b> ${result.origin}</p>
            <p><b>Тип:</b> ${result.type}</p>
            <p><b>Суфікс:</b> ${result.suffix}</p>
            <p><b>Найбільше поширення:</b> ${result.region}</p>
            <p><b>Кількість носіїв:</b> ${result.count}</p>
            <p id="regionInsight" class="region-insight"></p>`;
    }

    // Панель відомостей про область (по кліку)
    function regionRanking(regionId) {
        return surnames
            .map((item) => ({ surname: item.surname, count: item.regions[regionId] || 0 }))
            // Алгоритм «рейтинг прізвищ області»: сортування за спаданням кількості носіїв (перше — найпоширеніше).
            .sort((a, b) => b.count - a.count);
    }

    function renderRegionInfo(region) {
        const label = regionLabel(region);
        const ranking = regionRanking(region.id);

        if (ranking.length === 0 || ranking[0].count === 0) {
            infoPanel.innerHTML = `
                <h2>${label}</h2>
                <p>Дані про прізвища в цьому регіоні відсутні.</p>`;
            return;
        }

        const [top, ...others] = ranking;
        const othersHtml = others
            .slice(0, 5)
            .map((entry) => `<li>${entry.surname} — ${formatNumber(entry.count)}</li>`)
            .join("");

        infoPanel.innerHTML = `
            <h2>${label}</h2>
            <p><b>Найпоширеніше прізвище:</b> ${top.surname}</p>
            <p><b>Кількість носіїв:</b> ${formatNumber(top.count)}</p>
            <p><b>Також популярні прізвища в регіоні:</b></p>
            <ul class="region-surname-list">${othersHtml}</ul>
            <p id="regionInsight" class="region-insight"></p>`;
    }

    // Пошук і підказки
    function hideSuggestions() {
        suggestionsEl.hidden = true;
        suggestionsEl.innerHTML = "";
    }

    function searchSurname() {
        hideSuggestions();

        // Алгоритм «точний пошук»: збіг шукаємо без урахування великих і малих літер.
        const query = inputEl.value.trim().toLowerCase();
        if (!query) {
            // Порожнє поле: повертаємо початковий стан сторінки
            currentResult = null;
            colorRegions(null);
            showPlaceholder();
            regionNameEl.textContent = idleHeading();
            return;
        }
        const result = surnames.find((item) => item.surname.toLowerCase() === query) || null;

        currentResult = result;
        renderInfo(result);
        colorRegions(result);
        regionNameEl.textContent = result ? idleHeading() : "Прізвище не знайдено";
    }

    function updateSuggestions() {
        // Алгоритм «підказки»: беремо прізвища, що починаються з введених літер (startsWith), не більше 8 (slice).
        const query = inputEl.value.trim().toLowerCase();
        const matches = query
            ? surnames.filter((item) => item.surname.toLowerCase().startsWith(query)).slice(0, MAX_SUGGESTIONS)
            : [];

        if (matches.length === 0) {
            hideSuggestions();
            return;
        }

        suggestionsEl.innerHTML = "";
        matches.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item.surname;
            li.setAttribute("role", "option");
            li.addEventListener("mousedown", (event) => {
                event.preventDefault();
                inputEl.value = item.surname;
                searchSurname();
            });
            suggestionsEl.appendChild(li);
        });
        suggestionsEl.hidden = false;
    }

    // Події областей карти: наведення і клік
    function resetHover() {
        regionNameEl.textContent = idleHeading();
        setInsight("");
    }

    function bindRegionEvents(region) {
        region.addEventListener("mouseenter", () => {
            regionNameEl.textContent = `Область: ${regionLabel(region)}`;
            setInsight(currentResult
                ? `Носіїв у регіоні: ${formatNumber(currentResult.regions[region.id] || 0)}`
                : "");
        });

        region.addEventListener("mouseleave", resetHover);

        region.addEventListener("click", () => {
            currentRegionView = region.id;
            renderRegionInfo(region);
            regionNameEl.textContent = `Область: ${regionLabel(region)}`;
        });
    }

    // Запуск, коли карта завантажилась
    function onMapReady(mapRegions) {
        regions = mapRegions;
        regions.forEach(bindRegionEvents);

        const query = new URLSearchParams(window.location.search).get("q");
        if (query) {
            inputEl.value = query;
            searchSurname();
        }
    }

    // Початковий стан сторінки
    if (surnames.length === 0) {
        infoPanel.innerHTML = `
            <h2>Не вдалося завантажити дані</h2>
            <p>Перевірте файл data/surnames-data.js.</p>`;
    } else {
        showPlaceholder();
    }

    // Кнопка пошуку і клавіша Enter
    searchBtn.addEventListener("click", searchSurname);
    inputEl.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            searchSurname();
        }
    });
    inputEl.addEventListener("input", updateSuggestions);
    inputEl.addEventListener("focus", updateSuggestions);
    inputEl.addEventListener("blur", hideSuggestions);

    window.addEventListener("blur", resetHover);

    loadMap(mapObject, onMapReady);
})();
