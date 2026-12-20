(function () {
    "use strict";

    // Дані і підготовка
    const { $, $$, surnames: ukraine, toNumber, formatNumber, formatPercent, buildRankIndex } = window.Site;

    const lyceum = window.lyceumData;

    // Дані, які готують блоки й використовує анімація
    let kpiItems = [];
    let donutPercent = 0;

    if (!lyceum || ukraine.length === 0) {
        $("#compareRoot").innerHTML = '<section class="story-block"><p>Не вдалося завантажити дані для порівняння.</p></section>';
        return;
    }

    // Групи за походженням (кольори діаграм)
    const CATEGORIES = [
        { id: "names", label: "Від особових імен", color: "var(--c-names)" },
        { id: "professions", label: "Від занять і професій", color: "var(--c-prof)" },
        { id: "nicknames", label: "Від прізвиськ і рис", color: "var(--c-nick)" },
        { id: "place", label: "Від місцевості та етносу", color: "var(--c-place)" }
    ];
    const FOREIGN = { id: "foreign", label: "Іншомовні", color: "var(--c-foreign)" };

    const TYPE_TO_CATEGORY = {
        "Патронімічне прізвище": "names",
        "Антропонімічне прізвище": "names",
        "Професійне прізвище": "professions",
        "Прізвище-характеристика": "nicknames",
        "Апелятивне прізвище": "nicknames",
        "Мікроетнонімічне прізвище": "place",
        "Етнонімічне прізвище": "place"
    };

    // Групи за закінченням
    const SUFFIX_GROUPS = [
        { id: "enko", label: "-енко", color: "var(--c-names)" },
        { id: "uk", label: "-ук / -чук / -юк", color: "var(--c-prof)" },
        { id: "sky", label: "-ський / -цький", color: "var(--c-nick)" },
        { id: "other", label: "Інші та без суфікса", color: "var(--c-foreign)" }
    ];

    const LABEL_LYCEUM = "Ліцей";
    const LABEL_UA_COUNT = "Україна, за прізвищами";
    const LABEL_UA_WEIGHT = "Україна, за носіями";

    // Підрахунок для ліцею і для України
    const classes = lyceum.classes;
    const lyceumByCategory = {};
    CATEGORIES.forEach((category) => {
        lyceumByCategory[category.id] = classes.reduce((sum, item) => sum + item.groups[category.id].length, 0);
    });
    const lyceumUkrainian = CATEGORIES.reduce((sum, category) => sum + lyceumByCategory[category.id], 0);
    const lyceumRows = classes.reduce((sum, item) => sum + item.rows, 0);
    // Алгоритм «підрахунок для ліцею»: українські = сума прізвищ за групами; іншомовні = усі прізвища − українські.
    const lyceumForeign = lyceumRows - lyceumUkrainian;

    const ukraineByCategory = {};
    const ukraineWeighted = {};
    CATEGORIES.forEach((category) => {
        ukraineByCategory[category.id] = 0;
        ukraineWeighted[category.id] = 0;
    });
    let ukraineCarriers = 0;
    ukraine.forEach((item) => {
        const categoryId = TYPE_TO_CATEGORY[item.type];
        if (!categoryId) {
            return;
        }
        const carriers = toNumber(item.count);
        ukraineByCategory[categoryId] += 1;
        // Алгоритм «два способи рахувати Україну»: за прізвищами (кожне = 1) і за носіями (кожне = кількість його носіїв).
        ukraineWeighted[categoryId] += carriers;
        ukraineCarriers += carriers;
    });

    const ukraineIndex = buildRankIndex(ukraine);

    // Спільні прізвища ліцею й топ-100
    const matches = [];
    classes.forEach((classItem) => {
        CATEGORIES.forEach((category) => {
            classItem.groups[category.id].forEach((name) => {
                // Алгоритм «спільні прізвища»: кожне прізвище ліцею шукаємо в рейтингу топ-100, потім сортуємо за місцем.
                const found = ukraineIndex.get(name.toLowerCase());
                if (found) {
                    matches.push({ name, category, rank: found.rank, count: found.count });
                }
            });
        });
    });
    matches.sort((a, b) => a.rank - b.rank);

    // Визначення суфікса
    // Алгоритм «суфікс за закінченням»: регулярні вирази (наприклад, /[еє]нко$/ — «закінчується на -енко»);
    // порядок перевірок важливий: перший збіг вирішує.
    function suffixOfName(name) {
        const lower = name.toLowerCase();
        if (/[еє]нко$/.test(lower)) {
            return "enko";
        }
        if (/(чук|юк|ук)$/.test(lower)) {
            return "uk";
        }
        if (/(ський|цький|ська|цька)$/.test(lower)) {
            return "sky";
        }
        return "other";
    }

    function suffixOfUkraine(item) {
        if (item.suffix === "-енко") {
            return "enko";
        }
        if (["-ук", "-чук", "-юк"].includes(item.suffix)) {
            return "uk";
        }
        if (["-ський", "-цький"].includes(item.suffix)) {
            return "sky";
        }
        return "other";
    }

    const lyceumSuffix = { enko: 0, uk: 0, sky: 0, other: 0 };
    classes.forEach((classItem) => {
        CATEGORIES.forEach((category) => {
            classItem.groups[category.id].forEach((name) => {
                lyceumSuffix[suffixOfName(name)] += 1;
            });
        });
    });
    const ukraineSuffix = { enko: 0, uk: 0, sky: 0, other: 0 };
    const ukraineSuffixWeighted = { enko: 0, uk: 0, sky: 0, other: 0 };
    ukraine.forEach((item) => {
        const id = suffixOfUkraine(item);
        ukraineSuffix[id] += 1;
        ukraineSuffixWeighted[id] += toNumber(item.count);
    });

    // Спільні частини діаграм (рядки, легенда)
    function renderBarRows(rows) {
        return rows.map((row) => `
            <div class="bar-row">
                <div class="bar-label">${row.label}</div>
                ${row.lines.map((line) => `
                    <div class="bar-line" title="${line.title}">
                        <span class="bar-tag">${line.tag}</span>
                        <div class="bar-track"><div class="bar" style="--w:${(line.fraction * 100).toFixed(2)}%;--bar-color:${line.color}"></div></div>
                        <span class="bar-val">${formatPercent(line.fraction)}%</span>
                    </div>`).join("")}
            </div>`).join("");
    }

    function renderStaticLegend(host, items) {
        host.innerHTML = items
            .map((item) => `<span class="legend-item" style="--swatch:${item.color}"><i></i>${item.label}</span>`)
            .join("");
    }

    // Блок 1: чотири показники
    function initKpis() {
        // Алгоритм «відсотки»: частка = частина / ціле × 100; toFixed(1) залишає один знак, крапка замінюється комою.
        const items = [
            { value: lyceumRows, decimals: 0, label: "прізвищ розібрано в курсовій роботі" },
            { value: (lyceumUkrainian / lyceumRows) * 100, decimals: 1, suffix: "%", label: `мають українське походження (${lyceumUkrainian})` },
            { value: (lyceumForeign / lyceumRows) * 100, decimals: 1, suffix: "%", label: `іншомовні (${lyceumForeign})` },
            { value: matches.length, decimals: 0, label: "українських прізвищ ліцею входять до топ-100 України" }
        ];
        const host = $("#kpis");
        host.innerHTML = items.map((item, i) => `
            <div class="kpi">
                <div class="kpi-value" data-i="${i}">0</div>
                <div class="kpi-label">${item.label}</div>
            </div>`).join("");

        kpiItems = items;
    }

    // Анімація чисел
    function animateKpis() {
        const host = $("#kpis");
        kpiItems.forEach((item, i) => {
            const element = $(`.kpi-value[data-i="${i}"]`, host);
            const duration = 1100;
            const start = performance.now();
            function frame(now) {
                // Алгоритм «плавне зростання числа»: progress = час, що минув / тривалість (від 0 до 1);
                // eased = 1 − (1 − progress)³ — спочатку швидко, наприкінці повільно; показуємо значення × eased.
                const progress = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = item.value * eased;
                element.textContent = current.toFixed(item.decimals).replace(".", ",") + (item.suffix || "");
                if (progress < 1) {
                    requestAnimationFrame(frame);
                }
            }
            requestAnimationFrame(frame);
        });
    }

    // Блок 2: перша діаграма — походження
    function initCategoryChart() {
        renderStaticLegend($("#catLegend"), [
            { label: LABEL_LYCEUM, color: "var(--c-ly)" },
            { label: LABEL_UA_COUNT, color: "var(--c-ua)" },
            { label: LABEL_UA_WEIGHT, color: "var(--c-ua2)" }
        ]);

        const rows = CATEGORIES.map((category) => ({
            label: category.label,
            lines: [
                {
                    tag: LABEL_LYCEUM,
                    color: "var(--c-ly)",
                    fraction: lyceumByCategory[category.id] / lyceumUkrainian,
                    title: `${lyceumByCategory[category.id]} із ${lyceumUkrainian} українських прізвищ ліцею`
                },
                {
                    tag: LABEL_UA_COUNT,
                    color: "var(--c-ua)",
                    fraction: ukraineByCategory[category.id] / ukraine.length,
                    title: `${ukraineByCategory[category.id]} із ${ukraine.length} прізвищ топ-100`
                },
                {
                    tag: LABEL_UA_WEIGHT,
                    color: "var(--c-ua2)",
                    fraction: ukraineWeighted[category.id] / ukraineCarriers,
                    title: `${formatNumber(ukraineWeighted[category.id])} із ${formatNumber(ukraineCarriers)} носіїв`
                }
            ]
        }));
        $("#catChart").innerHTML = renderBarRows(rows);
    }

    // Блок 3: друга діаграма — склад вибірки
    function initStackChart() {
        const legendHost = $("#stackLegend");
        const chart = $("#stackChart");
        const panel = $("#namesPanel");
        const allCategories = CATEGORIES.concat([FOREIGN]);
        let dimmed = null;

        const sampleNames = {};
        CATEGORIES.forEach((category) => {
            sampleNames[category.id] = classes.reduce((all, item) => all.concat(item.groups[category.id]), []);
        });

        legendHost.innerHTML = allCategories
            .map((category) => `<button type="button" class="legend-item" data-cat="${category.id}" style="--swatch:${category.color}"><i></i>${category.label}</button>`)
            .join("");

        const segments = CATEGORIES
            .map((category) => ({ category, count: sampleNames[category.id].length }))
            .concat([{ category: FOREIGN, count: lyceumForeign }])
            .filter((segment) => segment.count > 0);

        // Алгоритм «ширина сегмента смуги»: кількість у групі / усього × 100 %.
        chart.innerHTML = `
            <div class="stack-row">
                <div class="stack-bar">
                    ${segments.map((segment) => `
                        <button type="button" class="seg" data-cat="${segment.category.id}"
                            style="--w:${((segment.count / lyceumRows) * 100).toFixed(2)}%;--swatch:${segment.category.color}"
                            title="${segment.category.label}: ${segment.count}">${segment.count}</button>`).join("")}
                </div>
                <span class="stack-total">${lyceumRows}</span>
            </div>`;

        function applyDim() {
            $$(".stack-bar", chart).forEach((bar) => {
                allCategories.forEach((category) => bar.classList.toggle(`dim-${category.id}`, dimmed === category.id));
            });
            $$(".legend-item", legendHost).forEach((item) => item.classList.toggle("off", dimmed !== null && item.dataset.cat !== dimmed));
        }

        legendHost.addEventListener("click", (event) => {
            const item = event.target.closest(".legend-item");
            if (item) {
                dimmed = dimmed === item.dataset.cat ? null : item.dataset.cat;
                applyDim();
            }
        });

        chart.addEventListener("click", (event) => {
            const segment = event.target.closest(".seg");
            if (!segment) {
                return;
            }
            const categoryId = segment.dataset.cat;

            if (categoryId === FOREIGN.id) {
                panel.innerHTML = `
                    <h3>${FOREIGN.label} (${lyceumForeign})</h3>
                    <p>Ці прізвища мають неукраїнське походження. Приклади з курсової роботи: ${lyceum.foreignExamples.join(", ")}.</p>`;
                return;
            }

            const category = CATEGORIES.find((item) => item.id === categoryId);
            const names = sampleNames[categoryId];
            panel.innerHTML = `
                <h3>${category.label} (${names.length})</h3>
                <div class="pill-list">
                    ${names.map((name) => {
                        const found = ukraineIndex.get(name.toLowerCase());
                        return `<span class="pill">${name}${found ? ` <small>· №${found.rank} в Україні</small>` : ""}</span>`;
                    }).join("")}
                </div>`;
        });
    }

    // Блок 4: кругова діаграма
    function initDonut() {
        // Алгоритм «кільцева діаграма», формула (2.5): r = 100 / (2π) ≈ 15,9155, тому довжина кола дорівнює 100
        // і відсоток можна підставляти в stroke-dasharray безпосередньо.
        const share = lyceumUkrainian / lyceumRows;
        const ukrainianPercent = share * 100;
        const host = $("#donutWrap");

        host.innerHTML = `
            <svg class="donut" viewBox="-1 -1 38 38" role="img" aria-label="Українські й іншомовні прізвища ліцею">
                <circle class="donut-bg" cx="18" cy="18" r="15.9155"></circle>
                <circle id="donutForeign" cx="18" cy="18" r="15.9155" stroke="var(--c-foreign)" stroke-dasharray="0 100" transform="rotate(-90 18 18)"></circle>
                <circle id="donutUkr" cx="18" cy="18" r="15.9155" stroke="var(--c-ly)" stroke-dasharray="0 100" transform="rotate(-90 18 18)"></circle>
                <text class="donut-text" x="18" y="19.5">${ukrainianPercent.toFixed(0)}%</text>
                <text class="donut-sub" x="18" y="24">українських</text>
            </svg>
            <div>
                <div class="legend">
                    <span class="legend-item" style="--swatch:var(--c-ly)"><i></i>Українського походження: ${lyceumUkrainian}</span>
                    <span class="legend-item" style="--swatch:var(--c-foreign)"><i></i>Іншомовні: ${lyceumForeign}</span>
                </div>
            </div>`;

        donutPercent = ukrainianPercent;
    }

    // Анімація кільця
    function animateDonut() {
        const ukrainianPercent = donutPercent;
        const foreignPercent = 100 - ukrainianPercent;
        const ukr = $("#donutUkr");
        const foreign = $("#donutForeign");

        // Дуга українських = p, пропуск = 100 − p; другу дугу зсуваємо на −p, щоб вона починалась там, де закінчилась перша.
        ukr.style.strokeDasharray = `${ukrainianPercent} ${100 - ukrainianPercent}`;
        foreign.style.strokeDasharray = `${foreignPercent} ${100 - foreignPercent}`;
        foreign.style.strokeDashoffset = `-${ukrainianPercent}`;
    }

    // Блок 5: діаграма закінчень
    function initSuffixChart() {
        renderStaticLegend($("#sufLegend"), [
            { label: LABEL_LYCEUM, color: "var(--c-ly)" },
            { label: LABEL_UA_COUNT, color: "var(--c-ua)" },
            { label: LABEL_UA_WEIGHT, color: "var(--c-ua2)" }
        ]);

        // Формула: частка групи = кількість у групі / сума всіх груп (окремо для ліцею, України за прізвищами й за носіями).
        const lyceumTotal = Object.values(lyceumSuffix).reduce((sum, value) => sum + value, 0);
        const ukraineTotal = Object.values(ukraineSuffix).reduce((sum, value) => sum + value, 0);
        const weightedTotal = Object.values(ukraineSuffixWeighted).reduce((sum, value) => sum + value, 0);

        const rows = SUFFIX_GROUPS.map((group) => ({
            label: group.label,
            lines: [
                { tag: LABEL_LYCEUM, color: "var(--c-ly)", fraction: lyceumSuffix[group.id] / lyceumTotal, title: `${lyceumSuffix[group.id]} із ${lyceumTotal}` },
                { tag: LABEL_UA_COUNT, color: "var(--c-ua)", fraction: ukraineSuffix[group.id] / ukraineTotal, title: `${ukraineSuffix[group.id]} із ${ukraineTotal}` },
                { tag: LABEL_UA_WEIGHT, color: "var(--c-ua2)", fraction: ukraineSuffixWeighted[group.id] / weightedTotal, title: `${formatNumber(ukraineSuffixWeighted[group.id])} із ${formatNumber(weightedTotal)} носіїв` }
            ]
        }));
        $("#sufChart").innerHTML = renderBarRows(rows);
    }

    // Блок 6: спільні прізвища
    function initMatches() {
        // Формула: частка спільних прізвищ = спільні / українські прізвища ліцею.
        const share = matches.length / lyceumUkrainian;
        $("#matchLead").textContent =
            `${matches.length} із ${lyceumUkrainian} українських прізвищ ліцеїстів (${formatPercent(share)}%) входять до сотні найпоширеніших прізвищ України. Біля кожного — місце в рейтингу та кількість носіїв.`;

        $("#matchCloud").innerHTML = matches.map((match, i) => `
            <div class="match" style="animation-delay:${i * 0.04}s">
                <b>${match.name}</b>
                <small>№${match.rank} · ${formatNumber(match.count)}</small>
            </div>`).join("");
    }

    // Поява блоків і діаграм при прокручуванні
    function initScrollEffects() {
        const reveals = $$(".reveal");
        const charts = $$(".chart");

        function trigger(element) {
            element.classList.add("in");
            if (element.id === "kpis") {
                animateKpis();
            }
            if (element.id === "donutWrap") {
                animateDonut();
            }
        }

        if (!("IntersectionObserver" in window)) {
            reveals.forEach((element) => element.classList.add("in"));
            charts.forEach(trigger);
            return;
        }

        // Алгоритм «поява блоків при прокручуванні»: IntersectionObserver спрацьовує, коли видно 6 % блока.
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in");
                }
            });
        }, { threshold: 0.06 });
        reveals.forEach((element) => revealObserver.observe(element));

        // Діаграма запускається, коли видно 25 % її висоти; після запуску спостереження знімається (unobserve), тож анімація не повторюється.
        const chartObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    trigger(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.25 });
        charts.forEach((element) => chartObserver.observe(element));
    }

    // Запуск усіх блоків
    initKpis();
    initCategoryChart();
    initStackChart();
    initDonut();
    initSuffixChart();
    initMatches();
    initScrollEffects();
})();
