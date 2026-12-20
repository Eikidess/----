(function () {
    "use strict";

    // Елементи сторінки і налаштування
    const { $, surnames } = window.Site;

    const form = $("#finderForm");
    const input = $("#finderInput");
    const list = $("#suggestions");
    const message = $("#finderMsg");

    const MAX_SUGGESTIONS = 8;

    let activeIndex = -1;

    // Перехід на карту з вибраним прізвищем
    function openMap(surname) {
        window.location.href = "map.html?q=" + encodeURIComponent(surname);
    }

    // Підказки (випадаючий список)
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

        // Алгоритм «підказки»: беремо прізвища, що починаються з введених літер (startsWith), не більше 8 (slice).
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

    // Події поля введення
    input.addEventListener("input", updateSuggestions);
    input.addEventListener("focus", updateSuggestions);
    input.addEventListener("blur", hideSuggestions);

    // Клавіатура: стрілки ↑ ↓ та Esc
    input.addEventListener("keydown", (event) => {
        const count = list.children.length;

        if (event.key === "Escape") {
            hideSuggestions();
        } else if (count && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            // Алгоритм «рух по підказках по колу», формула (2.1): i′ = (i + s + n) mod n.
            // Додаючи n, не даємо індексу стати від’ємним (з першого пункту вгору — на останній).
            if (activeIndex === -1 && step === -1) {
                // Пункт ще не вибрано: стрілка вгору веде одразу на останній
                activeIndex = count - 1;
            } else {
                activeIndex = (activeIndex + step + count) % count;
            }
            highlightActive();
        }
    });

    // Натискання Enter або кнопки пошуку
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

        // Алгоритм «точний пошук»: збіг шукаємо без урахування великих і малих літер.
        const exact = surnames.find((item) => item.surname.toLowerCase() === typed.toLowerCase());
        if (exact) {
            openMap(exact.surname);
        } else {
            hideSuggestions();
            message.textContent = `Прізвища «${typed}» поки немає в наборі даних. Спробуйте інше.`;
        }
    });

    // Курсор одразу в полі пошуку
    input.focus();
})();
