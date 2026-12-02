/**
 * Спільні утиліти сайту. Підключається перед скриптом сторінки
 * (після data/surnames-data.js і data/region-names.js) і створює глобальний об'єкт Site.
 */
(function () {
    "use strict";

    const SVG_NS = "http://www.w3.org/2000/svg";

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /** "107 878" -> 107878 */
    function toNumber(countText) {
        return parseInt(String(countText).replace(/\D/g, ""), 10) || 0;
    }

    /** 107878 -> "107 878" */
    function formatNumber(value) {
        return value.toLocaleString("uk-UA");
    }

    /** 0.383 -> "38,3" */
    function formatPercent(fraction) {
        return (fraction * 100).toFixed(1).replace(".", ",");
    }

    function currentTheme() {
        return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    }

    /** Місце та кількість носіїв кожного прізвища: Map<прізвище в нижньому регістрі, { rank, count }>. */
    function buildRankIndex(surnames) {
        const index = new Map();
        surnames
            .map((item) => ({ name: item.surname, count: toNumber(item.count) }))
            .sort((a, b) => b.count - a.count)
            .forEach((item, i) => index.set(item.name.toLowerCase(), { rank: i + 1, count: item.count }));
        return index;
    }

    /**
     * Стилі, які вставляються всередину SVG-карти (вона завантажена через <object>,
     * тому стилі сторінки на неї не діють). Підсвічування при наведенні зроблено
     * через CSS-фільтр, а не через JavaScript: так колір ніколи не «застрягає»
     * після перемикання вкладки чи теми.
     */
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

    /**
     * Чекає, поки SVG-карта завантажиться, додає до неї стилі теми
     * (і оновлює їх при зміні теми) та викликає onReady(regions) з масивом областей.
     */
    function loadMap(mapObject, onReady) {
        let initialized = false;

        function initialize() {
            const doc = mapObject.contentDocument;
            const svg = doc && doc.querySelector("svg");

            // Поки <object> показує порожній початковий документ, SVG ще немає.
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
