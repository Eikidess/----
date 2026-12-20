(function () {
    "use strict";

    // елементи сторінки
    const { $, surnames } = window.Site;

    const form = $("#finderForm");
    const input = $("#finderInput");
    const list = $("#suggestions");
    const message = $("#finderMsg");

    const MAX_SUGGESTIONS = 8;

    let activeIndex = -1;

    function openMap(surname) {
        window.location.href = "map.html?q=" + encodeURIComponent(surname);
    }

    // список підказок
    function hideSuggestions() {
        list.hidden = true;
        list.innerHTML = "";
        activeIndex = -1;
    }

    function highlightActive() {
        Array.from(list.children).forEach((item, i) => item.classList.toggle("active", i === activeIndex));
    }

    function updateSuggestions() {
        message.textContent = "";

        const query = input.value.trim().toLowerCase();
        const matches = query
            ? surnames.filter((item) => item.surname.toLowerCase().startsWith(query)).slice(0, MAX_SUGGESTIONS)
            : [];

        if (matches.length === 0) {
            hideSuggestions();
            return;
        }

        list.innerHTML = "";
        matches.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item.surname;
            li.setAttribute("role", "option");
            li.addEventListener("mousedown", (event) => {
                event.preventDefault();
                openMap(item.surname);
            });
            list.appendChild(li);
        });
        list.hidden = false;
        activeIndex = -1;
    }

    input.addEventListener("input", updateSuggestions);
    input.addEventListener("focus", updateSuggestions);
    input.addEventListener("blur", hideSuggestions);

    // стрілки і Esc
    input.addEventListener("keydown", (event) => {
        const count = list.children.length;

        if (event.key === "Escape") {
            hideSuggestions();
        } else if (count && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            if (activeIndex === -1 && step === -1) {
                // нічого ще не вибрано — стрілка вгору веде на останній пункт
                activeIndex = count - 1;
            } else {
                // формула (2.1): рух по колу, i′ = (i + s + n) mod n
                activeIndex = (activeIndex + step + count) % count;
            }
            highlightActive();
        }
    });

    // Enter або кнопка пошуку
    form.addEventListener("submit", (event) => {
        event.preventDefault();

        if (activeIndex >= 0) {
            openMap(list.children[activeIndex].textContent);
            return;
        }

        const typed = input.value.trim();
        if (!typed) {
            message.textContent = "Введіть прізвище.";
            return;
        }

        const exact = surnames.find((item) => item.surname.toLowerCase() === typed.toLowerCase());
        if (exact) {
            openMap(exact.surname);
        } else {
            hideSuggestions();
            message.textContent = `Прізвища «${typed}» поки немає в наборі даних. Спробуйте інше.`;
        }
    });

    // курсор одразу в полі
    input.focus();
})();
