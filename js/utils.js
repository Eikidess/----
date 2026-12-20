(function () {
    "use strict";

    // спільні функції (на інших сторінках — Site)
    const SVG_NS = "http://www.w3.org/2000/svg";

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    // числа
    function toNumber(countText) {
        return parseInt(String(countText).replace(/\D/g, ""), 10) || 0;
    }

    function formatNumber(value) {
        return value.toLocaleString("uk-UA");
    }

    function formatPercent(fraction) {
        return (fraction * 100).toFixed(1).replace(".", ",");
    }

    function currentTheme() {
        return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    // рейтинг прізвищ за кількістю носіїв
    function buildRankIndex(surnames) {
        const index = new Map();
        surnames
            .map((item) => ({ name: item.surname, count: toNumber(item.count) }))
            .sort((a, b) => b.count - a.count)
            .forEach((item, i) => index.set(item.name.toLowerCase(), { rank: i + 1, count: item.count }));
        return index;
    }

    // кольори карти для теми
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

    // підключення SVG-карти
    function loadMap(mapObject, onReady) {
        // initialize() викликаємо і одразу, і після load; initialized не дає виконати двічі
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

    // віддаємо на інші сторінки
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
