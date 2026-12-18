(() => {
    const REPO = 'r9inly/RoFlux';
    const CDN = 'https://cdn.jsdelivr.net/gh/r9inly/RoFlux@main/cosmetics';
    const $ = (s, root = document) => root.querySelector(s);
    const $$ = (s, root = document) => [...root.querySelectorAll(s)];

    // ------------------------------------------------------------ hero switch
    const demo = $('.demo');
    const toggle = $('[data-roflux-toggle]');
    toggle?.addEventListener('change', () => {
        demo.dataset.roflux = toggle.checked ? 'on' : 'off';
        $('[data-state]', demo).textContent = toggle.checked ? 'on' : 'off';
    });

    // ------------------------------------------------------------ feature explorer
    const cats = window.ROFLUX_FEATURES || [];
    const catList = $('[data-cats]');
    const list = $('[data-feature-list]');
    const title = $('[data-cat-title]');
    const count = $('[data-cat-count]');
    const search = $('[data-feature-search]');
    let current = cats.find((c) => c.title === 'Profile') || cats[0];

    const esc = (t) =>
        t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

    function renderCats() {
        catList.innerHTML = '';
        for (const cat of cats) {
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', String(cat === current && !search.value.trim()));
            b.innerHTML = `${esc(cat.title)} <span>${cat.features.length}</span>`;
            b.addEventListener('click', () => {
                search.value = '';
                current = cat;
                render();
            });
            li.appendChild(b);
            catList.appendChild(li);
        }
    }

    function render() {
        const q = search.value.trim().toLowerCase();
        renderCats();
        list.innerHTML = '';
        if (q) {
            const hits = [];
            for (const cat of cats)
                for (const f of cat.features) if (f.toLowerCase().includes(q)) hits.push([f, cat.title]);
            title.textContent = 'Search results';
            count.textContent = `${hits.length} found`;
            if (!hits.length) {
                list.innerHTML = '<li class="empty">Nothing matches that. Try a shorter word, like “trade” or “server”.</li>';
                return;
            }
            const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
            list.innerHTML = hits
                .map(([f, c]) => `<li>${esc(f).replace(re, '<mark>$1</mark>')}<small>${esc(c)}</small></li>`)
                .join('');
            return;
        }
        title.textContent = current.title;
        count.textContent = `${current.features.length} features`;
        list.innerHTML = current.features.map((f) => `<li>${esc(f)}</li>`).join('');
    }

    const totalEl = $('[data-feature-total]');
    if (totalEl && cats.length) {
        const total = cats.reduce((sum, cat) => sum + cat.features.length, 0);
        totalEl.textContent = `${Math.floor(total / 10) * 10}+`;
    }

    if (cats.length && list) {
        search.addEventListener('input', render);
        render();
    }

    // ------------------------------------------------------------ cosmetics picker
    const BORDERS = [
        ['frostbite', 'Frostbite'],
        ['snowfall', 'Snowfall'],
        ['holiday-lights', 'Holiday Lights'],
        ['neon-pulse', 'Neon Pulse'],
        ['neon-orbit', 'Neon Orbit'],
        ['aurora', 'Aurora'],
    ];
    const FRAMES = [
        ['aurora-glow', 'Aurora Glow'],
        ['snowy-night', 'Snowy Night'],
        ['string-lights', 'String Lights'],
        ['frosted-edges', 'Frosted Edges'],
        ['neon-outline', 'Neon Outline'],
        ['neon-circuit', 'Neon Circuit'],
    ];
    // Small colour chips for the frame buttons (frames are too wide to thumbnail).
    const FRAME_COLORS = {
        'aurora-glow': 'linear-gradient(90deg,#3ee0b0,#4f8dff,#9a6bff)',
        'snowy-night': 'linear-gradient(180deg,#fff 0 30%,#1d3270 30%)',
        'string-lights': 'radial-gradient(circle at 20% 50%,#ff3b4e 3px,transparent 4px),radial-gradient(circle at 50% 50%,#ffcf3a 3px,transparent 4px),radial-gradient(circle at 80% 50%,#3bd46a 3px,transparent 4px),#1f4a2a',
        'frosted-edges': 'linear-gradient(90deg,#9fd4ff,#e8f7ff)',
        'neon-outline': 'linear-gradient(#0d1322,#0d1322) padding-box,linear-gradient(90deg,#ff3fd8,#35e8ff) border-box;border:3px solid transparent',
        'neon-circuit': 'repeating-linear-gradient(90deg,#3bff9e 0 2px,#04140f 2px 8px)',
    };
    const pick = { border: 'frostbite', frame: 'aurora-glow', animated: true };
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animatedBox = $('[data-animated]');
    if (reduceMotion && animatedBox) {
        animatedBox.checked = false;
        pick.animated = false;
    }
    const src = (kind, slug, animated = pick.animated) =>
        `${CDN}/${kind}-${slug}${animated ? '-animated' : ''}.webp`;

    function swatches(container, items, kind) {
        container.innerHTML = '';
        for (const [slug, name] of items) {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('aria-pressed', String(pick[kind] === slug));
            b.innerHTML =
                kind === 'frame'
                    ? `<span class="frame-chip" style="background:${FRAME_COLORS[slug]}"></span>${esc(name)}`
                    : `<img src="${src(kind, slug, false)}" alt="" loading="lazy">${esc(name)}`;
            b.addEventListener('click', () => {
                pick[kind] = slug;
                updateStage();
            });
            container.appendChild(b);
        }
    }

    function updateStage() {
        const border = $('[data-stage-border]');
        const frame = $('[data-stage-frame]');
        if (!border || !frame) return;
        border.src = src('border', pick.border);
        frame.src = src('frame', pick.frame);
        swatches($('[data-borders]'), BORDERS, 'border');
        swatches($('[data-frames]'), FRAMES, 'frame');
        const bName = BORDERS.find(([s]) => s === pick.border)[1];
        const fName = FRAMES.find(([s]) => s === pick.frame)[1];
        const picked = $('[data-picked]');
        if (picked)
            picked.textContent = `${bName} border with the ${fName} frame${pick.animated ? ', animated' : ''}.`;
    }
    animatedBox?.addEventListener('change', () => {
        pick.animated = animatedBox.checked;
        updateStage();
    });
    updateStage();

    // ------------------------------------------------------------ releases + downloads
    function notesFrom(body) {
        const text = String(body || '').replace(/\r\n/g, '\n');
        const m = text.match(/^##\s*Changes\s*\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/m);
        const lines = (m ? m[1] : text)
            .split('\n')
            .map((l) => l.replace(/^[-*\s]+|\*\*/g, '').replace(/^(RoFlux\s+)?v\d+\.\d+\.\d+:\s*/i, '').trim())
            .filter(Boolean);
        const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
        return { title: cap(lines[0] || ''), items: lines.slice(1, 6).map(cap) };
    }

    function when(iso) {
        const d = new Date(iso);
        return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    }

    async function loadReleases() {
        const timeline = $('[data-timeline]');
        try {
            const res = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=6`);
            if (!res.ok) throw new Error(res.status);
            const releases = (await res.json()).filter((r) => !r.draft && !r.prerelease);
            if (!releases.length) throw new Error('none');

            const latest = releases[0];
            const asset = (name) => latest.assets.find((a) => a.name.toLowerCase().includes(name));
            const chrome = asset('chrome');
            const firefox = asset('firefox');
            if (chrome) $$('[data-download]').forEach((a) => (a.href = chrome.browser_download_url));
            if (firefox) $$('[data-download-firefox]').forEach((a) => (a.href = firefox.browser_download_url));
            const rc = $('[data-release-count]');
            if (rc) rc.textContent = latest.tag_name;
            if (rc) rc.parentElement.lastChild.textContent = ' latest, open source';

            timeline.innerHTML = releases
                .slice(0, 4)
                .map((r) => {
                    const n = notesFrom(r.body);
                    const items = n.items.length ? `<ul>${n.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '';
                    return `<li><div class="when">${esc(when(r.published_at))}</div><h3><span class="v">${esc(r.tag_name)}</span>${esc(n.title || r.name || '')}</h3>${items}</li>`;
                })
                .join('');
        } catch {
            timeline.innerHTML =
                '<li class="timeline-empty">Couldn\u2019t reach GitHub just now. The full list is on the releases page.</li>';
        }
    }
    loadReleases();

    // ------------------------------------------------------------ install tabs
    $$('.tabs [data-tab]').forEach((tab) =>
        tab.addEventListener('click', () => {
            $$('.tabs [data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
            $$('[data-steps]').forEach((s) => (s.hidden = s.dataset.steps !== tab.dataset.tab));
        }),
    );
    if (navigator.userAgent.includes('Firefox')) $('.tabs [data-tab="firefox"]')?.click();
})();
