(function () {
    "use strict";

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
        }

        document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
    });
})();
