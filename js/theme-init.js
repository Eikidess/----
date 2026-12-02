/**
 * Виставляє тему (світла/темна) ще до відмальовування сторінки,
 * щоб не було «блимання». Підключається в <head> на кожній сторінці.
 * Ключ "site-theme" має збігатися з ключем у theme.js.
 */
(function () {
    var stored = null;
    try {
        stored = localStorage.getItem("site-theme");
    } catch (error) {
        // сховище недоступне — візьмемо системну тему
    }

    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", stored || (prefersDark ? "dark" : "light"));
})();
