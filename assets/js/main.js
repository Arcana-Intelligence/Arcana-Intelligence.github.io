/* Arcana Intelligence — behaviour.
   Everything here is enhancement: without it the page is a plain indigo hero
   and a list of links. */
(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

  /* ------------------------------------------------------------------------
     Hero: build the paper layer, then drive the cut, the wheel and the tilt
     ------------------------------------------------------------------------ */
  const hero = $(".hero");
  const night = $("#hero-layer");
  let heroScroll = () => {};

  if (hero && night) {
    // Split the wordmark into letters so they can arrive one at a time.
    const word = $(".hero__word", night);
    if (word && !reduced) {
      word.setAttribute("aria-label", word.textContent.replace(/\s+/g, " ").trim());
      let c = 0;
      $$(":scope > span", word).forEach((part) => {
        const text = part.textContent;
        part.textContent = "";
        part.setAttribute("aria-hidden", "true");
        for (const ch of text) {
          const s = document.createElement("span");
          s.className = "ch";
          s.style.setProperty("--c", c++);
          s.textContent = ch;
          part.appendChild(s);
        }
      });
      word.classList.add("is-split");
    }

    const paper = night.cloneNode(true);
    paper.removeAttribute("id");
    paper.classList.replace("hero__layer--night", "hero__layer--paper");
    paper.setAttribute("aria-hidden", "true");
    paper.inert = true; // the real links live in the night layer underneath
    hero.insertBefore(paper, night.nextSibling);

    // The two layers must move as one: restart every animation in both on the
    // same tick, or the wheel would tear along the cut.
    try {
      const now = document.timeline.currentTime;
      hero.getAnimations({ subtree: true }).forEach((a) => {
        a.startTime = now;
      });
    } catch (e) {
      /* older engines: a few milliseconds of offset, nothing more */
    }

    const wheels = $$(".hero__wheel", hero);
    const emblems = $$(".hero__emblem", hero);

    let shift = 0; // entrance + pointer, px
    let sweep = 0; // scroll, px
    let px = 0; // pointer, -0.5 .. 0.5
    let py = 0;
    let tx = 0;
    let ty = 0;
    let turn = 0; // extra wheel rotation from scrolling, deg
    let raf = 0;

    const paint = () => {
      hero.style.setProperty("--shift", (shift - sweep).toFixed(1) + "px");
      const wheel = `translate(${(-px * 26).toFixed(2)}px, ${(-py * 18).toFixed(2)}px) rotate(${turn.toFixed(2)}deg)`;
      for (const w of wheels) w.style.transform = wheel;
      const tilt = `perspective(1100px) rotateY(${(px * 11).toFixed(2)}deg) rotateX(${(-py * 8).toFixed(2)}deg)`;
      for (const em of emblems) em.style.transform = tilt;
    };

    const tick = () => {
      px += (tx - px) * 0.08;
      py += (ty - py) * 0.08;
      const target = tx * 84;
      shift += (target - shift) * 0.09;
      if (Math.abs(tx - px) < 0.001 && Math.abs(ty - py) < 0.001 && Math.abs(target - shift) < 0.2) {
        px = tx;
        py = ty;
        shift = target;
        raf = 0;
      } else {
        raf = requestAnimationFrame(tick);
      }
      paint();
    };
    const follow = (x, y) => {
      tx = x;
      ty = y;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    if (!reduced) {
      // Entrance: the paper sweeps in from the right edge, once.
      const from = window.innerWidth * 0.62;
      const dur = 1250;
      const delay = 180;
      const ease = (t) => 1 - Math.pow(1 - t, 4);
      let start = 0;
      let entering = true;
      shift = from;
      paint();
      const enter = (now) => {
        if (!start) start = now + delay;
        const t = clamp((now - start) / dur, 0, 1);
        shift = from * (1 - ease(t));
        paint();
        if (t < 1) requestAnimationFrame(enter);
        else entering = false;
      };
      requestAnimationFrame(enter);

      // Afterwards the cut leans toward the pointer, the card tilts to face
      // it and the wheel drifts the other way.
      hero.addEventListener("pointermove", (e) => {
        if (entering || e.pointerType === "touch") return;
        const r = hero.getBoundingClientRect();
        follow((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      hero.addEventListener("pointerleave", () => {
        if (!entering) follow(0, 0);
      });

      // Scrolling away draws the paper across the whole hero, so the page
      // below seems to continue out of it, and gives the wheel a push.
      heroScroll = (y) => {
        const h = hero.offsetHeight;
        if (y > h) return;
        const p = clamp(y / (h * 0.86), 0, 1);
        sweep = p * p * (hero.offsetWidth * 0.74 + h * 0.27);
        turn = y * 0.05;
        if (!raf) paint();
      };
    }
  }

  /* ------------------------------------------------------------------------
     Ticker: repeat the set until it can loop without a seam
     ------------------------------------------------------------------------ */
  const ticker = $("#ticker");
  if (ticker && !reduced) {
    const set = ticker.firstElementChild;
    const copies = Math.max(2, Math.ceil((window.innerWidth * 2) / Math.max(set.offsetWidth, 1)) + 1);
    for (let i = 1; i < copies; i++) ticker.appendChild(set.cloneNode(true));
    ticker.style.setProperty("--copies", copies);
    ticker.style.animationDuration = (set.offsetWidth / 42).toFixed(1) + "s";
  }

  /* ------------------------------------------------------------------------
     Sticky bar, section spy, moon phase
     ------------------------------------------------------------------------ */
  const bar = $("#bar");
  const moonLit = $("#moon-lit");
  const moonName = $("#moon-name");
  const spyLinks = $$("[data-spy]");
  const spied = spyLinks.map((a) => document.getElementById(a.dataset.spy)).filter(Boolean);

  const PHASES = [
    [0.04, "New moon"],
    [0.4, "Waxing crescent"],
    [0.6, "First quarter"],
    [0.96, "Waxing gibbous"],
    [Infinity, "Full moon"],
  ];

  // Lit part of a disc of radius 10: p = 0 is new, p = 1 is full.
  const moonPath = (p) => {
    const R = 10;
    if (p <= 0.001) return "";
    const rx = (R * Math.abs(1 - 2 * p)).toFixed(2);
    const sweep = p < 0.5 ? 0 : 1;
    return `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx} ${R} 0 0 ${sweep} 0 ${-R}Z`;
  };

  let lastPhase = "";
  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;

    heroScroll(y);

    if (bar && hero) {
      const on = y > hero.offsetHeight - 120;
      if (on !== bar.classList.contains("is-on")) {
        bar.classList.toggle("is-on", on);
        bar.inert = !on;
      }
    }

    const max = document.documentElement.scrollHeight - vh;
    const p = max > 0 ? clamp(y / max, 0, 1) : 0;
    if (moonLit) moonLit.setAttribute("d", moonPath(p));
    if (moonName) {
      const name = PHASES.find(([limit]) => p < limit)[1];
      if (name !== lastPhase) {
        moonName.textContent = name;
        lastPhase = name;
      }
    }

    let active = "";
    for (const sec of spied) {
      if (sec.getBoundingClientRect().top <= vh * 0.4) active = sec.id;
    }
    for (const a of spyLinks) a.classList.toggle("is-on", a.dataset.spy === active);
  };

  let scrollRaf = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        onScroll();
      });
    },
    { passive: true }
  );
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ------------------------------------------------------------------------
     The draw: a wheel of cards turns, three come out, a word takes the stage
     ------------------------------------------------------------------------ */
  const ARCANA = [
    ["0", "The Fool"],
    ["I", "The Magician"],
    ["II", "The High Priestess"],
    ["III", "The Empress"],
    ["IV", "The Emperor"],
    ["V", "The Hierophant"],
    ["VI", "The Lovers"],
    ["VII", "The Chariot"],
    ["VIII", "Strength"],
    ["IX", "The Hermit"],
    ["X", "Wheel of Fortune"],
    ["XI", "Justice"],
    ["XII", "The Hanged Man"],
    ["XIII", "Death"],
    ["XIV", "Temperance"],
    ["XV", "The Devil"],
    ["XVI", "The Tower"],
    ["XVII", "The Star"],
    ["XVIII", "The Moon"],
    ["XIX", "The Sun"],
    ["XX", "Judgement"],
    ["XXI", "The World"],
  ];

  const deal = $("#deal");
  const floor = $("#deal-stage");
  const wheel = $("#deal-wheel");
  if (deal && floor && wheel) {
    const N = ARCANA.length;
    const mod = (n, m) => ((n % m) + m) % m;

    // One swatch per card. The scale runs from lilac down to midnight and
    // back, so the deck can go round without a seam.
    const STOPS = [
      [0.0, [184, 172, 220]],
      [0.12, [122, 103, 167]],
      [0.27, [64, 52, 180]],
      [0.4, [46, 37, 134]],
      [0.52, [35, 27, 105]],
      [0.66, [17, 14, 39]],
      [0.78, [35, 27, 105]],
      [0.86, [46, 37, 134]],
      [0.93, [122, 103, 167]],
      [1.0, [184, 172, 220]],
    ];
    const TONES = ARCANA.map((_, i) => {
      const t = i / N;
      let k = 1;
      while (STOPS[k][0] < t) k++;
      const [t0, a] = STOPS[k - 1];
      const [t1, b] = STOPS[k];
      const f = (t - t0) / (t1 - t0);
      const rgb = a.map((v, j) => Math.round(v + (b[j] - v) * f));
      const light = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255 > 0.47;
      return { c: `rgb(${rgb.join(" ")})`, on: light ? "var(--ink)" : "var(--paper)" };
    });

    // Where the three cards land, in card widths, card heights and degrees.
    const LANDINGS = [
      [[-0.7, -0.05, -14], [0.02, 0.07, 7], [0.72, -0.04, -21]],
      [[-0.68, 0.05, 14], [0, -0.06, -7], [0.7, 0.05, 21]],
      [[-0.72, -0.02, -21], [0, 0.06, 14], [0.68, -0.05, -7]],
    ];

    const sets = $$(".deal__set", floor).map((el, n) => {
      const word = $(".deal__word", el);
      const picks = $$(".deal__cards li", el).map((li) => ({
        i: Number(li.dataset.i),
        key: li.dataset.key || "",
      }));
      picks.forEach((pick, k) => {
        const [x, y, r] = LANDINGS[n % LANDINGS.length][k % 3];
        const [num, name] = ARCANA[pick.i];
        const tone = TONES[pick.i];
        const chip = document.createElement("div");
        chip.className = "chip";
        chip.setAttribute("aria-hidden", "true");
        chip.style.cssText = `--x:${x};--y:${y};--r:${r}deg;--k:${k};--c:${tone.c};--on:${tone.on}`;
        chip.innerHTML =
          `<div class="chip__lens"></div>` +
          `<div class="chip__tag"><div class="chip__lens"></div><b>${num}</b><span>${name}</span><em>${pick.key}</em></div>`;
        // the same word again, once in the card's colours and once on its label
        $$(".chip__lens", chip).forEach((lens) => lens.appendChild(word.cloneNode(true)));
        el.appendChild(chip);
      });
      return { el, center: Number(el.dataset.center) || 0, drawn: new Set(picks.map((p) => p.i)) };
    });

    const tabs = $$(".deal__tab", deal);
    const pause = $("#deal-pause");
    const DWELL = 5200;
    deal.style.setProperty("--dwell", `${DWELL}ms`);

    let slots = [];
    let stepDeg = 2;
    let pos = sets.length ? sets[0].center - 16 : 0; // which card stands at the top
    let drawn = null;
    let cur = -1;
    let ticket = 0;
    let raf = 0;
    let timer = 0;
    let playing = !reduced;
    let inView = false;
    let held = false;

    const paint = (force) => {
      const base = Math.round(pos);
      const frac = pos - base;
      for (const s of slots) {
        const off = s.k - frac;
        s.el.style.transform = `rotate(${(off * stepDeg).toFixed(3)}deg)`;
        const idx = mod(base + s.k, N);
        if (force || s.idx !== idx) {
          s.idx = idx;
          s.el.style.setProperty("--c", TONES[idx].c);
          s.el.style.setProperty("--on", TONES[idx].on);
          s.num.textContent = ARCANA[idx][0];
          s.name.textContent = ARCANA[idx][1];
        }
        s.el.classList.toggle("is-drawn", !!drawn && drawn.has(idx) && Math.abs(off) < N / 2);
      }
    };

    // Size the wheel to the stage and lay out as many cards as the arc shows.
    const layout = () => {
      const W = floor.clientWidth;
      if (!W) return;
      floor.style.setProperty("--W", `${W}px`);
      const cw = clamp(W * 0.085, 60, 128);
      const R = Math.max(W * 1.6, 1000);
      const step = (cw * 0.58) / R;
      stepDeg = (step * 180) / Math.PI;
      wheel.style.setProperty("--wcw", `${cw.toFixed(1)}px`);
      wheel.style.setProperty("--R", `${R.toFixed(1)}px`);
      const half = Math.ceil(Math.asin(Math.min(0.98, (W / 2 + cw) / R)) / step) + 1;
      if (slots.length !== half * 2 + 1) {
        wheel.textContent = "";
        slots = [];
        for (let k = -half; k <= half; k++) {
          const el = document.createElement("div");
          el.className = "wcard";
          el.innerHTML =
            `<div class="wcard__face"><b></b><svg viewBox="0 0 24 24"><use href="#star"/></svg></div>` +
            `<span class="wcard__name"></span>`;
          wheel.appendChild(el);
          const slot = { el, k, idx: -1, num: $("b", el), name: $(".wcard__name", el) };
          el.addEventListener("pointerenter", (e) => {
            if (e.pointerType !== "touch") hold(slot);
          });
          el.addEventListener("click", () => hold(el.classList.contains("is-active") ? null : slot));
          slots.push(slot);
        }
      }
      paint(true);
    };

    // A card under the pointer shows its name, and the play waits for it.
    const hold = (slot) => {
      slots.forEach((s) => s.el.classList.toggle("is-active", s === slot));
      held = !!slot;
      schedule();
    };
    wheel.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") hold(null);
    });

    const schedule = () => {
      clearTimeout(timer);
      tabs.forEach((t) => t.classList.remove("is-run"));
      if (!playing || !inView || held || document.hidden || cur < 0 || sets.length < 2) return;
      if (!sets[cur].el.classList.contains("is-on")) return; // still on its way
      const tab = tabs[cur];
      if (tab) {
        void tab.offsetWidth;
        tab.classList.add("is-run");
      }
      timer = setTimeout(() => go((cur + 1) % sets.length), DWELL);
    };

    const go = (n) => {
      if (n === cur) return schedule();
      const mine = ++ticket;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      const first = cur < 0;
      sets.forEach((s, k) => {
        s.el.classList.remove("is-on");
        s.el.classList.toggle("is-up", k === n);
      });
      cur = n;
      tabs.forEach((t, k) => {
        t.classList.remove("is-run");
        if (k === n) t.setAttribute("aria-current", "true");
        else t.removeAttribute("aria-current");
      });
      drawn = null;

      // always turn the same way, to the next time this card comes round
      pos = mod(pos, N);
      let to = sets[n].center;
      while (to < pos + 7) to += N;

      const land = () => {
        if (mine !== ticket) return;
        drawn = sets[n].drawn;
        sets[n].el.classList.add("is-on");
        paint(true);
        schedule();
      };
      if (reduced) {
        pos = to;
        land();
        return;
      }
      paint(true);
      const from = pos;
      const dur = 1250;
      const start = performance.now() + (first ? 0 : 240);
      let landed = false;
      const frame = (now) => {
        if (mine !== ticket) return;
        const p = clamp((now - start) / dur, 0, 1);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        pos = from + (to - from) * e;
        paint();
        if (!landed && p >= 0.7) {
          landed = true;
          land();
        }
        if (p < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    tabs.forEach((t, k) => t.addEventListener("click", () => go(k)));
    if (pause) {
      if (reduced) pause.hidden = true;
      pause.addEventListener("click", () => {
        playing = !playing;
        pause.textContent = playing ? "Pause" : "Play";
        pause.setAttribute("aria-pressed", String(!playing));
        schedule();
      });
    }
    document.addEventListener("visibilitychange", schedule);

    layout();
    if ("ResizeObserver" in window) new ResizeObserver(layout).observe(floor);
    else window.addEventListener("resize", layout);

    // Start when the stage is on screen, and rest when it is not.
    if (reduced || !("IntersectionObserver" in window)) {
      inView = true;
      if (sets.length) go(0);
    } else {
      new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView && cur < 0 && sets.length) go(0);
          else schedule();
        },
        { threshold: 0.3 }
      ).observe(floor);
    }
  }

  /* ------------------------------------------------------------------------
     Scroll reveal. [data-reveal] rises along the slant; [data-seen] only
     receives the class and choreographs itself (the three principle cards).
     ------------------------------------------------------------------------ */
  const seen = (el) => {
    el.classList.add("is-in");
    if (el.classList.contains("draw")) {
      const i = Number(el.style.getPropertyValue("--i")) || 0;
      setTimeout(() => el.classList.add("is-live"), reduced ? 0 : 1500 + i * 190);
    }
  };
  const revealables = $$("[data-reveal], [data-seen]");
  if (reduced || !("IntersectionObserver" in window)) {
    revealables.forEach(seen);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          seen(entry.target);
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -14% 0px", threshold: 0.05 }
    );
    revealables.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     Cards that turn to face the pointer
     ------------------------------------------------------------------------ */
  if (!reduced) {
    $$("[data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--ry", ((x - 0.5) * 22).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * 16).toFixed(2) + "deg");
        el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--rx", "0deg");
      });
    });
  }

  /* ------------------------------------------------------------------------
     The menu: hovering or focusing a row turns its card face up
     ------------------------------------------------------------------------ */
  const menu = $("#menu");
  const stage = $("#stage");
  if (menu && stage) {
    const rows = $$(".menu__row", menu);
    const cards = $$(".card", stage);
    const counter = $("#stage-n");
    const ghost = $("#ghost");

    const select = (row) => {
      if (row.classList.contains("is-active")) return;
      rows.forEach((r) => r.classList.toggle("is-active", r === row));
      cards.forEach((c) => c.classList.toggle("is-active", c.dataset.card === row.dataset.card));
      if (counter) counter.textContent = String(rows.indexOf(row) + 1).padStart(2, "0");
      if (ghost) {
        ghost.textContent = row.dataset.num || "";
        ghost.classList.remove("is-swap");
        void ghost.offsetWidth; // restart the animation
        ghost.classList.add("is-swap");
      }
    };

    rows.forEach((row) => {
      const item = $(".menu__item", row);
      row.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "touch") select(row);
      });
      item.addEventListener("focus", () => select(row));
      item.addEventListener("click", () => select(row));
    });

    // Up / down move through the rows, as in any menu.
    menu.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const i = rows.findIndex((r) => r.contains(document.activeElement));
      if (i < 0) return;
      e.preventDefault();
      const next = rows[(i + (e.key === "ArrowDown" ? 1 : rows.length - 1)) % rows.length];
      $(".menu__item", next).focus();
    });
  }
})();
