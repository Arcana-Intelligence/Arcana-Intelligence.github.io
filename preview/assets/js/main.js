/* Arcana Intelligence — behaviour.
   Content comes from data.js (window.ARCANA). This file deals the hero ring,
   turns cards over, and draws the research table, the deck and the court. */
(() => {
  "use strict";

  const D = window.ARCANA || {};
  const DECK = D.deck || [];
  const N = DECK.length;
  const FIELDS = D.fields || [];
  const PAPERS = D.papers || [];
  const PEOPLE = D.people || [];
  const LINKS = D.links || {};

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const mod = (n, m) => ((n % m) + m) % m;
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // tools/build_preview.py packs the images into the page as window.ARCANA_INLINE
  const INLINE = window.ARCANA_INLINE || null;
  const asset = (path) => (INLINE && INLINE[path]) || path;
  const BACK = asset("assets/img/card-back.svg");
  // three sizes of every face: sm 396px, md 594px, full 880px wide
  // (the packed preview carries no full-size faces, so it falls back to md)
  const face = (i, size) => {
    const dir = size || (INLINE ? "md" : "");
    return asset(`assets/img/cards/${dir ? dir + "/" : ""}${DECK[i].id}.webp`);
  };
  const faceSet = (i) => (INLINE ? "" : `${face(i, "sm")} 396w, ${face(i, "md")} 594w, ${face(i)} 880w`);
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#star"/></svg>';
  const fieldOf = (id) => FIELDS.find((f) => f.id === id) || { name: id, short: id, tone: "royal" };
  const holderOf = (i) => PEOPLE.find((p) => p.card === i);

  /* ------------------------------------------------------------------------
     Links that depend on data.js
     ------------------------------------------------------------------------ */
  const mailHref = LINKS.email ? `mailto:${LINKS.email}` : LINKS.github || "#";
  const joinHref = LINKS.join || mailHref;
  $$("[data-link]").forEach((a) => {
    const href = { join: joinHref, email: mailHref, github: LINKS.github }[a.dataset.link];
    if (href) a.href = href;
  });

  /* ------------------------------------------------------------------------
     Cards. Every .tcard in the page gets the same two faces.
     ------------------------------------------------------------------------ */
  const buildCard = (host) => {
    host.innerHTML =
      `<div class="tcard__tilt"><i class="tcard__slab"></i><div class="tcard__flip">` +
      `<div class="tcard__face tcard__face--back"><img src="${BACK}" alt="" draggable="false"></div>` +
      `<div class="tcard__face tcard__face--front"><img alt="" draggable="false" decoding="async"><i class="tcard__sheen"></i></div>` +
      `</div></div>`;
    host._img = $(".tcard__face--front img", host);
    if (host.dataset.n) setCard(host, Number(host.dataset.n));
  };
  const setCard = (host, i) => {
    host._img.sizes = Math.ceil(host.offsetWidth || 320) + "px";
    host._img.srcset = faceSet(i);
    host._img.src = face(i, "md");
    host._img.alt = `${DECK[i].n} ${DECK[i].en}`;
    host.dataset.n = i;
  };
  // Turn a card face down, change what is on it, and turn it up again.
  const turnTo = (host, i) => {
    clearTimeout(host._t);
    const show = () => {
      if (i != null) setCard(host, i);
      host.classList.toggle("is-up", i != null);
    };
    if (host.classList.contains("is-up") && !reduced) {
      host.classList.remove("is-up");
      host._t = setTimeout(show, 360);
    } else {
      show();
    }
  };

  // A card under the pointer leans toward it.
  const tilt = (host, max = 9, allow = () => true) => {
    if (reduced) return;
    host.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch" || !allow()) return;
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      host.style.setProperty("--ry", (x * 2 * max).toFixed(2) + "deg");
      host.style.setProperty("--rx", (-y * 2 * max).toFixed(2) + "deg");
      host.style.setProperty("--sx", ((x + 0.5) * 100).toFixed(1) + "%");
      host.style.setProperty("--sy", ((y + 0.5) * 100).toFixed(1) + "%");
      host.classList.add("is-live");
    });
    host.addEventListener("pointerleave", () => {
      host.classList.remove("is-live");
      host.style.setProperty("--rx", "0deg");
      host.style.setProperty("--ry", "0deg");
    });
  };

  // A panel whose contents drift a little against the pointer (--px, --py).
  const drift = (panel) => {
    if (!panel || reduced) return;
    panel.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = panel.getBoundingClientRect();
      panel.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      panel.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    panel.addEventListener("pointerleave", () => {
      panel.style.setProperty("--px", 0);
      panel.style.setProperty("--py", 0);
    });
  };

  if (N) {
    $$(".tcard").forEach(buildCard);
    $$(".tcard[data-tilt]").forEach((c) => tilt(c));
  }

  /* ------------------------------------------------------------------------
     The drawn card (dialog)
     ------------------------------------------------------------------------ */
  const drawn = $("#drawn");
  let drawnCard = 0;
  let lastFocus = null;
  let selectSeat = () => {};

  const fillDrawn = (i) => {
    const c = DECK[i];
    const who = holderOf(i);
    drawnCard = i;
    $("#drawn-num").textContent = c.n;
    $("#drawn-name").textContent = c.en;
    $("#drawn-zh").textContent = c.zh;
    $("#drawn-says").textContent = c.says;
    $("#drawn-holder").textContent = who ? `Held by ${who.name}` : "Nobody holds this card yet";
  };
  const openDrawn = (i) => {
    if (!drawn || !N) return;
    const card = $(".tcard--drawn", drawn);
    lastFocus = document.activeElement;
    fillDrawn(i);
    card.classList.remove("is-up");
    setCard(card, i);
    drawn.hidden = false;
    document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        drawn.classList.add("is-open");
        setTimeout(() => card.classList.add("is-up"), reduced ? 0 : 520);
        setTimeout(() => drawn.classList.add("is-read"), reduced ? 0 : 880);
      })
    );
    $(".drawn__close", drawn).focus({ preventScroll: true });
  };
  const closeDrawn = () => {
    if (!drawn || drawn.hidden) return;
    drawn.classList.remove("is-open", "is-read");
    document.documentElement.style.overflow = "";
    setTimeout(
      () => {
        drawn.hidden = true;
      },
      reduced ? 0 : 380
    );
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  const randomCard = (not) => {
    let k = Math.floor(Math.random() * N);
    if (k === not) k = (k + 1 + Math.floor(Math.random() * (N - 1))) % N;
    return k;
  };
  if (drawn) {
    $$("[data-close]", drawn).forEach((b) => b.addEventListener("click", closeDrawn));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawn();
    });
    $("[data-again]", drawn).addEventListener("click", () => {
      const card = $(".tcard--drawn", drawn);
      const k = randomCard(drawnCard);
      drawn.classList.remove("is-read");
      card.classList.remove("is-up");
      setTimeout(
        () => {
          fillDrawn(k);
          setCard(card, k);
          card.classList.add("is-up");
          setTimeout(() => drawn.classList.add("is-read"), reduced ? 0 : 360);
        },
        reduced ? 0 : 420
      );
    });
    $("[data-goto]", drawn).addEventListener("click", () => {
      const k = drawnCard;
      lastFocus = null;
      closeDrawn();
      selectSeat(k, true);
    });
  }

  /* ------------------------------------------------------------------------
     Hero: the ring of twenty-two
     ------------------------------------------------------------------------ */
  const hero = $(".hero");
  let heroPush = () => {};
  let spinTo = (k, done) => done();

  // Split the wordmark so its letters can arrive one at a time.
  const word = $(".hero__word");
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
  }

  if (hero && N) {
    const rings = $$(".orbit__ring", hero);
    const STEP = 360 / N;
    const IDLE = reduced ? 0 : -4.4; // degrees a second
    const cards = [];
    rings.forEach((ring) => {
      const back = ring.dataset.ring === "back";
      for (let i = 0; i < N; i++) {
        const c = document.createElement("div");
        c.className = "orbit__card";
        c.dataset.i = i;
        const img = new Image();
        img.decoding = "async";
        img.draggable = false;
        img.alt = "";
        if (back) {
          img.src = BACK;
        } else {
          // the near cards are drawn large; sharp screens get the full-size art
          img.srcset = faceSet(i);
          img.sizes = "(max-width: 640px) 30vw, 14vw";
          img.src = face(i, "sm");
        }
        c.appendChild(img);
        ring.appendChild(c);
        cards.push({ el: c, i, back });
      }
    });

    let R = 600;
    let spin = 0;
    let vel = reduced ? 0 : -150;
    let front = -1;
    let dragging = false;
    let glide = null; // { from, to, start, dur, done }
    let introStart = 0;
    let dealt = reduced; // true once every card has reached the ring
    const T = new Array(N).fill(reduced ? 1 : 0); // how far out each card is

    const place = () => {
      for (const c of cards) {
        const t = T[c.i];
        c.el.style.transform =
          `rotateY(${(c.i * STEP * t).toFixed(3)}deg) translateZ(${(R * t).toFixed(1)}px)` +
          (c.back ? " rotateY(180deg)" : "");
      }
    };
    const layout = () => {
      const W = hero.clientWidth;
      const H = hero.clientHeight;
      // sized so the far arc clears the navigation and the name fits in the opening
      R = W <= 640 ? Math.min(W * 0.9, H * 0.36) : Math.min(W * 0.4, H * 0.64);
      hero.style.setProperty("--R", R.toFixed(1) + "px");
      hero.style.setProperty("--cw", (R * 0.2856 * 0.9).toFixed(1) + "px");
      place();
    };

    const passN = $("#pass-n");
    const passEn = $("#pass-en");
    const passZh = $("#pass-zh");
    const paint = () => {
      const tr = `rotateY(${spin.toFixed(3)}deg)`;
      rings[0].style.transform = tr;
      rings[1].style.transform = tr;
      const f = mod(Math.round(-spin / STEP), N);
      if (f !== front) {
        front = f;
        if (passN) {
          passN.textContent = DECK[f].n;
          passEn.textContent = DECK[f].en;
          passZh.textContent = DECK[f].zh;
        }
      }
    };

    let running = false;
    let last = 0;
    const frame = (now) => {
      if (!running) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!dealt) {
        if (!introStart) introStart = now + 200;
        let all = true;
        for (let i = 0; i < N; i++) {
          const p = clamp((now - introStart - i * 26) / 1150, 0, 1);
          T[i] = 1 - Math.pow(1 - p, 4);
          if (p < 1) all = false;
        }
        place();
        dealt = all;
      }

      if (glide) {
        const p = clamp((now - glide.start) / glide.dur, 0, 1);
        spin = glide.from + (glide.to - glide.from) * (1 - Math.pow(1 - p, 4));
        if (p >= 1) {
          const done = glide.done;
          glide = null;
          vel = 0;
          if (done) done();
        }
      } else if (!dragging) {
        vel += (IDLE - vel) * Math.min(1, dt * 1.5);
        spin += vel * dt;
      }
      paint();
      requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };

    layout();
    paint();
    window.addEventListener("resize", layout);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) start();
        else running = false;
      }).observe(hero);
    } else {
      start();
    }
    setTimeout(() => hero.classList.add("is-in"), reduced ? 0 : 520);

    // Drag to turn the deck; let go and it coasts back to its idle pace.
    let lastX = 0;
    let lastT = 0;
    let moved = 0;
    let downCard = null;
    hero.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("a, button")) return;
      dragging = true;
      glide = null;
      moved = 0;
      lastX = e.clientX;
      lastT = e.timeStamp;
      downCard = e.target.closest(".orbit--front .orbit__card");
      hero.classList.add("is-drag");
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dt = Math.max((e.timeStamp - lastT) / 1000, 0.001);
      const k = 52 / R; // degrees for each pixel
      moved += Math.abs(dx);
      spin += dx * k;
      vel = clamp(vel * 0.6 + ((dx * k) / dt) * 0.4, -520, 520);
      lastX = e.clientX;
      lastT = e.timeStamp;
      if (reduced) paint();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      hero.classList.remove("is-drag");
      if (moved < 6 && downCard) openDrawn(Number(downCard.dataset.i));
      downCard = null;
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", () => {
      moved = 99;
      release();
    });

    // The whole ring leans a little toward the pointer.
    if (!reduced) {
      hero.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const r = hero.getBoundingClientRect();
        hero.style.setProperty("--lz", (((e.clientX - r.left) / r.width - 0.5) * 5).toFixed(2) + "deg");
        hero.style.setProperty("--lx", (((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2) + "deg");
      });
      hero.addEventListener("pointerleave", () => {
        hero.style.setProperty("--lz", "0deg");
        hero.style.setProperty("--lx", "0deg");
      });
    }

    // Scrolling gives the ring a push.
    heroPush = (dy) => {
      if (!reduced && !glide) vel = clamp(vel - dy * 1.4, -420, 420);
    };

    // Bring card k to the front, then call back.
    spinTo = (k, done) => {
      const r = hero.getBoundingClientRect();
      if (reduced || r.bottom < 120) return done();
      let to = -k * STEP;
      while (to > spin - 200) to -= 360;
      glide = { from: spin, to, start: performance.now(), dur: 1500, done };
    };
  } else if (hero) {
    hero.classList.add("is-in");
  }

  $$("[data-draw]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!N) return;
      const k = randomCard(-1);
      spinTo(k, () => openDrawn(k));
    })
  );

  /* ------------------------------------------------------------------------
     Menu (small screens)
     ------------------------------------------------------------------------ */
  const menu = $("#menu");
  if (menu) {
    const toggles = $$("[data-menu]");
    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      menu.inert = !open;
      document.documentElement.style.overflow = open ? "hidden" : "";
      toggles.forEach((b) => b.hasAttribute("aria-expanded") && b.setAttribute("aria-expanded", String(open)));
      if (open) $(".menu__close", menu).focus({ preventScroll: true });
    };
    toggles.forEach((b) => b.addEventListener("click", () => setMenu(!menu.classList.contains("is-open"))));
    menu.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
    });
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
    ticker.style.animationDuration = (set.offsetWidth / 46).toFixed(1) + "s";
  }

  /* ------------------------------------------------------------------------
     Research: the draw. For each direction a card comes up out of the wheel.
     ------------------------------------------------------------------------ */
  let selectPaper = () => {};
  const draw = $("#draw");
  if (draw && FIELDS.length && N) {
    const band = draw.closest(".draw");
    const tabsEl = $(".draw__tabs", draw);
    const pause = $(".draw__pause", draw);
    const card = $(".draw__card", draw);
    const countEl = $(".draw__count b", draw);
    const totalEl = $(".draw__count span", draw);
    const nameEl = $(".draw__name", draw);
    const arcanaEl = $(".draw__arcana", draw);
    const turn = $(".draw__turn", draw);
    const DWELL = 5200;
    const two = (n) => String(n).padStart(2, "0");
    draw.style.setProperty("--dwell", DWELL + "ms");
    totalEl.textContent = "/ " + two(FIELDS.length);

    tabsEl.innerHTML = FIELDS.map(
      (f, k) => `<li><button type="button" class="draw__tab" data-go="${k}"><i>${two(k + 1)}</i>${esc(f.short)}</button></li>`
    ).join("");
    const tabs = $$(".draw__tab", draw);

    // The wheel: a fan of identical backs on a very large circle. Because the
    // backs are all alike, it can turn a few places and snap back unseen.
    const HALF = 34;
    let stepDeg = 2;
    let w = "";
    for (let k = -HALF; k <= HALF; k++) w += `<div class="wcard" style="--k:${k}"><img src="${BACK}" alt=""></div>`;
    turn.innerHTML = w;
    const layout = () => {
      const W = band.clientWidth;
      if (!W) return;
      const wcw = clamp(W * 0.074, 64, 112);
      const R = Math.max(W * 1.2, 1000);
      stepDeg = ((wcw * 0.6) / R) * (180 / Math.PI);
      draw.style.setProperty("--wcw", wcw.toFixed(1) + "px");
      draw.style.setProperty("--R", R.toFixed(0) + "px");
      draw.style.setProperty("--step", stepDeg.toFixed(4) + "deg");
    };
    layout();
    window.addEventListener("resize", layout);

    const hasCard = (f) => f.card != null && !!DECK[f.card];
    const fill = (n) => {
      const f = FIELDS[n];
      const words = f.name.split(" ");
      const last = words.pop();
      countEl.textContent = two(n + 1);
      nameEl.innerHTML = (words.length ? `<span>${esc(words.join(" "))}</span>` : "") + `<span>${esc(last)}</span>`;
      if (hasCard(f)) {
        setCard(card, f.card);
        arcanaEl.innerHTML = `<b>${esc(DECK[f.card].n)}</b>${esc(DECK[f.card].en)}`;
      } else {
        arcanaEl.textContent = "Card to be drawn";
      }
    };

    let cur = -1;
    let ticket = 0;
    let timer = 0;
    let playing = !reduced;
    let inView = false;
    let held = false;

    const schedule = () => {
      clearTimeout(timer);
      tabs.forEach((t) => t.classList.remove("is-run"));
      if (!playing || !inView || held || document.hidden || cur < 0 || FIELDS.length < 2) return;
      const tab = tabs[cur];
      void tab.offsetWidth; // restart the bar
      tab.classList.add("is-run");
      timer = setTimeout(() => go((cur + 1) % FIELDS.length), DWELL);
    };

    const go = (n) => {
      if (n === cur) return schedule();
      const mine = ++ticket;
      const first = cur < 0;
      clearTimeout(timer);
      cur = n;
      tabs.forEach((t, k) => {
        t.classList.remove("is-run");
        if (k === n) t.setAttribute("aria-current", "true");
        else t.removeAttribute("aria-current");
      });
      const up = () => {
        if (mine !== ticket) return;
        fill(n);
        band.classList.remove("is-away");
        setTimeout(() => mine === ticket && card.classList.toggle("is-up", hasCard(FIELDS[n])), reduced ? 0 : 240);
        schedule();
      };
      if (reduced) return up();
      // the card goes back down, the wheel turns, the next one comes up
      band.classList.add("is-away");
      card.classList.remove("is-up");
      turn.style.setProperty("--turn", (-7 * stepDeg).toFixed(3) + "deg");
      setTimeout(() => {
        turn.classList.add("is-snap");
        turn.style.setProperty("--turn", "0deg");
        void turn.offsetWidth;
        turn.classList.remove("is-snap");
      }, 1150);
      setTimeout(up, first ? 500 : 640);
    };

    tabs.forEach((t, k) => t.addEventListener("click", () => go(k)));
    card.addEventListener("click", () => {
      const f = FIELDS[cur];
      if (f && hasCard(f)) openDrawn(f.card);
    });
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      held = true;
      schedule();
    });
    card.addEventListener("pointerleave", () => {
      held = false;
      schedule();
    });
    if (reduced) pause.hidden = true;
    pause.addEventListener("click", () => {
      playing = !playing;
      pause.textContent = playing ? "Pause" : "Play";
      pause.setAttribute("aria-pressed", String(!playing));
      schedule();
    });
    document.addEventListener("visibilitychange", schedule);

    if (reduced || !("IntersectionObserver" in window)) {
      inView = true;
      go(0);
    } else {
      band.classList.add("is-away");
      new IntersectionObserver(
        ([entry]) => {
          inView = entry.isIntersecting;
          if (inView && cur < 0) go(0);
          else schedule();
        },
        { threshold: 0.3 }
      ).observe(draw);
    }
  }

  /* ------------------------------------------------------------------------
     Papers: The Deck
     ------------------------------------------------------------------------ */
  const deckList = $("#deck-list");
  const deckStage = $("#deck-stage");
  if (deckList && deckStage && PAPERS.length) {
    const stageCard = $(".tcard", deckStage);
    const nameEl = $(".deck__card-name", deckStage);
    const qEl = $(".deck__why-q", deckStage);
    const aEl = $(".deck__why-a", deckStage);

    deckList.innerHTML = PAPERS.map((p) => {
      const open = !!p.title && p.card != null;
      const f = fieldOf(p.field);
      const more = open
        ? (p.subtitle ? `<p class="row__sub">${esc(p.subtitle)}</p>` : "") +
          (p.authors ? `<p class="row__by">${esc(p.authors)}</p>` : "") +
          (p.gist ? `<p class="row__gist">${esc(p.gist)}</p>` : "") +
          ((p.links || []).length
            ? `<p class="row__links">${p.links
                .map(
                  (l, k) =>
                    `<a class="btn${k ? "" : " btn--solid"}" href="${esc(l.href)}" rel="noopener"><span>${esc(l.label)}</span></a>`
                )
                .join("")}</p>`
            : "")
        : `<p class="row__gist">${esc(p.hint || "In preparation")}. Its card is drawn when the paper is out.</p>`;
      return (
        `<li class="row${open ? "" : " row--sealed"}" data-id="${esc(p.id)}">` +
        `<button type="button" class="row__head" aria-expanded="false">` +
        `<span class="row__num">${open ? esc(DECK[p.card].n) : "—"}</span>` +
        `<span><span class="row__title">${open ? esc(p.title) : "Face down"}</span>` +
        `<span class="row__meta">${esc(f.name)}<i>/</i>${open ? esc(p.year || "") : "To be dealt"}</span></span>` +
        `</button><div class="row__more"><div><div class="row__inner">${more}</div></div></div></li>`
      );
    }).join("");

    const rows = $$(".row", deckList);
    let current = null;
    selectPaper = (id, scroll) => {
      const p = PAPERS.find((x) => x.id === id) || PAPERS[0];
      if (current !== p.id) {
        current = p.id;
        const open = !!p.title && p.card != null;
        rows.forEach((r) => {
          const on = r.dataset.id === p.id;
          r.classList.toggle("is-on", on);
          $(".row__head", r).setAttribute("aria-expanded", String(on));
          $(".row__more", r).inert = !on;
        });
        turnTo(stageCard, open ? p.card : null);
        if (open) {
          nameEl.innerHTML = `<b>${esc(DECK[p.card].n)}</b>${esc(DECK[p.card].en)}`;
          qEl.textContent = "Why this card?";
          aEl.textContent = p.why || DECK[p.card].says;
        } else {
          nameEl.textContent = "Face down";
          qEl.textContent = "Not drawn yet.";
          aEl.textContent = "A paper gets its card when it is released, chosen by what the work changes.";
        }
      }
      if (scroll) {
        const row = rows.find((r) => r.dataset.id === p.id);
        if (row) row.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      }
    };
    rows.forEach((r) => $(".row__head", r).addEventListener("click", () => selectPaper(r.dataset.id)));
    selectPaper(PAPERS[0].id);
  }

  /* ------------------------------------------------------------------------
     Readings and The Spread
     ------------------------------------------------------------------------ */
  $$("[data-list]").forEach((box) => {
    const items = D[box.dataset.list] || [];
    const cta = `<a class="btn btn--solid" href="${esc(mailHref)}" rel="noopener"><span>${esc(box.dataset.cta)}</span></a>`;
    if (!items.length) {
      box.innerHTML =
        `<div class="note__empty"><img src="${BACK}" alt="" width="96" height="131">` +
        `<div><p>${esc(box.dataset.empty)}</p>${cta}</div></div>`;
      return;
    }
    box.innerHTML =
      `<ol class="note__list">` +
      items
        .map(
          (it) =>
            `<li><a href="${esc(it.href || "#")}" rel="noopener"><time>${esc(it.date || "")}</time>` +
            `<span><b>${esc(it.title)}</b><span>${esc([it.by, it.note].filter(Boolean).join(" / "))}</span></span></a></li>`
        )
        .join("") +
      `</ol>${cta}`;
  });

  /* ------------------------------------------------------------------------
     People: The Court
     ------------------------------------------------------------------------ */
  const ICONS = {
    home: ["Homepage", "M3.5 11.2 12 3.6l8.5 7.6M6 9.4V20h12V9.4"],
    scholar: ["Google Scholar", "M2 9.2 12 4.4l10 4.8-10 4.8zM6.4 11.6v4.6c2.4 2.3 8.8 2.3 11.2 0v-4.6"],
    github: ["GitHub", "M8.4 7.2 3.6 12l4.8 4.8M15.6 7.2l4.8 4.8-4.8 4.8M13.6 4.8l-3.2 14.4"],
    email: ["Email", "M3.2 6h17.6v12H3.2zM3.6 6.6 12 13.4l8.4-6.8"],
  };
  const courtGrid = $("#court-grid");
  const courtStage = $("#court-stage");
  if (courtGrid && courtStage && N) {
    const stageCard = $(".tcard", courtStage);
    const plate = $(".court__plate", courtStage);
    const says = $(".court__says", courtStage);
    const holder = $(".court__holder", courtStage);

    // members first, in the order of data.js, then the cards nobody holds
    const held = PEOPLE.filter((p) => DECK[p.card]);
    const entries = held.map((p) => ({ card: p.card, p }));
    for (let i = 0; i < N; i++) if (!held.some((p) => p.card === i)) entries.push({ card: i, p: null });

    const OPEN_SHOWN = 5; // open seats shown before "Show all"
    let openSeen = 0;
    courtGrid.innerHTML = entries
      .map(({ card: i, p }) => {
        const c = DECK[i];
        const arcana = `<p class="seat__arcana"><b>${esc(c.n)}</b>${esc(c.en)}</p>`;
        let front;
        if (p) {
          const tags = (p.fields || []).slice(0, 2).map((id) => `<span>${esc(fieldOf(id).short)}</span>`).join("");
          const links = Object.keys(ICONS)
            .filter((k) => p.links && p.links[k])
            .map((k) => {
              const href = k === "email" && !/^mailto:/.test(p.links[k]) ? `mailto:${p.links[k]}` : p.links[k];
              return (
                `<a href="${esc(href)}" rel="noopener" aria-label="${ICONS[k][0]} of ${esc(p.name)}" title="${ICONS[k][0]}">` +
                `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k][1]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`
              );
            })
            .join("");
          front =
            arcana +
            `<h3 class="seat__name">${esc(p.name)}</h3>` +
            `<p class="seat__school">${esc(p.school || "")}</p>` +
            `<p class="seat__tags">${tags}</p>` +
            (p.focus ? `<p class="seat__focus">${esc(p.focus)}</p>` : "") +
            `<p class="seat__links">${links}</p>`;
        } else {
          front =
            arcana +
            `<p class="seat__open">Open seat</p>` +
            `<p class="seat__says">${esc(c.says)}</p>` +
            `<a class="seat__claim" href="${esc(joinHref)}" rel="noopener">Claim this card</a>`;
        }
        const tone = p ? fieldOf((p.fields || [])[0]).tone : "paper";
        const label = p ? esc(p.name) : "Open seat";
        if (!p) openSeen++;
        return (
          `<div class="seat${p ? "" : " seat--open"}${!p && openSeen > OPEN_SHOWN ? " seat--extra" : ""}" role="button" tabindex="0" data-n="${i}" data-tone="${esc(tone)}" ` +
          `aria-label="${p ? esc(p.name) + ", turn the card over" : "Open seat, turn the card over"}">` +
          `<div class="seat__tilt"><i class="seat__slab"></i><div class="seat__flip">` +
          `<div class="seat__face seat__back"><img src="${BACK}" alt="" draggable="false"><span class="seat__label">${label}</span></div>` +
          `<div class="seat__face seat__front" inert>${front}</div>` +
          `</div></div></div>`
        );
      })
      .join("");

    const seats = $$(".seat", courtGrid);
    const more = $("#court-more");
    const extra = seats.filter((s) => s.classList.contains("seat--extra")).length;
    const showAll = (on) => {
      courtGrid.classList.toggle("is-all", on);
      if (more) {
        more.setAttribute("aria-expanded", String(on));
        $("span", more).textContent = on ? "Show fewer" : `Show all ${N - held.length} open seats`;
      }
    };
    if (more && extra) {
      more.parentElement.hidden = false;
      showAll(false);
      more.addEventListener("click", () => showAll(!courtGrid.classList.contains("is-all")));
    }
    const count = $("#held-count");
    if (count) count.textContent = `${held.length} of ${N} are held.`;

    selectSeat = (i, scroll, from) => {
      const seat = from || seats.find((s) => Number(s.dataset.n) === i);
      if (!seat) return;
      if (seat.classList.contains("seat--extra")) showAll(true);
      const c = DECK[i];
      const p = entries[seats.indexOf(seat)].p;
      seats.forEach((s) => s.classList.toggle("is-sel", s === seat));
      seat.classList.add("is-up");
      seat.style.setProperty("--rx", "0deg");
      seat.style.setProperty("--ry", "0deg");
      $(".seat__front", seat).inert = false;
      seat.setAttribute("aria-label", `${p ? p.name : "Open seat"}, ${c.en}`);

      if (Number(stageCard.dataset.n) !== i || !stageCard.classList.contains("is-up")) turnTo(stageCard, i);
      plate.innerHTML = `<b>${esc(c.n)}</b>${esc(c.en)}<i lang="zh">${esc(c.zh)}</i>`;
      says.textContent = c.says;
      holder.innerHTML = p
        ? `Held by ${esc(p.name)}${p.focus ? " / " + esc(p.focus) : ""}`
        : `Nobody holds this card yet. <a href="${esc(joinHref)}" rel="noopener">Claim it</a>`;

      if (scroll) {
        const wide = window.matchMedia("(min-width: 961px)").matches;
        (wide ? seat : courtStage).scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        if (!wide) seat.scrollIntoView({ behavior: "auto", block: "nearest", inline: "center" });
      }
    };

    seats.forEach((seat) => {
      const pick = (e) => {
        if (e.target.closest("a")) return; // links on the card work as links
        selectSeat(Number(seat.dataset.n), false, seat);
      };
      seat.addEventListener("click", pick);
      seat.addEventListener("keydown", (e) => {
        if (e.target !== seat || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        selectSeat(Number(seat.dataset.n), false, seat);
      });
      tilt(seat, 8, () => !seat.classList.contains("is-up"));
    });

    drift(courtStage);
  }
  drift($(".join"));

  /* ------------------------------------------------------------------------
     Things that happen once, when they scroll into view
     ------------------------------------------------------------------------ */
  $$("main .plate, main .title, main .shout span, main .lede").forEach((el) => el.setAttribute("data-rise", ""));
  $$("main .title, main .shout span:first-child").forEach((el) => el.style.setProperty("--d", 1));
  $$("main .lede, main .shout span + span").forEach((el) => el.style.setProperty("--d", 2));
  const once = $$("[data-rise], .lights__row");
  const seen = (el) => {
    el.classList.add("is-in");
    if (el.classList.contains("lights__row")) {
      // the three principle cards turn up one after another
      $$(".tcard", el).forEach((c, k) => setTimeout(() => c.classList.add("is-up"), reduced ? 0 : 250 + k * 220));
    }
  };
  if (reduced || !("IntersectionObserver" in window)) {
    once.forEach(seen);
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          seen(entry.target);
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -6% 0px" }
    );
    once.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     Scroll: sticky bar, section spy, moon phase, the manifesto card
     ------------------------------------------------------------------------ */
  const bar = $("#bar");
  const moonLit = $("#moon-lit");
  const moonName = $("#moon-name");
  const spyLinks = $$("[data-spy]");
  const spied = spyLinks.map((a) => document.getElementById(a.dataset.spy)).filter(Boolean);
  const scrollFlips = $$("[data-scrollflip]");

  const PHASES = [
    [0.04, "New moon"],
    [0.4, "Waxing crescent"],
    [0.6, "First quarter"],
    [0.96, "Waxing gibbous"],
    [Infinity, "Full moon"],
  ];
  // Lit part of a disc of radius 10: p = 0 is new, p = 1 is full.
  const moonPath = (p) => {
    const Rm = 10;
    if (p <= 0.001) return "";
    const rx = (Rm * Math.abs(1 - 2 * p)).toFixed(2);
    return `M0 ${-Rm}A${Rm} ${Rm} 0 0 1 0 ${Rm}A${rx} ${Rm} 0 0 ${p < 0.5 ? 0 : 1} 0 ${-Rm}Z`;
  };

  let lastY = window.scrollY;
  let lastPhase = "";
  const onScroll = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    heroPush(y - lastY);
    lastY = y;

    if (bar && hero) {
      const on = y > hero.offsetHeight - 90;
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
      if (sec.getBoundingClientRect().top <= vh * 0.42) active = sec.id;
    }
    for (const a of spyLinks) a.classList.toggle("is-on", a.dataset.spy === active);

    // The manifesto card turns over as it crosses the screen.
    for (const c of scrollFlips) {
      const r = c.getBoundingClientRect();
      const q = reduced ? 1 : clamp((vh * 0.86 - r.top - r.height * 0.25) / (vh * 0.46), 0, 1);
      const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      c.style.setProperty("--flip", (180 - 180 * e).toFixed(2) + "deg");
      c.style.setProperty("--fc", Math.abs(Math.cos(Math.PI * e)).toFixed(3));
    }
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
})();
