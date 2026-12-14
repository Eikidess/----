(function () {
    "use strict";

    // Спільні функції сайту (на інших сторінках доступні як Site)
    const SVG_NS = "http://www.w3.org/2000/svg";

    // Скорочення для пошуку елементів на сторінці
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    // Числа: розбір і форматування
    function toNumber(countText) {
        // АЛГОРИТМ А10 — число з тексту: у «106 340» прибираємо все, що не цифра, і отримуємо 106340.
        return parseInt(String(countText).replace(/\D/g, ""), 10) || 0;
    }

    function formatNumber(value) {
        return value.toLocaleString("uk-UA");
    }

    function formatPercent(fraction) {
        return (fraction * 100).toFixed(1).replace(".", ",");
    }

    // Поточна тема
    function currentTheme() {
        return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    // Рейтинг прізвищ за кількістю носіїв
    function buildRankIndex(surnames) {
        const index = new Map();
        surnames
            .map((item) => ({ name: item.surname, count: toNumber(item.count) }))
            // АЛГОРИТМ А9 — рейтинг топ-100: сортуємо за кількістю носіїв; місце прізвища = номер у списку + 1.
            .sort((a, b) => b.count - a.count)
            .forEach((item, i) => index.set(item.name.toLowerCase(), { rank: i + 1, count: item.count }));
        return index;
    }

    // Кольори карти залежно від теми
    function mapCss(theme) {
        const dark = theme === "dark";
        return `
            path[id^="UA-"] {
                fill: ${dark ? "#25344d" : "#e8edf5"};
                stroke: ${dark ? "#5b7291" : "#6f7d8f"};
                stroke-width: 1;
                cursor: pointer;
                transition: fill 0.2s ease, filter 0.2s ease;
            }
            path[id^="UA-"]:hover {
                filter: brightness(0.82);
            }`;
    }

    // Підключення SVG-карти і пошук її областей
    function loadMap(mapObject, onReady) {
        // АЛГОРИТМ А11 — чекаємо завантаження карти: initialize() запускається і одразу, і після події load;
        // прапорець initialized не дозволяє виконати підготовку двічі.
        let initialized = false;

        function initialize() {
            const doc = mapObject.contentDocument;
            const svg = doc && doc.querySelector("svg");

            if (initialized || !svg) {
                return;
            }
            initialized = true;

            const style = doc.createElementNS(SVG_NS, "style");
            svg.prepend(style);
            const applyTheme = () => {
                style.textContent = mapCss(currentTheme());
            };
            applyTheme();
            document.addEventListener("themechange", applyTheme);

            onReady(Array.from(doc.querySelectorAll("path[id^='UA-']")));
        }

        mapObject.addEventListener("load", initialize);
        initialize();
    }

    // Усе потрібне віддаємо на інші сторінки через об’єкт Site
    window.Site = {
        $,
        $$,
        toNumber,
        formatNumber,
        formatPercent,
        currentTheme,
        buildRankIndex,
        loadMap,
        surnames: Array.isArray(window.surnamesData) ? window.surnamesData : [],
        regionNames: window.REGION_NAMES || {}
    };
})();
