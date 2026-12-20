(function () {
    "use strict";

    const ALLOWED_TYPES = [
        "Професійне прізвище",
        "Патронімічне прізвище",
        "Антропонімічне прізвище",
        "Мікроетнонімічне прізвище",
        "Етнонімічне прізвище",
        "Апелятивне прізвище",
        "Прізвище-характеристика"
    ];
    const LYCEUM_GROUPS = ["names", "professions", "nicknames", "place"];

    const problems = [];
    const report = (message) => problems.push(message);

    function toNumber(text) {
        return parseInt(String(text).replace(/\D/g, ""), 10) || 0;
    }

    function checkSurnames() {
        const data = window.surnamesData;
        const regionIds = Object.keys(window.REGION_NAMES);

        if (!Array.isArray(data) || data.length === 0) {
            report("data/surnames-data.js: немає масиву window.surnamesData або він порожній.");
            return 0;
        }

        const seen = new Set();

        data.forEach((item, index) => {
            const name = item.surname || `елемент №${index + 1}`;

            ["surname", "origin", "type", "suffix", "region", "count"].forEach((field) => {
                if (typeof item[field] !== "string" || item[field].trim() === "") {
                    report(`${name}: порожня або відсутня властивість «${field}».`);
                }
            });

            // Алгоритм «пошук повторів»: Set запам’ятовує прізвища, які вже траплялись.
            const key = String(item.surname).toLowerCase();
            if (seen.has(key)) {
                report(`${name}: прізвище повторюється в наборі даних.`);
            }
            seen.add(key);

            if (!ALLOWED_TYPES.includes(item.type)) {
                report(`${name}: невідомий тип «${item.type}».`);
            }

            if (!item.regions || typeof item.regions !== "object") {
                report(`${name}: відсутня властивість «regions».`);
                return;
            }

            const keys = Object.keys(item.regions);
            regionIds.filter((id) => !keys.includes(id)).forEach((id) => report(`${name}: немає області ${id}.`));
            keys.filter((id) => !regionIds.includes(id)).forEach((id) => report(`${name}: невідомий код області ${id}.`));

            const values = Object.values(item.regions);
            if (values.some((value) => !Number.isInteger(value) || value < 0)) {
                report(`${name}: значення по областях мають бути цілими невід’ємними числами.`);
                return;
            }

            // Алгоритм «перевірка суми»: додаємо значення всіх областей (reduce); сума має дорівнювати count.
            const sum = values.reduce((total, value) => total + value, 0);
            if (sum !== toNumber(item.count)) {
                report(`${name}: сума областей (${sum}) не дорівнює «count» (${item.count}).`);
            }

            // Алгоритм «область-максимум»: reduce порівнює значення й залишає більше; результат має збігатися з полем region.
            const topId = keys.reduce((best, id) => (item.regions[id] > item.regions[best] ? id : best), keys[0]);
            if (window.REGION_NAMES[topId] !== item.region) {
                report(`${name}: «region» має бути «${window.REGION_NAMES[topId]}» (область з найбільшим числом), а не «${item.region}».`);
            }
        });

        return data.length;
    }

    function checkLyceum() {
        const lyceum = window.lyceumData;

        if (!lyceum || !Array.isArray(lyceum.classes) || lyceum.classes.length === 0) {
            report("data/lyceum-data.js: немає даних window.lyceumData.classes.");
            return 0;
        }

        lyceum.classes.forEach((item) => {
            const label = `Вибірка «${item.id}»`;
            let ukrainian = 0;

            LYCEUM_GROUPS.forEach((group) => {
                if (!Array.isArray(item.groups[group])) {
                    report(`${label}: немає списку «${group}».`);
                } else {
                    ukrainian += item.groups[group].length;
                }
            });

            if (!Number.isInteger(item.rows) || item.rows < ukrainian) {
                report(`${label}: «rows» (${item.rows}) менше за кількість українських прізвищ (${ukrainian}).`);
            }
        });

        return lyceum.classes.length;
    }

    const surnameCount = checkSurnames();
    const classCount = checkLyceum();

    const status = document.getElementById("status");
    const list = document.getElementById("problems");

    if (problems.length === 0) {
        status.className = "status ok";
        status.textContent = `Усе гаразд: прізвищ у наборі даних — ${surnameCount}, наборів даних ліцею — ${classCount}.`;
    } else {
        status.className = "status fail";
        status.textContent = `Знайдено проблем: ${problems.length}`;
        list.innerHTML = problems.map((message) => `<li>${message}</li>`).join("");
    }
})();
