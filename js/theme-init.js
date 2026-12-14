(function () {
    // Беремо збережену тему або системну (світла / темна) ще до показу сторінки
    var stored = null;
    try {
        stored = localStorage.getItem("site-theme");
    } catch (error) {
    }

    // АЛГОРИТМ А27 — вибір теми: збережена користувачем; якщо її немає — така, як у системі (темна чи світла).
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", stored || (prefersDark ? "dark" : "light"));
})();
