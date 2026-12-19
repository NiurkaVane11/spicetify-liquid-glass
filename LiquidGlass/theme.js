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
  const PAPI = () => (S.Platform && S.Platform.PlayerAPI) || null;
  const pState = () => { try { return PAPI() ? PAPI().getState() : null; } catch (e) { return null; } };
  const currentItem = () => { try {
    if (!(S.Player.data && (S.Player.data.item || S.Player.data.track))) { const st = pState(); if (st && st.item) return st.item; }
    const d = S.Player.data || {};
    return d.item || d.track || (S.Queue && S.Queue.track) || null;
  } catch (e) { return null; } };
  const isPlaying = () => {
    try { return !!(S.Player.isPlaying && S.Player.isPlaying()); }
    catch (e) { const st = pState(); return !!(st && st.item && !st.isPaused); }
  };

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
      '<button data-mode="similar">Similares</button>' +
    '</div>' +
    '<div id="lg-cf-filters">' +
      '<button data-f="mix" class="active">Mix</button>' +
      '<button data-f="familiar">Familiar</button>' +
      '<button data-f="discover">Discover</button>' +
      '<button data-f="popular">Popular</button>' +
      '<button data-f="deep">Deep cuts</button>' +
    '</div>' +
    '<div id="lg-cf-key">' +
      '<p>Para ver canciones similares pega tu API key de Last.fm.<br>Se guarda solo en esta PC.</p>' +
      '<a href="https://www.last.fm/api/account/create" target="_blank">Crear API key gratis</a>' +
      '<div><input id="lg-cf-key-input" type="password" placeholder="API key de Last.fm" spellcheck="false"><button id="lg-cf-key-save">Guardar</button></div>' +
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
    let q = S.Queue;
    if (!q || !(q.nextTracks || q.prevTracks)) {
      const st = pState() || {};
      q = { prevTracks: st.previousItems || [], nextTracks: st.nextItems || [] };
    }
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

  // ---------- Similares (Last.fm + Spotify) ----------
  const KEY_STORE = "lg:lastfm-key";
  const getKey = () => { try { return localStorage.getItem(KEY_STORE) || ""; } catch (e) { return ""; } };
  const keyBox = cf.querySelector("#lg-cf-key");
  const filtersBox = cf.querySelector("#lg-cf-filters");
  state.filter = "mix";
  state.similarRaw = { uri: "", list: [] };
  let knownArtists = null;

  async function lastfm(params) {
    const qs = new URLSearchParams(Object.assign({ api_key: getKey(), format: "json", autocorrect: "1" }, params));
    const r = await fetch("https://ws.audioscrobbler.com/2.0/?" + qs.toString());
    const j = await r.json();
    if (j.error) throw new Error(j.message || "Last.fm error " + j.error);
    return j;
  }

  async function getKnownArtists() {
    if (knownArtists) return knownArtists;
    const set = new Set();
    const add = (n) => n && set.add(String(n).toLowerCase());
    // Artistas que ya escuchas: los de tus playlists y tu cola
    try {
      const P = S.Platform;
      const res = await P.RootlistAPI.getContents({ flatten: true });
      const pls = (res.items || []).filter((p) => p.type === "playlist").slice(0, 20);
      await mapLimit(pls, 3, async (p) => {
        const c = await P.PlaylistAPI.getContents(p.uri, { limit: 300 });
        (c.items || []).forEach((t) => (t.artists || []).forEach((a) => add(a.name)));
      });
    } catch (e) {}
    const st = pState() || {};
    (st.previousItems || []).concat(st.nextItems || []).forEach((t) => add(meta(t).artist));
    knownArtists = set;
    return set;
  }

  // Busca la cancion en Spotify con el buscador interno (no tiene el limite de la Web API)
  async function spotifyFind(title, artist) {
    const L = S.Platform && S.Platform.GraphQLLoader;
    const def = S.GraphQL && S.GraphQL.Definitions && S.GraphQL.Definitions.searchModalResults;
    if (!L || !def) return null;
    const r = await L(def, {
      searchTerm: title + " " + artist, offset: 0, limit: 5, numberOfTopResults: 5,
      includeAudiobooks: false, includePreReleases: false, includeLocalConcertsField: false,
      includeArtistHasConcertsField: false, includeAuthors: false
    });
    const s = r && r.data && r.data.searchV2;
    const pool = []
      .concat((s && s.topResultsV2 && s.topResultsV2.itemsV2) || [])
      .concat((s && s.tracksV2 && s.tracksV2.items) || [])
      .map((x) => x && x.item && x.item.data)
      .filter((d) => d && d.__typename === "Track" && d.uri);
    if (!pool.length) return null;
    const norm = (v) => String(v || "").toLowerCase();
    const best = pool.find((d) => ((d.artists && d.artists.items) || []).some((a) => norm(a.profile && a.profile.name) === norm(artist))) || pool[0];
    const srcs = (best.albumOfTrack && best.albumOfTrack.coverArt && best.albumOfTrack.coverArt.sources) || [];
    const cover = (srcs.find((x) => x.width >= 300 && x.width <= 640) || srcs[0] || {}).url || "";
    const a0 = best.artists && best.artists.items && best.artists.items[0];
    return { title: best.name, sub: (a0 && a0.profile && a0.profile.name) || artist, cover, uri: best.uri };
  }

  async function mapLimit(list, n, fn) {
    const out = new Array(list.length);
    let i = 0;
    const worker = async () => { while (i < list.length) { const k = i++; try { out[k] = await fn(list[k]); } catch (e) { out[k] = null; } } };
    await Promise.all(Array.from({ length: n }, worker));
    return out;
  }

  async function loadSimilarRaw() {
    const cm = meta(currentItem());
    if (!cm.uri || !cm.title) return [];
    if (state.similarRaw.uri === cm.uri && state.similarRaw.list.length) return state.similarRaw.list;
    let cands = [];
    try {
      const j = await lastfm({ method: "track.getsimilar", track: cm.title, artist: cm.artist, limit: "40" });
      cands = ((j.similartracks && j.similartracks.track) || []).map((t) => ({
        name: t.name, artist: t.artist && t.artist.name, playcount: +t.playcount || 0, match: +t.match || 0
      }));
    } catch (e) { if (/api key/i.test(e.message)) throw e; }
    if (cands.length < 8) {
      // Plan B: artistas parecidos y sus canciones top
      const j = await lastfm({ method: "artist.getsimilar", artist: cm.artist, limit: "12" });
      const arts = ((j.similarartists && j.similarartists.artist) || []).map((a) => ({ name: a.name, match: +a.match || 0 }));
      const tops = await mapLimit(arts, 4, async (a) => {
        const t = await lastfm({ method: "artist.gettoptracks", artist: a.name, limit: "3" });
        return ((t.toptracks && t.toptracks.track) || []).map((x) => ({ name: x.name, artist: a.name, playcount: +x.playcount || 0, match: a.match }));
      });
      cands = cands.concat(...tops.filter(Boolean));
    }
    const seen = new Set();
    cands = cands.filter((c) => {
      const k = (c.name + "|" + c.artist).toLowerCase();
      if (!c.name || !c.artist || seen.has(k)) return false;
      seen.add(k); return true;
    }).slice(0, 36);
    const found = await mapLimit(cands, 4, async (c) => {
      const s = await spotifyFind(c.name, c.artist);
      return s && Object.assign(s, { playcount: c.playcount, match: c.match, lfArtist: c.artist });
    });
    const list = found.filter((x) => x && x.uri && x.uri !== cm.uri);
    state.similarRaw = { uri: cm.uri, list, artist: cm.artist };
    return list;
  }

  async function applyFilter(list) {
    const f = state.filter;
    if (f === "mix") return list;
    if (f === "popular") return list.slice().sort((a, b) => b.playcount - a.playcount).slice(0, Math.max(6, Math.ceil(list.length / 2)));
    if (f === "deep") return list.slice().sort((a, b) => a.playcount - b.playcount).slice(0, Math.max(6, Math.ceil(list.length / 2)));
    const known = await getKnownArtists();
    const cur = (state.similarRaw.artist || "").toLowerCase();
    const isKnown = (x) => known.has((x.sub || "").toLowerCase()) || known.has((x.lfArtist || "").toLowerCase()) || (x.sub || "").toLowerCase() === cur;
    return f === "familiar" ? list.filter(isKnown) : list.filter((x) => !isKnown(x));
  }

  async function loadSimilar() {
    if (!getKey()) { keyBox.style.display = "flex"; return []; }
    keyBox.style.display = "none";
    try {
      return await applyFilter(await loadSimilarRaw());
    } catch (e) {
      if (/api key/i.test(e.message)) { try { localStorage.removeItem(KEY_STORE); } catch (x) {} keyBox.style.display = "flex"; state.simMsg = "Esa API key no funcion\u00f3, revisa que est\u00e9 bien copiada"; }
      else state.simMsg = "No pude conectar con Last.fm, intenta de nuevo";
      return [];
    }
  }

  cf.querySelector("#lg-cf-key-save").onclick = () => {
    const v = cf.querySelector("#lg-cf-key-input").value.trim();
    if (!v) return;
    try { localStorage.setItem(KEY_STORE, v); } catch (e) {}
    cf.querySelector("#lg-cf-key-input").value = "";
    load("similar");
  };
  filtersBox.querySelectorAll("button").forEach((b) => (b.onclick = () => {
    state.filter = b.dataset.f;
    filtersBox.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    load("similar");
  }));

  async function load(mode) {
    state.mode = mode;
    cf.querySelectorAll("#lg-cf-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    filtersBox.style.display = mode === "similar" ? "flex" : "none";
    if (mode !== "similar") keyBox.style.display = "none";
    if (mode === "similar") {
      empty.textContent = "Buscando canciones parecidas...";
      empty.style.display = "block";
      stage.innerHTML = "";
      state.simMsg = "";
      const items = await loadSimilar();
      if (state.mode !== "similar") return;
      state.items = items;
      state.index = Math.min(3, Math.max(0, items.length - 1));
      render();
      if (!items.length) {
        empty.textContent = state.simMsg || "No encontr\u00e9 canciones para este filtro, prueba otro";
        empty.style.display = keyBox.style.display === "flex" && !state.simMsg ? "none" : "block";
      }
      return;
    }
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
        (d === 0 && state.mode !== "queue" ? '<div class="lg-cf-hint">Clic para reproducir</div>' : "") +
        (d === 0 && state.mode === "similar" ? '<button class="lg-cf-addq" title="Agregar a la cola">+ Cola</button>' : "");
      card.onclick = async (e) => {
        if (dragMoved) return;
        const addq = e.target.closest && e.target.closest(".lg-cf-addq");
        if (addq) {
          e.stopPropagation();
          try {
            if (S.addToQueue) await S.addToQueue([{ uri: it.uri }]);
            else await PAPI().addToQueue([{ uri: it.uri }]);
            addq.textContent = "Agregada \u2665";
          }
          catch (x) { addq.textContent = "No se pudo"; }
          return;
        }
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
    if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) {
      if (e.key === "Enter" && e.target.id === "lg-cf-key-input") cf.querySelector("#lg-cf-key-save").click();
      return;
    }
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") { e.preventDefault(); setIndex(state.index + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setIndex(state.index - 1); }
    else if (e.key === "Enter") { e.preventDefault(); playCenter(); }
  });

  // ---------- Eventos del reproductor ----------
  // Respaldo: si el evento de cambio de cancion no llega, lo detectamos solos
  let lastUri = meta(currentItem()).uri;
  let lastPlaying = isPlaying();
  setInterval(() => {
    const u = meta(currentItem()).uri;
    if (u && u !== lastUri) { lastUri = u; onSong(); }
    const p = isPlaying();
    if (p !== lastPlaying) { lastPlaying = p; syncPlaying(); if (isOpen()) playBtn.innerHTML = p ? ICON.pause : ICON.play; }
  }, 1500);
  S.Player.addEventListener("songchange", () => { lastUri = meta(currentItem()).uri; onSong(); });
  function onSong() {
    updateBg();
    setTimeout(() => {
      updateBg();
      placeEq();
      if (isOpen() && (state.mode === "queue" || state.mode === "similar")) load(state.mode);
      else if (isOpen()) render();
    }, 400);
  }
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