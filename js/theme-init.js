(function () {
    // тема з localStorage або системна — ще до показу сторінки
    var stored = null;
    try {
        stored = localStorage.getItem("site-theme");
    } catch (error) {
        // localStorage недоступний, візьмемо тему системи
    }

    if (stored !== "dark" && stored !== "light") {
        stored = null;
    }
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", stored || (prefersDark ? "dark" : "light"));
})();
