/**
 * Спільна шапка сайту: назва, перемикач теми та меню.
 * Замість того щоб копіювати розмітку на кожну сторінку, сторінки містять
 * порожній <header id="siteHeader"></header>, а цей скрипт його заповнює.
 * Пункт меню поточної сторінки підсвічується автоматично.
 *
 * Сторінка пошуку не має шапки: там у <div id="themeFloat"></div>
 * з'являється лише невелика плаваюча кнопка теми.
 */
(function () {
    "use strict";

    const SITE_TITLE = "Походження українських прізвищ";

    const NAV_ITEMS = [
        { href: "index.html", label: "Пошук" },
        { href: "map.html", label: "Карта" },
        { href: "history.html", label: "Історія" },
        { href: "compare.html", label: "Порівняння" }
    ];

    const SVG_ATTRS = 'viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

    function themeToggle(extraClass) {
        return `
            <button id="themeToggle" class="theme-toggle ${extraClass}" type="button" aria-label="Перемкнути тему оформлення">
                <svg class="icon-sun" ${SVG_ATTRS}>
                    <circle cx="12" cy="12" r="5"></circle>
                    <line x1="12" y1="1" x2="12" y2="3"></line>
                    <line x1="12" y1="21" x2="12" y2="23"></line>
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                    <line x1="1" y1="12" x2="3" y2="12"></line>
                    <line x1="21" y1="12" x2="23" y2="12"></line>
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                </svg>
                <svg class="icon-moon" ${SVG_ATTRS}>
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                </svg>
            </button>`;
    }

    // Назва файлу поточної сторінки; для адреси без файлу (корінь сайту) це index.html.
    function currentFile() {
        return window.location.pathname.split("/").pop() || "index.html";
    }

    const header = document.getElementById("siteHeader");
    if (header) {
        const file = currentFile();
        const links = NAV_ITEMS
            .map((item) => `<a href="${item.href}"${item.href === file ? ' class="active"' : ""}>${item.label}</a>`)
            .join("");

        header.innerHTML = `
            <div class="header-bar">
                <h1>${SITE_TITLE}</h1>
                ${themeToggle("")}
            </div>
            <nav>${links}</nav>`;
    }

    const floating = document.getElementById("themeFloat");
    if (floating) {
        floating.innerHTML = themeToggle("theme-float");
    }
})();
