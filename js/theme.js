(function () {
    "use strict";

    // ключ у localStorage
    const STORAGE_KEY = "site-theme";

    document.addEventListener("click", (event) => {
        if (!event.target.closest("#themeToggle")) {
            return;
        }

        const root = document.documentElement;
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);

        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch (error) {
            // сховище недоступне — тема просто не запам’ятається
        }

        document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
    });
})();
