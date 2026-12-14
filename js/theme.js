(function () {
    "use strict";

    // Ключ, під яким у браузері зберігається вибрана тема
    const STORAGE_KEY = "site-theme";

    // Перемикання теми по кліку на кнопку
    document.addEventListener("click", (event) => {
        if (!event.target.closest("#themeToggle")) {
            return;
        }

        const root = document.documentElement;
        // АЛГОРИТМ А28 — перемикання теми: темна стає світлою, світла — темною; вибір зберігаємо в localStorage.
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);

        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch (error) {
        }

        document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
    });
})();
