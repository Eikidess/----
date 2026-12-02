/**
 * Сторінка «Карта»: пошук прізвища, розфарбування областей за поширеністю,
 * інформація про прізвище або (по кліку на область) про популярні прізвища регіону.
 */
(function () {
    "use strict";

    const { $, surnames, regionNames, formatNumber, loadMap } = window.Site;

    const regionNameEl = $("#region-name");
    const infoPanel = $("#infoContent");
    const inputEl = $("#surnameInput");
    const searchBtn = $("#searchBtn");
    const suggestionsEl = $("#suggestions");
    const mapObject = $("#ukraineMap");

    const DEFAULT_HEADING = "Наведіть курсор на область або введіть прізвище";

    const FUN_FACTS = [
        "Українські прізвища часто пов'язані з професіями. Наприклад, прізвища Мельник, Коваль, Бондар та Швець походять від назв ремесел і професій.",
        "Суфікс -енко є одним із найхарактерніших для українських прізвищ. Спочатку він часто вказував на походження людини від батька або предка: наприклад, Петренко — син Петра.",
        "Прізвище могло виникнути з прізвиська. Особливості зовнішності, характеру чи поведінки людини могли стати основою для майбутнього родового прізвища.",
        "Одне й те саме прізвище може мати кілька версій походження. Для точного визначення його етимології іноді потрібно враховувати історичні документи, місцевість та мовні особливості.",
        "Поширення прізвища може змінюватися з часом. Війни, переселення, міграції та зміни державних кордонів впливали на те, де сьогодні живуть носії певного прізвища.",
        "Деякі українські прізвища походять від назв населених пунктів або географічних об'єктів. Такі прізвища могли вказувати на місце, звідки походила людина або її родина.",
        "Прізвища від назв тварин і рослин також поширені в українській антропонімії. Вони могли виникнути від прізвиськ, пов'язаних із зовнішністю, поведінкою чи певними асоціаціями.",
        "Прізвище — це своєрідний історичний слід. У ньому можуть зберігатися відомості про заняття предків, місце їхнього проживання, особливості зовнішності або навіть давні особові імена.",
        "У різних регіонах України можуть переважати різні моделі творення прізвищ. На їхнє формування впливали місцеві мовні традиції, історія регіону та контакти з іншими мовами.",
        "Дослідження прізвищ поєднує кілька наук. Для вивчення їхнього походження використовують знання з мовознавства, історії, географії, генеалогії та антропоніміки."
    ];

    /** Палітри розфарбування: світлий -> середній -> темний колір. При кожному пошуку обирається нова. */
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

    let regions = [];
    let currentResult = null;
    let currentRegionView = null;
    let currentPaletteName = null;

    /* ---------- допоміжне ---------- */

    function regionLabel(region) {
        return regionNames[region.id] || region.id;
    }

    /** Текст заголовка над картою, коли курсор не наведено на область. */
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

    function showPlaceholder() {
        const fact = FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)];
        infoPanel.innerHTML = `<p class="info-placeholder info-fact">${fact}</p>`;
    }

    /* ---------- розфарбування карти ---------- */

    function pickNextPalette() {
        const choices = PALETTE_NAMES.filter((name) => name !== currentPaletteName);
        currentPaletteName = choices[Math.floor(Math.random() * choices.length)];
        return HEAT_PALETTES[currentPaletteName];
    }

    /** Колір за часткою ratio (0..1) на палітрі stops. */
    function heatColor(ratio, stops) {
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

        const local = (clamped - lower.stop) / (upper.stop - lower.stop);
        const rgb = lower.color.map((channel, i) => Math.round(channel + (upper.color[i] - channel) * local));
        return `rgb(${rgb.join(", ")})`;
    }

    function colorRegions(result) {
        if (!result) {
            regions.forEach((path) => {
                path.style.fill = "";
            });
            return;
        }

        const stops = pickNextPalette();
        const maxCount = Math.max(...Object.values(result.regions), 1);

        regions.forEach((path) => {
            const count = result.regions[path.id] || 0;
            path.style.fill = heatColor(count / maxCount, stops);
        });
    }

    /* ---------- права панель ---------- */

    function renderInfo(result) {
        if (!result) {
            infoPanel.innerHTML = `
                <h2>Прізвище не знайдено</h2>
                <p>Дані про це прізвище ще не додані до бази.</p>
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

    /** Прізвища, відсортовані за кількістю носіїв у даній області. */
    function regionRanking(regionId) {
        return surnames
            .map((item) => ({ surname: item.surname, count: item.regions[regionId] || 0 }))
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

    /* ---------- пошук і підказки ---------- */

    function hideSuggestions() {
        suggestionsEl.hidden = true;
        suggestionsEl.innerHTML = "";
    }

    function searchSurname() {
        hideSuggestions();

        const query = inputEl.value.trim().toLowerCase();
        const result = surnames.find((item) => item.surname.toLowerCase() === query) || null;

        currentResult = result;
        renderInfo(result);
        colorRegions(result);
        regionNameEl.textContent = result ? idleHeading() : "Прізвище не знайдено";
    }

    function updateSuggestions() {
        const query = inputEl.value.trim().toLowerCase();
        const matches = query
            ? surnames.filter((item) => item.surname.toLowerCase().startsWith(query)).slice(0, 8)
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
            // mousedown (а не click) спрацьовує раніше за blur поля введення
            li.addEventListener("mousedown", (event) => {
                event.preventDefault();
                inputEl.value = item.surname;
                searchSurname();
            });
            suggestionsEl.appendChild(li);
        });
        suggestionsEl.hidden = false;
    }

    /* ---------- події карти ---------- */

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

    function onMapReady(mapRegions) {
        regions = mapRegions;
        regions.forEach(bindRegionEvents);

        // Прізвище, передане зі сторінки пошуку: map.html?q=Шевченко
        const query = new URLSearchParams(window.location.search).get("q");
        if (query) {
            inputEl.value = query;
            searchSurname();
        }
    }

    /* ---------- запуск ---------- */

    if (surnames.length === 0) {
        infoPanel.innerHTML = `
            <h2>Не вдалося завантажити дані</h2>
            <p>Перевірте файл data/surnames-data.js.</p>`;
    } else {
        showPlaceholder();
    }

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

    // Якщо вікно втратило фокус, коли курсор був над областю, події mouseleave може не бути.
    window.addEventListener("blur", resetHover);

    loadMap(mapObject, onMapReady);
})();
