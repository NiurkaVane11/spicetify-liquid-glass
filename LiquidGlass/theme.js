// LiquidGlass - Spicetify theme by NiurkaVane11
// Fondo animado + Cover Flow + ecualizador. Solo ASCII a proposito.
(function liquidGlass() {
  const S = window.Spicetify;
  if (!S || !S.Player || !S.Player.addEventListener || !document.querySelector(".Root__top-container")) {
    setTimeout(liquidGlass, 400);
    return;
  }

  const ICON = {
    prev: '<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor"><path d="M3 2h2v12H3zM14 2v12L6 8z"/></svg>',
    play: '<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor"><path d="M4 2l10 6-10 6z"/></svg>',
    pause: '<svg viewBox="0 0 16 16" width="20" height="20" fill="currentColor"><path d="M3 2h3.5v12H3zM9.5 2H13v12H9.5z"/></svg>',
    next: '<svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor"><path d="M11 2h2v12h-2zM2 2v12l8-6z"/></svg>',
    close: '<svg viewBox="0 0 16 16" width="14" height="14" stroke="currentColor" stroke-width="2"><path d="M3 3l10 10M13 3L3 13"/></svg>',
    flow: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><rect x="5" y="3" width="6" height="10" rx="1.2"/><path d="M1 4.5l3 1v5l-3 1zM15 4.5l-3 1v5l3 1z"/></svg>'
  };

  // ---------- Utilidades ----------
  const img = (u) => {
    if (!u) return "";
    if (u.startsWith("spotify:image:")) return "https://i.scdn.co/image/" + u.split(":")[2];
    return u;
  };
  const esc = (t) => String(t || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const pickImage = (images) => {
    if (!images || !images.length) return "";
    const big = images.find((i) => (i.width || 0) >= 300) || images[0];
    return img(big.url || big.uri || "");
  };
  const meta = (t) => {
    if (!t) return {};
    const ct = t.contextTrack || t;
    const m = ct.metadata || t.metadata || {};
    const album = ct.album || t.album || {};
    const artists = ct.artists || t.artists || [];
    let image = m.image_xlarge_url || m.image_large_url || m.image_url;
    return {
      title: m.title || ct.name || t.name || "",
      artist: m.artist_name || (artists[0] && artists[0].name) || "",
      cover: image ? img(image) : pickImage(album.images),
      uri: ct.uri || t.uri || ""
    };
  };
  const currentItem = () => { try {
    const d = S.Player.data || {};
    return d.item || d.track || (S.Queue && S.Queue.track) || null;
  } catch (e) { return null; } };
  const isPlaying = () => { try { return !!(S.Player.isPlaying && S.Player.isPlaying()); } catch (e) { return false; } };

  // ---------- Fondo animado + color de portada ----------
  const grad = document.createElement("div");
  grad.id = "lg-grad";
  const bg = document.createElement("div");
  bg.id = "lg-bg";
  document.body.prepend(bg);
  document.body.prepend(grad);

  const pastel = (hex) => {
    // mezcla el color con blanco para dejarlo pastel
    const h = (hex || "#ffc2df").replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    const mix = (v) => Math.round(v + (255 - v) * 0.55);
    const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
    return "rgb(" + r + ", " + g + ", " + b + ")";
  };
  async function updateBg() {
    const m = meta(currentItem());
    if (m.cover) bg.style.backgroundImage = 'url("' + m.cover + '")';
    if (m.uri && S.colorExtractor) {
      try {
        const c = await S.colorExtractor(m.uri);
        const base = c.LIGHT_VIBRANT || c.VIBRANT || c.PROMINENT;
        if (base) document.documentElement.style.setProperty("--lg-tint", pastel(base));
      } catch (e) {}
    }
  }
  updateBg();

  // ---------- Ecualizador ----------
  const eq = document.createElement("div");
  eq.id = "lg-eq";
  eq.innerHTML = "<i></i><i></i><i></i><i></i><i></i>";
  const placeEq = () => {
    if (document.body.contains(eq)) return;
    const host = document.querySelector('[data-testid="now-playing-widget"]') ||
      document.querySelector('[data-testid="now-playing-bar"] > div > div');
    if (host) host.appendChild(eq);
  };
  const syncPlaying = () => document.body.classList.toggle("lg-playing", isPlaying());
  setInterval(placeEq, 1500);
  placeEq();
  syncPlaying();

  // ---------- Cover Flow ----------
  const cf = document.createElement("div");
  cf.id = "lg-coverflow";
  cf.innerHTML =
    '<button id="lg-cf-close" title="Cerrar">' + ICON.close + '</button>' +
    '<div id="lg-cf-tabs">' +
      '<button data-mode="queue" class="active">Cola</button>' +
      '<button data-mode="playlists">Playlists</button>' +
      '<button data-mode="albums">&Aacute;lbumes</button>' +
    '</div>' +
    '<div id="lg-cf-stage"></div>' +
    '<div id="lg-cf-empty"></div>' +
    '<div id="lg-cf-player">' +
      '<button id="lg-cf-prev" title="Anterior">' + ICON.prev + '</button>' +
      '<button id="lg-cf-play" title="Play/Pausa">' + ICON.play + '</button>' +
      '<button id="lg-cf-next" title="Siguiente">' + ICON.next + '</button>' +
      '<div id="lg-cf-now"><img alt=""><div><b></b><span></span></div></div>' +
    '</div>';
  document.body.appendChild(cf);
  const stage = cf.querySelector("#lg-cf-stage");
  const empty = cf.querySelector("#lg-cf-empty");
  const playBtn = cf.querySelector("#lg-cf-play");

  const state = { mode: "queue", items: [], index: 0, curIndex: 0, cache: {} };

  const validTrack = (t) => {
    const m = meta(t);
    return m.uri && !m.uri.includes("delimiter") && m.cover;
  };

  function loadQueue() {
    const q = S.Queue || {};
    const cur = currentItem();
    if (!meta(cur).cover) return { items: [], index: 0 };
    const prev = (q.prevTracks || []).filter(validTrack).slice(-6);
    const next = (q.nextTracks || []).filter(validTrack).slice(0, 12);
    const all = prev.concat([cur], next).map((t) => {
      const m = meta(t);
      return { title: m.title, sub: m.artist, cover: m.cover, uri: m.uri };
    });
    state.curIndex = prev.length;
    return { items: all, index: prev.length };
  }

  async function api(url) {
    try { return await S.CosmosAsync.get(url); } catch (e) { return null; }
  }

  async function loadPlaylists() {
    if (state.cache.playlists) return state.cache.playlists;
    let items = [];
    const r = await api("https://api.spotify.com/v1/me/playlists?limit=50");
    if (r && r.items) {
      items = r.items.filter(Boolean).map((p) => ({
        title: p.name, sub: (p.owner && p.owner.display_name) || "Playlist",
        cover: pickImage(p.images), uri: p.uri
      }));
    } else if (S.Platform && S.Platform.RootlistAPI) {
      try {
        const res = await S.Platform.RootlistAPI.getContents({ flatten: true });
        items = (res.items || []).filter((p) => p.type === "playlist").map((p) => ({
          title: p.name, sub: (p.owner && p.owner.name) || "Playlist",
          cover: pickImage(p.images), uri: p.uri
        }));
      } catch (e) {}
    }
    items = items.filter((i) => i.cover);
    state.cache.playlists = items;
    return items;
  }

  async function loadAlbums() {
    if (state.cache.albums) return state.cache.albums;
    let items = [];
    const r = await api("https://api.spotify.com/v1/me/albums?limit=50");
    if (r && r.items) {
      items = r.items.map((x) => x.album).filter(Boolean).map((a) => ({
        title: a.name, sub: (a.artists && a.artists[0] && a.artists[0].name) || "",
        cover: pickImage(a.images), uri: a.uri
      }));
    } else if (S.Platform && S.Platform.LibraryAPI) {
      try {
        const res = await S.Platform.LibraryAPI.getContents({ filters: ["0"], limit: 50 });
        items = (res.items || []).filter((a) => a.type === "album").map((a) => ({
          title: a.name, sub: (a.artists && a.artists[0] && a.artists[0].name) || "",
          cover: pickImage(a.images), uri: a.uri
        }));
      } catch (e) {}
    }
    items = items.filter((i) => i.cover);
    state.cache.albums = items;
    return items;
  }

  async function load(mode) {
    state.mode = mode;
    cf.querySelectorAll("#lg-cf-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    if (mode === "queue") {
      const r = loadQueue();
      state.items = r.items; state.index = r.index;
    } else {
      empty.textContent = "Cargando...";
      empty.style.display = "block";
      stage.innerHTML = "";
      state.items = mode === "playlists" ? await loadPlaylists() : await loadAlbums();
      state.index = Math.min(3, Math.max(0, state.items.length - 1));
    }
    render();
  }

  function playCenter() {
    const it = state.items[state.index];
    if (!it) return;
    if (state.mode === "queue") return jump(state.index - state.curIndex);
    if (S.Player.playUri) S.Player.playUri(it.uri);
  }
  async function jump(d) {
    if (d === 0) return S.Player.togglePlay();
    if (d > 0) for (let i = 0; i < d; i++) { S.Player.next(); await wait(300); }
    if (d < 0) { S.Player.seek(0); for (let i = 0; i < -d; i++) { S.Player.back(); await wait(300); } }
  }

  function setIndex(i) {
    const n = Math.max(0, Math.min(state.items.length - 1, i));
    if (n !== state.index) { state.index = n; render(); }
  }

  function render() {
    stage.innerHTML = "";
    if (!state.items.length) {
      empty.innerHTML = state.mode === "queue" ? "Pon una canci&oacute;n para ver el Cover Flow" : "No encontr&eacute; nada aqu&iacute; todav&iacute;a";
      empty.style.display = "block";
    } else {
      empty.style.display = "none";
    }
    state.items.forEach((it, i) => {
      const d = i - state.index;
      const a = Math.abs(d);
      if (a > 5) return;
      const card = document.createElement("div");
      card.className = "lg-cf-card" + (d === 0 ? " center" : "");
      card.style.backgroundImage = 'url("' + it.cover + '")';
      const x = d === 0 ? 0 : Math.sign(d) * (210 + (a - 1) * 110);
      card.style.transform = "translateX(" + x + "px) translateZ(" + (-a * 140) + "px) rotateY(" + (d === 0 ? 0 : -Math.sign(d) * 40) + "deg)";
      card.style.zIndex = String(20 - a);
      card.style.opacity = a > 3 ? "0.35" : a > 2 ? "0.6" : "1";
      card.innerHTML = '<div class="lg-cf-info"><div class="lg-cf-title">' + esc(it.title) + '</div><div class="lg-cf-artist">' + esc(it.sub) + '</div></div>' +
        (d === 0 && state.mode !== "queue" ? '<div class="lg-cf-hint">Clic para reproducir</div>' : "");
      card.onclick = (e) => {
        if (dragMoved) return;
        if (d === 0) playCenter(); else setIndex(i);
      };
      stage.appendChild(card);
    });
    const cm = meta(currentItem());
    const nowImg = cf.querySelector("#lg-cf-now img");
    if (cm.cover) nowImg.src = cm.cover;
    cf.querySelector("#lg-cf-now b").textContent = cm.title || "";
    cf.querySelector("#lg-cf-now span").textContent = cm.artist || "";
    playBtn.innerHTML = isPlaying() ? ICON.pause : ICON.play;
  }

  // Rueda del mouse
  let wheelLock = false;
  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    if (wheelLock) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 4) return;
    setIndex(state.index + (delta > 0 ? 1 : -1));
    wheelLock = true;
    setTimeout(() => (wheelLock = false), 140);
  }, { passive: false });

  // Arrastrar
  let dragX = null, dragMoved = false;
  stage.addEventListener("pointerdown", (e) => { dragX = e.clientX; dragMoved = false; });
  window.addEventListener("pointermove", (e) => {
    if (dragX === null) return;
    const dx = e.clientX - dragX;
    if (Math.abs(dx) > 70) {
      setIndex(state.index + (dx < 0 ? 1 : -1));
      dragX = e.clientX;
      dragMoved = true;
    }
  });
  window.addEventListener("pointerup", () => {
    dragX = null;
    setTimeout(() => (dragMoved = false), 50);
  });

  const isOpen = () => cf.classList.contains("open");
  const open = () => { cf.classList.add("open"); load(state.mode); };
  const close = () => cf.classList.remove("open");
  const toggle = () => (isOpen() ? close() : open());

  cf.querySelectorAll("#lg-cf-tabs button").forEach((b) => (b.onclick = () => load(b.dataset.mode)));
  cf.querySelector("#lg-cf-close").onclick = close;
  cf.querySelector("#lg-cf-prev").onclick = () => S.Player.back();
  playBtn.onclick = () => S.Player.togglePlay();
  cf.querySelector("#lg-cf-next").onclick = () => S.Player.next();
  cf.addEventListener("click", (e) => { if (e.target === cf) close(); });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "f") { e.preventDefault(); toggle(); return; }
    if (!isOpen()) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") { e.preventDefault(); setIndex(state.index + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setIndex(state.index - 1); }
    else if (e.key === "Enter") { e.preventDefault(); playCenter(); }
  });

  // ---------- Eventos del reproductor ----------
  S.Player.addEventListener("songchange", () => {
    updateBg();
    setTimeout(() => {
      updateBg();
      placeEq();
      if (isOpen() && state.mode === "queue") load("queue");
      else if (isOpen()) render();
    }, 400);
  });
  S.Player.addEventListener("onplaypause", () => {
    syncPlaying();
    setTimeout(syncPlaying, 150);
    if (isOpen()) playBtn.innerHTML = isPlaying() ? ICON.pause : ICON.play;
  });

  // ---------- Boton para abrirlo: flotante, fuera de React ----------
  const btn = document.createElement("button");
  btn.id = "lg-cf-btn"; btn.title = "Cover Flow (Ctrl+Shift+F)"; btn.innerHTML = ICON.flow; btn.onclick = toggle;
  document.body.appendChild(btn);
  const placeBtn = () => {
    if (!document.body.contains(btn)) document.body.appendChild(btn);
    const home = document.querySelector('button[aria-label="Home"], button[aria-label="Inicio"], [data-testid="home-button"]');
    if (home) {
      const r = home.getBoundingClientRect();
      if (r.width) {
        btn.style.left = (r.left - r.width - 10) + "px";
        btn.style.top = r.top + "px";
        btn.style.width = r.width + "px";
        btn.style.height = r.height + "px";
        return;
      }
    }
    btn.style.left = "16px"; btn.style.top = "auto"; btn.style.bottom = "130px";
  };
  placeBtn();
  setInterval(placeBtn, 1000);
  window.addEventListener("resize", placeBtn);
})();