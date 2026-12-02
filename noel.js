// ============================================================
// HiSam — le theme de Noel
// ============================================================
// Interrupteur a la main : NOEL ci-dessous (true / false), pas de date.
// Tout ce qui est decor vit ici : ciel, village, neige qui tombe et s'accumule
// sur les salons, guirlande, costumes, atelier du Pere Noel dans chaque salon,
// garde-robe, calendrier de l'Avent, traineau, sons de clochettes, et quelques
// surprises. app.js ne fait qu'appeler Noel.* aux bons endroits ; sans le
// theme, rien de ce fichier ne s'execute.
//
// Easter eggs : taper "hohoho" ou "joyeuxnoel" (hors d'un champ), le code
// Konami, cliquer sur le traineau quand il passe, se retrouver a deux sous le
// gui, mettre le costume de renne et parler...

(function (global) {
  const NOEL = true;                   // <- le theme de Noel, a changer a la main
  const COSTUME_KEY = "hisam-costume"; // costume choisi
  const ADVENT_KEY = "hisam-avent";    // portes deja ouvertes
  const HINT_KEY = "hisam-noel-hint";  // l'astuce de la garde-robe a ete vue
  const NONE = "aucun";                // sans costume : le personnage de tous les jours

  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }

  const active = NOEL;
  // Les assets sont a cote de ce script (la page d'aide est dans /readme/)
  const BASE = document.currentScript ? new URL(".", document.currentScript.src).href : "";

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hachage stable (meme que world.js) : tout le monde tire la meme chose
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function el(tag, cls, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function daysToChristmas(now = new Date()) {
    const xmas = new Date(now.getFullYear(), 11, 25);
    if (now.getMonth() === 0) xmas.setFullYear(now.getFullYear() - 1);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((xmas - today) / 86400000);
  }

  function isChristmasEve(now = new Date()) {
    return (now.getMonth() === 11 && now.getDate() === 24 && now.getHours() >= 18) ||
      (now.getMonth() === 11 && now.getDate() === 25);
  }

  // ============================================================
  // Costumes (assets/noel/characters.png, tools/gen_noel.py)
  // ============================================================
  const FALLBACK_META = { frameW: 24, frameH: 28, framesPerDir: 3, walkCycle: [1, 0, 2, 0], fps: 8, variants: [] };
  let sheet = { img: null, meta: null };
  let sheetPromise = null;

  function loadCostumes() {
    if (!sheetPromise) {
      sheetPromise = Promise.all([
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = BASE + "assets/noel/characters.png?v=1";
        }),
        fetch(BASE + "assets/noel/characters.json?v=1").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]).then(([img, meta]) => { sheet = { img, meta }; return sheet; });
    }
    return sheetPromise;
  }

  function meta() {
    return sheet.meta || FALLBACK_META;
  }

  function costumeKeys() {
    return (meta().variants || []).map((v) => v.key);
  }

  // Le costume de quelqu'un : celui qu'il a publie, sinon un tirage stable
  function costumeKeyFor(id, published) {
    if (published === NONE) return NONE;
    const keys = costumeKeys();
    if (published && (!keys.length || keys.includes(published))) return published;
    if (!keys.length) return published || null;
    return keys[hash("noel:" + id) % keys.length];
  }

  function costumeIndex(key) {
    if (key === NONE) return -1;
    return costumeKeys().indexOf(key);
  }

  function myCostume(id) {
    return costumeKeyFor(id, safeGet(COSTUME_KEY));
  }

  function setMyCostume(key) {
    safeSet(COSTUME_KEY, key);
  }

  function drawFrame(ctx, idx, dir, frame, dx, dy) {
    const { img } = sheet;
    const m = meta();
    if (!img || idx < 0) return false;
    const fw = m.frameW, fh = m.frameH;
    ctx.drawImage(img, (dir * m.framesPerDir + frame) * fw, (idx % m.variants.length) * fh, fw, fh, dx, dy, fw, fh);
    return true;
  }

  // Le nez de Rudolph s'allume quand il parle
  function drawGlow(ctx, idx, dx, dy, strength) {
    const v = (meta().variants || [])[idx];
    if (!v || !v.glow) return;
    const x = dx + v.glow[0] + 0.5, y = dy + v.glow[1] + 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 4 + 2 * strength);
    g.addColorStop(0, "rgba(255,90,90,0.95)");
    g.addColorStop(0.35, `rgba(255,40,40,${0.45 + 0.3 * strength})`);
    g.addColorStop(1, "rgba(255,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.fillStyle = "#fff4f4";
    ctx.fillRect(Math.floor(x) - 1, Math.floor(y) - 1, 1, 1);
  }


  // ============================================================
  // Mini police 3x5 (initiales sur les chaussettes)
  // ============================================================
  const FONT = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
    E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
    I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
    M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100",
    Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
    Y: "101101010010010", Z: "111001010100111",
  };

  function initial(name) {
    const c = String(name || "?").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().charAt(0).toUpperCase();
    return FONT[c] ? c : null;
  }

  function drawLetter(ctx, ch, x, y, color) {
    const bits = FONT[ch];
    if (!bits) return;
    ctx.fillStyle = color;
    for (let i = 0; i < 15; i++) if (bits[i] === "1") ctx.fillRect(x + (i % 3), y + Math.floor(i / 3), 1, 1);
  }

  // ============================================================
  // Decor des salons : un atelier, dessine en pixel art (echelle 2)
  // ============================================================
  const SCALE = 2;
  const WALL_PX = 92;          // hauteur du mur du fond, en pixels d'ecran (app.js s'en sert)
  const THEMES = [
    { wall: "#7c2232", wall2: "#6a1c2a", trim: "#f6c945" },   // bordeaux
    { wall: "#1f5b3f", wall2: "#194d35", trim: "#f2e3c0" },   // vert sapin
    { wall: "#24366b", wall2: "#1e2d5b", trim: "#cfe3ff" },   // bleu nuit
  ];
  // Disposition (fraction de la largeur) pour chaque salon, dans l'ordre de la page
  const LAYOUTS = [
    { tree: 0.03, window: [0.27], fireplace: 0.66, wreath: 0.5, mistletoe: 0.44, shelf: 0.88 },
    { fireplace: 0.04, window: [0.38, 0.56], tree: 0.84, wreath: 0.24, mistletoe: 0.3 },
    { window: [0.08], tree: 0.42, fireplace: 0.72, wreath: 0.27, mistletoe: 0.6, shelf: 0.93 },
  ];
  const decors = new Map(); // roomId -> decor

  function decorateScene(scene, roomId, rank, names) {
    let d = decors.get(roomId);
    if (!d || d.el !== scene.el) {
      const canvas = document.createElement("canvas");
      canvas.className = "scene-decor";
      scene.el.insertBefore(canvas, scene.el.firstChild);
      d = { el: scene.el, canvas, roomId, rank: -1, names: "", static: null, w: 0, h: 0, flakes: [] };
      decors.set(roomId, d);
      if ("ResizeObserver" in window) {
        d.ro = new ResizeObserver(() => { d.static = null; });
        d.ro.observe(scene.el);
      }
    }
    const nameKey = names.join("|");
    if (d.rank !== rank || d.names !== nameKey) {
      d.rank = rank;
      d.names = nameKey;
      d.static = null;
    }
    d.memberNames = names;
    scene.el.dataset.decor = String(rank % THEMES.length);
    return d;
  }

  function layoutOf(d) {
    const L = LAYOUTS[d.rank % LAYOUTS.length];
    const W = d.w;
    const items = [];
    const place = (kind, frac, width) => {
      const x = Math.round(frac * W);
      const box = { kind, x: Math.max(1, Math.min(W - width - 1, x)), w: width };
      if (items.some((o) => box.x < o.x + o.w + 2 && o.x < box.x + box.w + 2)) return null; // trop serre
      items.push(box);
      return box;
    };
    // Par ordre d'importance : sur un petit ecran, le reste saute
    if (L.fireplace != null) place("fireplace", L.fireplace, 44);
    if (L.tree != null) place("tree", L.tree, 30);
    (L.window || []).forEach((f) => place("window", f, 26));
    if (L.shelf != null) place("shelf", L.shelf, 20);
    if (L.wreath != null) place("wreath", L.wreath, 14);
    return { items, mistletoe: L.mistletoe != null ? Math.round(L.mistletoe * W) : null };
  }

  function buildStatic(d) {
    const rect = d.el.getBoundingClientRect();
    const W = Math.max(40, Math.ceil(rect.width / SCALE));
    const H = Math.max(30, Math.ceil(rect.height / SCALE));
    d.w = W; d.h = H;
    d.canvas.width = W;
    d.canvas.height = H;
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const ctx = off.getContext("2d");
    const th = THEMES[d.rank % THEMES.length];
    const R = rng(hash("decor:" + d.roomId));
    const px = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const floorY = Math.min(H - 10, Math.round(WALL_PX / SCALE));
    const wainY = floorY - 12;

    // Mur : papier peint a rayures et petits motifs
    px(th.wall, 0, 0, W, floorY);
    for (let x = 0; x < W; x += 8) px(th.wall2, x, 0, 3, wainY);
    for (let y = 6; y < wainY - 2; y += 10) {
      for (let x = (y / 10) % 2 ? 5 : 1; x < W; x += 8) {
        px(th.trim, x + 1, y, 1, 1);
        px(th.trim + "88", x, y + 1, 3, 1);
        px(th.trim, x + 1, y + 2, 1, 1);
      }
    }
    // Lambris
    px("#5a3a22", 0, wainY, W, 12);
    px("#7a5232", 0, wainY, W, 2);
    px("#3f2716", 0, wainY + 11, W, 1);
    for (let x = 4; x < W; x += 22) {
      px("#4d311c", x, wainY + 4, 16, 6);
      px("#664126", x + 1, wainY + 5, 14, 4);
    }
    // Parquet
    px("#9a6236", 0, floorY, W, H - floorY);
    for (let y = floorY + 3; y < H; y += 4) px("#7d4c28", 0, y, W, 1);
    for (let y = floorY, i = 0; y < H; y += 4, i++) {
      for (let x = (i * 13) % 29; x < W; x += 29) px("#7d4c28", x, y, 1, 3);
    }
    px("#b5774a", 0, floorY, W, 1);
    // Grand tapis rouge au centre de la piece
    const rugW = Math.min(W - 30, 170);
    const rugX = Math.round((W - rugW) / 2);
    const rugY = floorY + 8, rugH = Math.max(8, H - floorY - 16);
    px("#8f1a28", rugX - 1, rugY - 1, rugW + 2, rugH + 2);
    px("#a51f2f", rugX, rugY, rugW, rugH);
    px("#f6c945", rugX + 3, rugY + 2, rugW - 6, 1);
    px("#f6c945", rugX + 3, rugY + rugH - 3, rugW - 6, 1);
    px("#f6c945", rugX + 3, rugY + 2, 1, rugH - 4);
    px("#f6c945", rugX + rugW - 4, rugY + 2, 1, rugH - 4);
    for (let x = rugX + 8; x < rugX + rugW - 8; x += 12) {
      for (let y = rugY + 6; y < rugY + rugH - 5; y += 10) {
        px("#c8384a", x, y, 3, 1); px("#c8384a", x + 1, y - 1, 1, 3); // petits flocons tisses
      }
    }
    // Des confettis et des bouts de papier de soie : on est dans un cadeau
    const conf = ["#f6c945", "#4dd2ff", "#ff8cf0", "#7dff7a", "#fbfbff"];
    for (let i = 0; i < Math.round(W / 6); i++) {
      const x = Math.floor(R() * W), y = floorY + 3 + Math.floor(R() * (H - floorY - 5));
      if (x > rugX - 2 && x < rugX + rugW + 2 && y > rugY - 2 && y < rugY + rugH + 2) continue;
      px(conf[i % conf.length], x, y, 1 + (i % 2), 1);
    }
    // Ombre du mur sur le sol
    px("rgba(0,0,0,0.18)", 0, floorY + 1, W, 2);

    const lay = layoutOf(d);
    d.layout = lay;
    d.lights = [];
    d.windows = [];
    d.fires = [];
    d.stars = [];
    d.candles = [];
    lay.items.forEach((it) => {
      if (it.kind === "window") drawWindow(ctx, px, it, wainY, d);
      if (it.kind === "fireplace") drawFireplace(ctx, px, it, floorY, d);
      if (it.kind === "tree") drawTree(ctx, px, it, floorY, d, R);
      if (it.kind === "wreath") drawWreath(px, it);
      if (it.kind === "shelf") drawShelf(px, it, wainY, R);
    });
    // Guirlande en haut, en festons, avec ses ampoules
    const sag = 5, span = 26;
    for (let x = 0; x < W; x++) {
      const t = (x % span) / span;
      const y = 2 + Math.round(Math.sin(t * Math.PI) * sag);
      px("#1b6c3b", x, y, 1, 2);
      if (x % 3 === 0) px("#2fa25a", x, y - 1, 1, 1);
      if (x % span === Math.round(span / 2) || x % span === Math.round(span / 4) || x % span === Math.round(3 * span / 4)) {
        d.lights.push({ x, y: y + 2, i: d.lights.length });
      }
    }
    // Gui
    if (lay.mistletoe != null) {
      const mx = lay.mistletoe;
      px("#c9b48a", mx, 0, 1, 9);
      px("#4f8a3a", mx - 3, 9, 3, 2); px("#4f8a3a", mx + 1, 9, 3, 2);
      px("#6fb84f", mx - 2, 8, 2, 1); px("#6fb84f", mx + 1, 8, 2, 1);
      px("#fbfbff", mx - 1, 10, 1, 1); px("#fbfbff", mx + 1, 11, 1, 1); px("#fbfbff", mx, 11, 1, 1);
      px("#d9293b", mx, 8, 1, 1);
    }
    // Un peu d'ombre en haut, pour la profondeur
    const g = ctx.createLinearGradient(0, 0, 0, floorY);
    g.addColorStop(0, "rgba(0,0,0,0.25)");
    g.addColorStop(0.4, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, floorY);
    d.static = off;
  }

  function drawWindow(ctx, px, it, wainY, d) {
    const x = it.x, w = it.w, y = 9, h = wainY - 12;
    px("#efe6d2", x - 1, y - 1, w + 2, h + 3);
    px("#c9b996", x - 1, y + h + 1, w + 2, 1);
    px("#0d1b3a", x + 1, y + 1, w - 2, h - 1);
    // Ciel : degrade, lune, etoiles
    px("#132a55", x + 1, y + h - 8, w - 2, 7);
    px("#f4f1d6", x + w - 8, y + 3, 3, 3);
    px("#fffbe6", x + w - 7, y + 3, 1, 1);
    // Collines et sapins sous la neige
    for (let i = 0; i < w - 2; i++) {
      const hh = 3 + Math.round(2 * Math.sin((i + x) / 4));
      px("#dce8f7", x + 1 + i, y + h - hh, 1, hh);
    }
    px("#1d4a37", x + 4, y + h - 8, 1, 3); px("#1d4a37", x + 3, y + h - 6, 3, 2);
    px("#efe6d2", x + Math.floor(w / 2), y, 1, h + 1);          // croisillon
    px("#efe6d2", x, y + Math.floor(h / 2), w, 1);
    // Givre dans les coins
    px("#ffffff", x + 1, y + 1, 2, 1); px("#ffffff", x + 1, y + 2, 1, 1);
    px("#ffffff", x + w - 3, y + h - 1, 2, 1);
    // Rebord avec de la neige dehors... et une bougie dedans
    px("#ffffff", x - 1, y - 2, w + 2, 1);
    d.windows.push({ x: x + 1, y: y + 1, w: w - 2, h: h - 4 });
    d.candles.push({ x: x + 3, y: y + h - 2 });
  }

  function drawFireplace(ctx, px, it, floorY, d) {
    const x = it.x, w = it.w, h = 26, y = floorY - h;
    // Briques
    px("#8e3b2c", x, y, w, h);
    for (let r = 0; r < h; r += 3) {
      px("#6d2a1f", x, y + r, w, 1);
      for (let c = (r / 3) % 2 ? 2 : 5; c < w; c += 7) px("#6d2a1f", x + c, y + r, 1, 3);
    }
    // Ouverture
    const ox = x + 9, ow = w - 18, oy = y + 9, oh = h - 9;
    px("#1a0f0c", ox, oy, ow, oh);
    px("#2a1712", ox + 1, oy + 1, ow - 2, 2);
    // Buches
    px("#5d391f", ox + 3, floorY - 3, ow - 6, 2);
    px("#7a4a24", ox + 5, floorY - 4, ow - 10, 1);
    // Manteau de cheminee
    px("#efe6d2", x - 2, y - 2, w + 4, 4);
    px("#c9b996", x - 2, y + 1, w + 4, 1);
    // Bougies et horloge sur le manteau
    px("#fbfbff", x + 2, y - 6, 2, 4);
    px("#fbfbff", x + w - 4, y - 6, 2, 4);
    d.candles.push({ x: x + 2, y: y - 8 }, { x: x + w - 4, y: y - 8 });
    px("#b07a46", x + Math.floor(w / 2) - 4, y - 9, 8, 7);
    px("#fbf4dc", x + Math.floor(w / 2) - 3, y - 8, 6, 5);
    px("#2b2735", x + Math.floor(w / 2), y - 7, 1, 2);
    px("#2b2735", x + Math.floor(w / 2), y - 5, 2, 1);
    // Une chaussette par personne du salon, avec son initiale
    const names = (d.memberNames || []).slice(0, 5);
    const colors = ["#d9293b", "#2fa25a", "#3c71d6", "#f6c945", "#8b55d6"];
    const step = Math.max(6, Math.floor((w - 2) / Math.max(1, names.length)));
    const sx0 = x + Math.round((w - step * names.length) / 2) + 1;
    names.forEach((n, i) => {
      const sx = sx0 + i * step;
      const col = colors[hash(n) % colors.length];
      px("#fbfbff", sx, y + 2, 5, 2);          // revers
      px(col, sx, y + 4, 5, 6);
      px(col, sx - 2, y + 8, 4, 3);            // le pied
      px("#fbfbff", sx + 4, y + 9, 1, 1);
      const ch = initial(n);
      if (ch) drawLetter(ctx, ch, sx + 1, y + 4, "#fbfbff");
    });
    d.fires.push({ x: ox + 2, y: floorY - 4, w: ow - 4 });
  }

  function drawTree(ctx, px, it, floorY, d, R) {
    const cx = it.x + Math.floor(it.w / 2);
    const top = 8;
    const base = floorY - 4;
    const height = base - top;
    // Etages
    for (let y = 0; y < height; y++) {
      const tier = (y % Math.floor(height / 3)) / Math.floor(height / 3);
      const level = Math.floor(y / Math.floor(height / 3));
      const half = Math.round(2 + tier * (5 + level * 2.5) + level * 2);
      px("#1b6c3b", cx - half, top + y, half * 2 + 1, 1);
      px("#2fa25a", cx - half + 1, top + y, half, 1);
      if (y % 2 === 0) px("#3dbb6c", cx - Math.floor(half / 2), top + y, 1, 1);
    }
    // Tronc et pot
    px("#5d391f", cx - 1, base, 3, 2);
    px("#b5332a", cx - 4, base + 1, 9, 3);
    px("#d9573f", cx - 4, base + 1, 9, 1);
    // Boules
    const balls = ["#d9293b", "#f6c945", "#3c71d6", "#f59ac0", "#fbfbff"];
    for (let i = 0; i < 9; i++) {
      const y = top + 5 + Math.floor(R() * (height - 7));
      const level = Math.floor((y - top) / Math.floor(height / 3));
      const tier = ((y - top) % Math.floor(height / 3)) / Math.floor(height / 3);
      const half = Math.round(2 + tier * (5 + level * 2.5) + level * 2) - 1;
      const x = cx - half + Math.floor(R() * (half * 2));
      px(balls[i % balls.length], x, y, 1, 1);
    }
    // Guirlande lumineuse : des points qui clignotent (couche animee)
    for (let i = 0; i < 14; i++) {
      const y = top + 3 + Math.floor((i / 14) * (height - 4));
      const level = Math.floor((y - top) / Math.floor(height / 3));
      const tier = ((y - top) % Math.floor(height / 3)) / Math.floor(height / 3);
      const half = Math.round(2 + tier * (5 + level * 2.5) + level * 2) - 1;
      d.lights.push({ x: cx - half + ((i * 7) % (half * 2 + 1)), y, i: i + 100 });
    }
    d.stars.push({ x: cx, y: top - 3 });
    // Cadeaux au pied
    const gifts = [["#3c71d6", "#f6c945"], ["#d9293b", "#fbfbff"], ["#2fa25a", "#d9293b"]];
    gifts.forEach(([c, r], i) => {
      const gx = cx - 12 + i * 8 + (i === 1 ? 2 : 0);
      const gh = 4 + (i % 2) * 2;
      px(c, gx, floorY + 3 - gh, 6, gh);
      px(r, gx + 2, floorY + 3 - gh, 1, gh);
      px(r, gx, floorY + 3 - gh + 1, 6, 1);
      px(r, gx + 1, floorY + 2 - gh, 1, 1); px(r, gx + 3, floorY + 2 - gh, 1, 1);
    });
  }

  function drawWreath(px, it) {
    const cx = it.x + 7, cy = 17;
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(t) * 5), y = Math.round(cy + Math.sin(t) * 5);
      px(a % 2 ? "#1b6c3b" : "#2fa25a", x - 1, y - 1, 2, 2);
      if (a % 6 === 0) px("#d9293b", x, y, 1, 1);
    }
    px("#d9293b", cx - 3, cy + 4, 2, 2); px("#d9293b", cx + 2, cy + 4, 2, 2);
    px("#9c1b2b", cx - 1, cy + 4, 2, 2);
    px("#d9293b", cx - 2, cy + 6, 1, 3); px("#d9293b", cx + 1, cy + 6, 1, 3);
  }

  function drawShelf(px, it, wainY, R) {
    const x = it.x, y = 22;
    px("#7a4a24", x, y, it.w, 2);
    px("#5d391f", x + 2, y + 2, 1, 3); px("#5d391f", x + it.w - 3, y + 2, 1, 3);
    // Bocal de sucres d'orge, boule a neige
    px("#cfe3ff", x + 2, y - 7, 6, 7);
    for (let i = 0; i < 3; i++) { px("#fbfbff", x + 3 + i * 2 - 1, y - 9, 1, 4); px("#d9293b", x + 3 + i * 2 - 1, y - 8, 1, 1); }
    px("#8b5a34", x + 12, y - 2, 6, 2);
    px("#bfe6ff", x + 12, y - 8, 6, 6);
    px("#fbfbff", x + 13, y - 4, 4, 2);
    px("#2fa25a", x + 14, y - 6, 2, 2);
    void R; void wainY;
  }

  const LIGHT_COLORS = ["#ff4d5e", "#ffd44d", "#4dd2ff", "#7dff7a", "#ff8cf0"];

  // Couche animee : ampoules, feu, neige derriere les fenetres, bougies
  function drawDecor(d, now) {
    if (!d.el.isConnected) return;
    const rect = d.el.getBoundingClientRect();
    if (!rect.width) return;
    if (!d.static || Math.ceil(rect.width / SCALE) !== d.w || Math.ceil(rect.height / SCALE) !== d.h) buildStatic(d);
    const ctx = d.canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(d.static, 0, 0);
    const px = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const step = Math.floor(now / 450);
    d.lights.forEach((l) => {
      const on = reduced || (l.i + step) % 3 !== 0;
      const c = LIGHT_COLORS[(l.i + Math.floor(step / 3)) % LIGHT_COLORS.length];
      px(on ? c : "#3a3340", l.x, l.y, 1, 1);
      if (on) { ctx.fillStyle = c + "55"; ctx.fillRect(l.x - 1, l.y - 1, 3, 3); px(c, l.x, l.y); }
    });
    d.stars.forEach((s) => {
      const tw = Math.floor(now / 300) % 4;
      px("#f6c945", s.x - 1, s.y, 3, 1); px("#f6c945", s.x, s.y - 1, 1, 3);
      if (tw === 0) { px("#fff6b0", s.x - 2, s.y, 5, 1); px("#fff6b0", s.x, s.y - 2, 1, 5); }
      px("#fffbe6", s.x, s.y);
    });
    d.fires.forEach((f) => {
      for (let i = 0; i < f.w; i++) {
        const n = Math.sin(now / 90 + i * 1.7) + Math.sin(now / 53 + i * 0.6);
        const hgt = Math.max(1, Math.round(4 + n * 1.6 - Math.abs(i - f.w / 2) * 0.5));
        px("#e2531f", f.x + i, f.y - hgt, 1, hgt);
        if (hgt > 2) px("#f6a623", f.x + i, f.y - hgt + 1, 1, hgt - 2);
        if (hgt > 4) px("#ffe27a", f.x + i, f.y - hgt + 2, 1, 1);
      }
      // Lueur sur le parquet
      const g = ctx.createRadialGradient(f.x + f.w / 2, f.y, 1, f.x + f.w / 2, f.y, 26);
      g.addColorStop(0, `rgba(255,150,60,${0.22 + 0.06 * Math.sin(now / 120)})`);
      g.addColorStop(1, "rgba(255,150,60,0)");
      ctx.fillStyle = g;
      ctx.fillRect(f.x - 26, f.y - 26, f.w + 52, 52);
    });
    d.candles.forEach((c, i) => {
      const fl = Math.floor(now / 140 + i) % 3;
      px("#ffd44d", c.x + (fl === 2 ? 1 : 0), c.y - 1, 1, 2);
      px("#fff6b0", c.x, c.y, 1, 1);
    });
    // Neige dehors, derriere les vitres
    d.windows.forEach((w, wi) => {
      for (let i = 0; i < 6; i++) {
        const seed = i * 37 + wi * 11;
        const x = w.x + ((seed * 7 + Math.floor(now / 900 + i) * 3) % w.w);
        const y = w.y + Math.floor(((now / 60) + seed * 13) % w.h);
        px("#ffffff", x, y);
      }
    });
  }

  // Deux personnes sous le gui : des petits coeurs
  const mistletoeAt = new Map();
  function checkMistletoe(d, chars, now) {
    if (!d.layout || d.layout.mistletoe == null || !d.w) return;
    const mx = (d.layout.mistletoe / d.w) * 100;
    const under = [];
    chars.forEach((c) => { if (c.x !== null && Math.abs(c.x - mx) < 9 && (c.y ?? 0) < 40) under.push(c); });
    if (under.length < 2) { mistletoeAt.delete(d.roomId); return; }
    const last = mistletoeAt.get(d.roomId) || 0;
    if (now - last < 2600) return;
    mistletoeAt.set(d.roomId, now);
    hearts(d.el, under.reduce((s, c) => s + c.x, 0) / under.length);
  }

  function tick(scenes, now) {
    decors.forEach((d, id) => {
      if (!d.el.isConnected) { if (d.ro) d.ro.disconnect(); decors.delete(id); return; }
      drawDecor(d, now);
      const scene = scenes.get(id);
      if (scene) checkMistletoe(d, scene.chars, now);
    });
  }

  // ============================================================
  // Effets dans les salons
  // ============================================================
  function hearts(sceneEl, x) {
    for (let i = 0; i < 5; i++) {
      const h = el("span", "noel-heart", sceneEl);
      h.textContent = "♥";
      h.style.left = `calc(${x}% + ${(Math.random() * 30 - 15).toFixed(0)}px)`;
      h.style.animationDelay = `${i * 140}ms`;
      h.style.setProperty("--drift", `${(Math.random() * 24 - 12).toFixed(0)}px`);
      setTimeout(() => h.remove(), 2200 + i * 140);
    }
  }

  // Une bulle au-dessus de la tete. chat : un message du chat (plus long,
  // sur plusieurs lignes, reste plus longtemps)
  function note(sceneEl, x, bottom) {
    const n = el("span", "noel-note", sceneEl);
    n.textContent = Math.random() < 0.5 ? "\u266A" : "\u266B";
    n.style.left = `calc(${x}% + ${(Math.random() * 20 - 10).toFixed(0)}px)`;
    n.style.bottom = `${bottom}px`;
    n.style.setProperty("--drift", `${(Math.random() * 30 - 15).toFixed(0)}px`);
    setTimeout(() => n.remove(), 1800);
  }

  function bubble(charEl, text, chat) {
    if (!charEl) return;
    const old = charEl.querySelector(".noel-bubble");
    if (old) old.remove();
    const b = el("span", "noel-bubble" + (chat ? " chat" : ""), charEl);
    b.textContent = text;
    const ms = chat ? Math.min(12000, 3500 + String(text).length * 70) : 3200;
    setTimeout(() => b.remove(), ms);
  }

  // Ecrite dans la bande du salon, a la place de l'eclaboussure
  function snowSplash(sceneEl, x, y, kind) {
    const s = el("div", "snow-splash" + (kind ? " " + kind : ""), sceneEl);
    s.style.left = `${x}%`;
    s.style.bottom = `${y}px`;
    for (let i = 0; i < 10; i++) {
      const chunk = el("span", "", s);
      const a = (Math.PI * 2 * i) / 10 + Math.random() * 0.5;
      const r = 14 + Math.random() * 16;
      chunk.style.setProperty("--dx", `${(Math.cos(a) * r).toFixed(1)}px`);
      chunk.style.setProperty("--dy", `${(Math.sin(a) * r * 0.7 + 12).toFixed(1)}px`);
      chunk.style.setProperty("--sz", `${(3 + Math.random() * 4).toFixed(1)}px`);
    }
    const word = el("b", "snow-word", s);
    word.textContent = kind === "blocked" ? "Pare !" : kind === "dodged" ? "Rate !" : kind === "floor" ? "" : "POF !";
    setTimeout(() => s.remove(), 900);
    if (kind === "floor" || kind === "dodged") snowPile(sceneEl, x, y);
  }

  // Un petit tas de neige reste au sol un moment
  function snowPile(sceneEl, x, bottom) {
    const p = el("span", "snow-pile", sceneEl);
    p.style.left = `${x}%`;
    if (typeof bottom === "number") p.style.bottom = `${Math.max(2, bottom - 4)}px`;
    setTimeout(() => p.classList.add("melt"), 14000);
    setTimeout(() => p.remove(), 16000);
  }

  // Touche : couvert de neige, un tas sur la tete, il grelotte
  function snowHit(charEl, costumeKey) {
    if (!charEl) return;
    charEl.classList.remove("snowed", "yum");
    void charEl.offsetWidth;
    if (costumeKey === "bonhomme-de-neige") {
      // Le bonhomme de neige, lui, adore ca
      charEl.classList.add("yum");
      bubble(charEl, "Miam !");
      setTimeout(() => charEl.classList.remove("yum"), 1400);
      return;
    }
    charEl.classList.add("snowed");
    let cap = charEl.querySelector(".snow-cap");
    if (!cap) cap = el("span", "snow-cap", charEl);
    clearTimeout(charEl._snowTimer);
    charEl._snowTimer = setTimeout(() => {
      charEl.classList.remove("snowed");
      cap.classList.add("slide");
      setTimeout(() => cap.remove(), 500);
    }, 2600);
  }

  // ============================================================
  // Ciel, village, neige qui tombe et s'accumule
  // ============================================================
  function buildBackdrop() {
    const back = el("div", "noel-backdrop", document.body);
    document.body.insertBefore(back, document.body.firstChild);
    el("div", "noel-aurora", back);
    const stars = el("div", "noel-stars", back);
    const stars2 = el("div", "noel-stars twinkle", back);
    const R = rng(hash("etoiles"));
    const dots = (n) => Array.from({ length: n }, () =>
      `${Math.round(R() * 2400)}px ${Math.round(R() * 900)}px 0 ${R() < 0.15 ? 1 : 0}px rgba(255,255,255,${(0.4 + R() * 0.6).toFixed(2)})`).join(",");
    stars.style.boxShadow = dots(160);
    stars2.style.boxShadow = dots(70);
    // La lune est a part, au-dessus du ciel : un clic dessus lance la nuit magique
    const moon = el("div", "noel-moon", document.body);
    // Pendant la nuit magique, la lune prend la tete de Samsam : un sourire,
    // puis une grimace
    el("span", "moon-face smile", moon).style.backgroundImage = `url("${BASE}assets/noel/lune-sourire.jpg?v=2")`;
    el("span", "moon-face grimace", moon).style.backgroundImage = `url("${BASE}assets/noel/lune-grimace.jpg?v=2")`;
    fx.moon = moon;
    const village = el("div", "noel-village", back);
    village.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(villageSvg())}")`;
  }

  // Le village sous la neige : collines, sapins, maisons aux fenetres allumees
  function villageSvg() {
    const R = rng(hash("village"));
    const W = 1600, H = 220;
    let s = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMax slice' shape-rendering='crispEdges'>`;
    s += `<path d='M0 ${H} L0 150 Q200 110 420 140 T860 130 T1300 120 T1600 140 L1600 ${H} Z' fill='#1a2b4d'/>`;
    for (let i = 0; i < 26; i++) {
      const x = R() * W, h = 40 + R() * 50, y = 150 - R() * 30;
      s += `<path d='M${x} ${y - h} L${x - h / 3} ${y} L${x + h / 3} ${y} Z' fill='#132240'/>`;
    }
    s += `<path d='M0 ${H} L0 175 Q300 150 620 172 T1200 165 T1600 170 L1600 ${H} Z' fill='#dbe7f7'/>`;
    s += `<path d='M0 ${H} L0 190 Q400 175 800 192 T1600 186 L1600 ${H} Z' fill='#f4f8ff'/>`;
    for (let i = 0; i < 11; i++) {
      const x = 40 + i * 145 + R() * 60, w = 46 + R() * 30, h = 34 + R() * 22, y = 182 - R() * 10;
      const roof = h * 0.55;
      s += `<rect x='${x}' y='${y - h}' width='${w}' height='${h}' fill='#2a2440'/>`;
      s += `<path d='M${x - 6} ${y - h + 2} L${x + w / 2} ${y - h - roof} L${x + w + 6} ${y - h + 2} Z' fill='#f4f8ff'/>`;
      s += `<rect x='${x + w * 0.66}' y='${y - h - roof * 0.7}' width='8' height='${roof * 0.6}' fill='#2a2440'/>`;
      const win = (wx, wy) => `<rect x='${wx}' y='${wy}' width='9' height='9' fill='#ffd36b'/><rect x='${wx + 4}' y='${wy}' width='1' height='9' fill='#c98f2c'/>`;
      s += win(x + 8, y - h + 10);
      if (w > 56) s += win(x + w - 17, y - h + 10);
      s += `<rect x='${x + w / 2 - 5}' y='${y - 15}' width='10' height='15' fill='#7a3b22'/>`;
    }
    for (let i = 0; i < 18; i++) {
      const x = R() * W, h = 26 + R() * 30, y = 200 + R() * 14;
      s += `<path d='M${x} ${y - h} L${x - h / 3} ${y} L${x + h / 3} ${y} Z' fill='#1d4a37'/>`;
      s += `<path d='M${x} ${y - h} L${x - h / 6} ${y - h / 2} L${x + h / 6} ${y - h / 2} Z' fill='#f4f8ff'/>`;
    }
    return s + "</svg>";
  }

  // ---- La neige : un canvas au-dessus de tout, qui laisse passer les clics ----
  const fx = {
    canvas: null, ctx: null, flakes: [], wind: 0, windTarget: 0, lastMouseX: null,
    piles: new WeakMap(), blizzardUntil: 0, coins: [], sparkles: [], trails: [], meteors: [], dpr: 1,
    moon: null,
  };

  function setupSnow() {
    const c = el("canvas", "noel-fx", document.body);
    fx.canvas = c;
    fx.ctx = c.getContext("2d");
    const resize = () => {
      fx.dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(innerWidth * fx.dpr);
      c.height = Math.round(innerHeight * fx.dpr);
      c.style.width = `${innerWidth}px`;   // pas 100vh : sur mobile, la barre
      c.style.height = `${innerHeight}px`; // d'adresse etirait les flocons en traits
      fx.small = innerWidth < 640;
      const target = fx.small
        ? Math.min(45, Math.round((innerWidth * innerHeight) / 9000))
        : Math.min(220, Math.round((innerWidth * innerHeight) / 9000));
      while (fx.flakes.length < target) fx.flakes.push(newFlake(true));
      fx.flakes.length = target;
    };
    resize();
    addEventListener("resize", resize);
    addEventListener("mousemove", (e) => {
      if (fx.lastMouseX !== null) fx.windTarget = Math.max(-3, Math.min(3, fx.windTarget + (e.clientX - fx.lastMouseX) * 0.02));
      fx.lastMouseX = e.clientX;
    }, { passive: true });
    if (!reduced) requestAnimationFrame(snowFrame);
    else drawStillSnow();
  }

  function newFlake(anywhere) {
    const depth = Math.random();
    return {
      x: Math.random() * innerWidth,
      y: anywhere ? Math.random() * innerHeight : -10 - Math.random() * 40,
      r: (fx.small ? 0.7 + depth * 1.4 : 0.8 + depth * 2.4),
      v: 18 + depth * 46,
      phase: Math.random() * Math.PI * 2,
      sway: 8 + Math.random() * 18,
      a: 0.45 + depth * 0.5,
      depth,
    };
  }

  // Les cartes des salons recoivent la neige : une petite couche par carte
  function pileFor(card, width) {
    let p = fx.piles.get(card);
    const bins = Math.max(4, Math.ceil(width / 4));
    if (!p || p.length !== bins) {
      const old = p;
      p = new Float32Array(bins);
      if (old) for (let i = 0; i < bins; i++) p[i] = old[Math.floor((i / bins) * old.length)] || 0;
      fx.piles.set(card, p);
    }
    return p;
  }

  let lastSnow = 0;
  function snowFrame(now) {
    requestAnimationFrame(snowFrame);
    const dt = Math.min(0.05, (now - (lastSnow || now)) / 1000);
    lastSnow = now;
    if (document.hidden) return;
    const ctx = fx.ctx, dpr = fx.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const blizzard = now < fx.blizzardUntil;
    fx.windTarget *= 0.985;
    const want = fx.windTarget + (blizzard ? 9 : 0) + Math.sin(now / 7000) * 0.6;
    fx.wind += (want - fx.wind) * 0.04;

    // Les surfaces : le haut de chaque carte de salon visible
    const header = document.querySelector("header");
    const hb = header ? header.getBoundingClientRect().bottom : 0;
    const bar = document.querySelector(".active-bar");
    const barTop = bar && bar.offsetParent ? bar.getBoundingClientRect().top : innerHeight;
    const cards = [];
    // Pas d'accumulation sur petit ecran : ca faisait des traits en defilant
    if (!fx.small) {
      document.querySelectorAll(".room-card").forEach((card) => {
        const r = card.getBoundingClientRect();
        if (r.top < hb + 12 || r.top > barTop - 12 || !r.width) return;
        cards.push({ card, r, pile: pileFor(card, r.width) });
      });
    }

    ctx.fillStyle = "#fff";
    for (const f of fx.flakes) {
      f.y += f.v * dt * (blizzard ? 2.2 : 1);
      f.x += (Math.sin(now / 1000 + f.phase) * f.sway * 0.02) + fx.wind * (0.5 + f.depth) * dt * 30;
      if (f.x < -20) f.x += innerWidth + 40;
      if (f.x > innerWidth + 20) f.x -= innerWidth + 40;
      // Les plus gros flocons (au premier plan) se posent sur les cartes
      if (f.depth > 0.45 && f.y > hb) {
        for (const c of cards) {
          if (f.x < c.r.left + 6 || f.x > c.r.right - 6) continue;
          const i = Math.floor(((f.x - c.r.left) / c.r.width) * c.pile.length);
          const surface = c.r.top - c.pile[i];
          if (f.y >= surface && f.y - f.v * dt * 2.5 < surface + 2) {
            const add = f.r * 0.45;
            c.pile[i] = Math.min(9, c.pile[i] + add);
            if (i > 0) c.pile[i - 1] = Math.min(9, c.pile[i - 1] + add * 0.5);
            if (i < c.pile.length - 1) c.pile[i + 1] = Math.min(9, c.pile[i + 1] + add * 0.5);
            Object.assign(f, newFlake(false));
            break;
          }
        }
      }
      if (f.y > barTop + 4) Object.assign(f, newFlake(false));
      ctx.globalAlpha = f.a;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // La neige accumulee, qui fond tout doucement (rien a dessiner tant
    // qu'aucun flocon ne s'est pose)
    for (const c of cards) {
      const p = c.pile, bw = c.r.width / p.length;
      let most = 0;
      for (let i = 0; i < p.length; i++) {
        p[i] = Math.max(0, p[i] - dt * 0.012);
        if (p[i] > most) most = p[i];
      }
      if (most < 0.6) continue;
      ctx.beginPath();
      ctx.moveTo(c.r.left + 4, c.r.top + 1);
      for (let i = 0; i < p.length; i++) {
        const prev = p[i - 1] ?? p[i], next = p[i + 1] ?? p[i];
        const h = (prev + 2 * p[i] + next) / 4;
        ctx.lineTo(c.r.left + i * bw + bw / 2, c.r.top - h + 1);
      }
      ctx.lineTo(c.r.right - 4, c.r.top + 1);
      ctx.closePath();
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.fill();
    }

    drawParticles(ctx, dt, now);
    drawSleigh(ctx, now);
  }

  function drawStillSnow() {
    const ctx = fx.ctx;
    ctx.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0);
    ctx.fillStyle = "#fff";
    fx.flakes.forEach((f) => { ctx.globalAlpha = f.a * 0.7; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;
  }

  function blizzard(ms) {
    fx.blizzardUntil = performance.now() + (ms || 9000);
    document.documentElement.classList.add("noel-blizzard");
    setTimeout(() => {
      if (performance.now() >= fx.blizzardUntil) document.documentElement.classList.remove("noel-blizzard");
    }, (ms || 9000) + 50);
  }

  // Pieces en chocolat, etincelles, traine des boules de neige
  function drawParticles(ctx, dt, now) {
    // Etoiles filantes : une tete brillante et une longue traine
    fx.meteors = fx.meteors.filter((m) => now < m.t0 + m.life && m.x > -200 && m.y < innerHeight + 100);
    fx.meteors.forEach((m) => {
      if (now < m.t0) return;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const k = 1 - (now - m.t0) / m.life;
      const len = 120 * Math.min(1, (now - m.t0) / 150);
      const sp = Math.hypot(m.vx, m.vy);
      const tx = m.x - (m.vx / sp) * len, ty = m.y - (m.vy / sp) * len;
      const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${k})`);
      g.addColorStop(0.3, `rgba(255,236,170,${0.6 * k})`);
      g.addColorStop(1, "rgba(255,236,170,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${k})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
    fx.coins = fx.coins.filter((c) => c.y < innerHeight + 20);
    fx.coins.forEach((c) => {
      c.vy += 380 * dt;
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.spin += dt * 8;
      const w = Math.abs(Math.cos(c.spin)) * 7 + 1;
      ctx.fillStyle = "#c48c1b";
      ctx.beginPath(); ctx.ellipse(c.x, c.y, w, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f6c945";
      ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.max(0.5, w - 1.5), 5.5, 0, 0, Math.PI * 2); ctx.fill();
    });
    fx.sparkles = fx.sparkles.filter((s) => now - s.t < s.life);
    fx.sparkles.forEach((s) => {
      const k = 1 - (now - s.t) / s.life;
      ctx.globalAlpha = k;
      ctx.fillStyle = s.c;
      const r = 1 + k * 1.5;
      ctx.fillRect(s.x - r, s.y - 0.5, r * 2, 1);
      ctx.fillRect(s.x - 0.5, s.y - r, 1, r * 2);
      s.y += s.vy * dt;
    });
    fx.trails = fx.trails.filter((s) => now - s.t < 380);
    fx.trails.forEach((s) => {
      const k = 1 - (now - s.t) / 380;
      ctx.globalAlpha = k * 0.8;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(s.x, s.y + (1 - k) * 6, 1 + k * 1.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function trail(x, y) {
    if (!fx.canvas || reduced) return;
    fx.trails.push({ x: x + (Math.random() * 4 - 2), y: y + (Math.random() * 4 - 2), t: performance.now() });
  }

  function chocolateRain() {
    for (let i = 0; i < 40; i++) {
      fx.coins.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 300, vx: Math.random() * 40 - 20, vy: 40 + Math.random() * 60, spin: Math.random() * 6 });
    }
  }

  function sparkleBurst(x, y, n = 20) {
    const cols = ["#fff6b0", "#f6c945", "#ffffff", "#ff8cf0", "#7dff7a"];
    for (let i = 0; i < n; i++) {
      fx.sparkles.push({ x: x + Math.random() * 40 - 20, y: y + Math.random() * 30 - 15, vy: -10 - Math.random() * 30, t: performance.now(), life: 500 + Math.random() * 700, c: cols[i % cols.length] });
    }
  }

  // ============================================================
  // Le traineau : passe a la meme heure chez tout le monde
  // ============================================================
  const SLEIGH_PERIOD = 3 * 60 * 1000;
  const SLEIGH_PERIOD_EVE = 2 * 60 * 1000;
  const SLEIGH_MS = 11000;
  let sleighForced = 0;       // passage demande (calendrier, clic)
  let sleighBox = null;       // zone cliquable pendant le passage
  let sleighClicked = 0;
  let swallowClickUntil = 0;
  let sleighSprites = null;

  const REINDEER = [
    [
      "..n.n.........",
      "...nn.........",
      "..NNN.........",
      ".NNeNN........",
      "RNNNN.........",
      "...NNNNNNNNN..",
      "...NNNNNNNNNN.",
      "...NNNNNNNNN..",
      "..N..N...N..N.",
      ".N....N.N....N",
    ],
    [
      "..n.n.........",
      "...nn.........",
      "..NNN.........",
      ".NNeNN........",
      "RNNNN.........",
      "...NNNNNNNNN..",
      "...NNNNNNNNNN.",
      "...NNNNNNNNN..",
      "...NN.NNN.NN..",
      "....N..N..N...",
    ],
  ];
  const SLEIGH = [
    "..............RRR.......",
    ".............RRRRW......",
    "............WWWWW...yy..",
    "............SESS...yYYy.",
    "...........WWWWWR.yYGYy.",
    "..Y.......RWWWWRRRYYYYY.",
    ".YyY..RRRRRRRRRRRRRRRRR.",
    "..YRRRRRRRRRRRRRRRRRRRR.",
    "...RRRRYYYYYYYYYYYYYRRR.",
    "....RRRRRRRRRRRRRRRRRR..",
    ".....RRRRRRRRRRRRRRRR...",
    "......Y.....Y.....Y.....",
    "YYYYYYYYYYYYYYYYYYYYYY..",
    ".YYYYYYYYYYYYYYYYYYYYY..",
  ];
  const SLEIGH_PAL = {
    N: "#8b5a34", n: "#5d391f", e: "#2a1a2c", R: "#d9293b", W: "#fbfbff", S: "#f7c9a3",
    E: "#2a1a2c", Y: "#f6c945", y: "#c48c1b", G: "#2fa25a",
  };

  function spriteCanvas(rows, pal, scale, glowNose) {
    const c = document.createElement("canvas");
    c.width = rows[0].length * scale + 2 * scale;
    c.height = rows.length * scale + 2 * scale;
    const ctx = c.getContext("2d");
    // contour
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === ".") return;
      ctx.fillStyle = "#221626";
      ctx.fillRect((x) * scale, (y) * scale, scale * 3, scale * 3);
    }));
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (ch === ".") return;
      ctx.fillStyle = glowNose && ch === "R" ? "#ff3b3b" : pal[ch] || "#f0f";
      ctx.fillRect((x + 1) * scale, (y + 1) * scale, scale, scale);
    }));
    return c;
  }

  function sleighWindow(now = Date.now()) {
    if (sleighForced && now - sleighForced < SLEIGH_MS) return { start: sleighForced, dir: -1 };
    const period = isChristmasEve() ? SLEIGH_PERIOD_EVE : SLEIGH_PERIOD;
    const slot = Math.floor(now / period);
    const start = slot * period + (hash("traineau:" + slot) % (period - SLEIGH_MS));
    if (now >= start && now < start + SLEIGH_MS) return { start, dir: hash("sens:" + slot) % 2 ? 1 : -1 };
    return null;
  }

  function drawSleigh(ctx) {
    const now = Date.now();
    const win = sleighWindow(now);
    if (!win) { sleighBox = null; return; }
    if (!sleighSprites) {
      sleighSprites = {
        deer: REINDEER.map((r) => spriteCanvas(r, SLEIGH_PAL, 3, false)),
        rudolph: REINDEER.map((r) => spriteCanvas(r, SLEIGH_PAL, 3, true)),
        sleigh: spriteCanvas(SLEIGH, SLEIGH_PAL, 3, false),
      };
    }
    const t = (now - win.start) / SLEIGH_MS;
    const total = innerWidth + 400;
    const lead = win.dir < 0 ? innerWidth + 60 - t * total : -340 + t * total;
    const baseY = Math.max(70, innerHeight * 0.16) + Math.sin(t * Math.PI * 2) * 18;
    const frame = Math.floor(now / 160) % 2;
    ctx.save();
    if (win.dir > 0) { ctx.translate(innerWidth, 0); ctx.scale(-1, 1); }
    const x0 = win.dir > 0 ? innerWidth - lead - 340 : lead;
    // 3 rennes (Rudolph en tete), le harnais, le traineau
    const deerX = (i) => x0 + i * 48;
    ctx.strokeStyle = "#f6c945";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(deerX(0) + 30, baseY + 20);
    ctx.quadraticCurveTo(deerX(2) + 60, baseY + 34, x0 + 170, baseY + 26);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const bob = Math.sin(now / 160 + i) * 2;
      ctx.drawImage(i === 0 ? sleighSprites.rudolph[(frame + i) % 2] : sleighSprites.deer[(frame + i) % 2], deerX(i), baseY + bob + 4);
    }
    // Le nez de Rudolph brille
    const g = ctx.createRadialGradient(deerX(0) + 4, baseY + 20, 0, deerX(0) + 4, baseY + 20, 14);
    g.addColorStop(0, "rgba(255,60,60,0.7)");
    g.addColorStop(1, "rgba(255,60,60,0)");
    ctx.fillStyle = g;
    ctx.fillRect(deerX(0) - 12, baseY + 4, 32, 32);
    ctx.drawImage(sleighSprites.sleigh, x0 + 160, baseY - 6);
    ctx.restore();
    // Poussiere d'etoiles derriere
    const tailX = win.dir < 0 ? x0 + 240 : innerWidth - x0 - 240;
    if (Math.random() < 0.7) sparkleBurst(tailX, baseY + 30, 2);
    const left = win.dir < 0 ? x0 : innerWidth - x0 - 250;
    sleighBox = { left, top: baseY - 10, right: left + 250, bottom: baseY + 50 };
  }

  function onSleighClick(e) {
    if (!sleighBox) return;
    if (e.clientX < sleighBox.left || e.clientX > sleighBox.right || e.clientY < sleighBox.top || e.clientY > sleighBox.bottom) return;
    e.preventDefault();
    e.stopPropagation();
    swallowClickUntil = Date.now() + 500; // le clic qui suit ne doit pas atteindre ce qui est dessous
    if (Date.now() - sleighClicked < 3000) return;
    sleighClicked = Date.now();
    sparkleBurst(e.clientX, e.clientY, 40);
    playSound("bells");
    toast("Ho ho ho ! Le Pere Noel t'a vu. Un cadeau tombe du ciel...", 4200);
    dropGift(e.clientX, e.clientY);
  }

  // ============================================================
  // La nuit magique : un clic sur la lune
  // ============================================================
  // La page s'assombrit, la lune grossit au milieu du ciel, le traineau passe
  // devant en ombre chinoise, la lune prend la tete de Samsam (un sourire,
  // puis une grimace), puis une pluie d'etoiles filantes : fais un voeu.
  let moonMagicUntil = 0;
  let moonSilhouette = null;

  function silhouetteCanvas() {
    if (moonSilhouette) return moonSilhouette;
    const dark = new Proxy({}, { get: () => "#0a0f24" });
    const scale = 3;
    const deer = spriteCanvas(REINDEER[0], dark, scale, false);
    const deer2 = spriteCanvas(REINDEER[1], dark, scale, false);
    const sleigh = spriteCanvas(SLEIGH, dark, scale, false);
    const c = document.createElement("canvas");
    c.width = 160 + sleigh.width;
    c.height = Math.max(sleigh.height, deer.height + 12);
    const ctx = c.getContext("2d");
    ctx.strokeStyle = "#0a0f24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 26);
    ctx.quadraticCurveTo(110, 40, 172, 30);
    ctx.stroke();
    [deer, deer2, deer].forEach((d, i) => ctx.drawImage(d, i * 48, 4 + (i % 2) * 4));
    ctx.drawImage(sleigh, 160, 0);
    moonSilhouette = c;
    return c;
  }

  function moonMagic() {
    if (Date.now() < moonMagicUntil) return;
    const DURATION = 10500;
    moonMagicUntil = Date.now() + DURATION + 1500;
    const moon = fx.moon;
    const root = document.documentElement;
    if (reduced) {
      toast("La lune te sourit. Fais un voeu !", 5000);
      return;
    }
    // 1. La nuit tombe, la lune vient au milieu du ciel
    const r = moon.getBoundingClientRect();
    const cx = innerWidth / 2, cy = Math.min(innerHeight * 0.36, 300);
    moon.style.setProperty("--to-x", `${cx - (r.left + r.width / 2)}px`);
    moon.style.setProperty("--to-y", `${cy - (r.top + r.height / 2)}px`);
    root.classList.add("noel-moonmagic");
    moon.classList.add("magic");
    playSound("bells");
    // 2. Le traineau en ombre chinoise devant la lune
    setTimeout(() => {
      const sil = silhouetteCanvas();
      const img = el("canvas", "moon-sleigh", document.body);
      img.width = sil.width;
      img.height = sil.height;
      img.getContext("2d").drawImage(sil, 0, 0);
      const w = sil.width, h = sil.height;
      img.style.left = `${cx - w / 2}px`;
      img.style.top = `${cy - h / 2}px`;
      img.animate([
        { transform: `translate(${innerWidth / 2 + w}px, 40px) rotate(-8deg)` },
        { transform: "translate(0px, -10px) rotate(-4deg)", offset: 0.5 },
        { transform: `translate(${-innerWidth / 2 - w}px, -70px) rotate(-10deg)` },
      ], { duration: 3600, easing: "linear" }).onfinish = () => img.remove();
      playSound("bells");
      setTimeout(() => playSound("bells"), 1500);
    }, 1300);
    // 3. La lune prend la tete de Samsam, qui sourit... puis fait la grimace
    setTimeout(() => moon.classList.add("face"), 4700);
    setTimeout(() => moon.classList.add("grimace"), 6300);
    setTimeout(() => moon.classList.remove("grimace"), 8200);
    // 4. Pluie d'etoiles filantes
    setTimeout(() => {
      const t = performance.now();
      for (let i = 0; i < 28; i++) {
        const speed = 700 + Math.random() * 500;
        const a = Math.PI * (0.78 + Math.random() * 0.1); // vers le bas a gauche
        fx.meteors.push({
          x: innerWidth * (0.25 + Math.random() * 0.9), y: -20 + Math.random() * innerHeight * 0.35,
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed * 0.6, // vers le bas, a gauche
          t0: t + Math.random() * 2600, life: 900 + Math.random() * 500,
        });
      }
      playSound("music");
      toast("Une pluie d'etoiles filantes... fais un voeu !", 5500);
    }, 6600);
    // 5. Retour a la normale
    setTimeout(() => {
      moon.classList.remove("face", "grimace");
      moon.classList.remove("magic");
      root.classList.remove("noel-moonmagic");
    }, DURATION);
  }

  // La lune est sous le contenu de la page : on regarde si le clic tombe
  // dessus, ailleurs que sur un bouton, une carte de salon ou un panneau.
  function onMoonPoint(e) {
    if (!fx.moon) return false;
    if (e.target.closest && e.target.closest("button, a, input, textarea, select, .room-card, .guide-card, .chat-panel, .noel-pop, header, .active-bar, .noel-gift, dialog")) return false;
    const r = fx.moon.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return Math.hypot(e.clientX - cx, e.clientY - cy) <= r.width / 2 + 6;
  }

  let moonHoverRaf = null;
  function onMoonHover(e) {
    if (moonHoverRaf) return;
    moonHoverRaf = requestAnimationFrame(() => {
      moonHoverRaf = null;
      document.documentElement.classList.toggle("noel-moon-hover", onMoonPoint(e));
    });
  }

  // Le cadeau tombe jusqu'en bas ; un clic l'ouvre (une papillote)
  function dropGift(x, y) {
    const g = el("button", "noel-gift", document.body);
    g.type = "button";
    g.title = "Ouvre-moi !";
    g.style.left = `${x}px`;
    g.style.top = `${y}px`;
    const bar = document.querySelector(".active-bar");
    const floor = (bar ? bar.getBoundingClientRect().top : innerHeight) - 34;
    requestAnimationFrame(() => {
      g.style.transition = `top ${reduced ? 0.01 : 1.4}s cubic-bezier(.45,0,.75,1.3)`;
      g.style.top = `${floor}px`;
    });
    g.addEventListener("click", () => {
      const r = g.getBoundingClientRect();
      sparkleBurst(r.left + r.width / 2, r.top, 30);
      playSound("bells");
      g.remove();
      const [kind, text, fx] = pickGift();
      toast(`${kind} : ${text}`, 9000);
      if (fx) setTimeout(() => runEffect(fx), 400);
    });
    setTimeout(() => g.remove(), 60000);
  }

  // Un cadeau au hasard parmi les 200 de noel-cadeaux.js, sans retomber sur
  // un des 80 derniers ouverts dans ce navigateur
  const GIFT_SEEN_KEY = "hisam-cadeaux-vus";
  function pickGift() {
    const all = global.NOEL_CADEAUX && global.NOEL_CADEAUX.length
      ? global.NOEL_CADEAUX
      : PAPILLOTES.map((t) => ["Papillote", t]);
    let seen = [];
    try { seen = JSON.parse(safeGet(GIFT_SEEN_KEY) || "[]"); } catch { seen = []; }
    const recent = new Set(seen.slice(-Math.min(80, all.length - 1)));
    const pool = all.map((_, i) => i).filter((i) => !recent.has(i));
    const i = pool[Math.floor(Math.random() * pool.length)];
    seen.push(i);
    safeSet(GIFT_SEEN_KEY, JSON.stringify(seen.slice(-80)));
    return all[i];
  }

  // ============================================================
  // Petits messages
  // ============================================================
  let toastEl = null, toastTimer = null;
  function toast(text, ms) {
    if (!toastEl) toastEl = el("div", "noel-toast", document.body);
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms || 4000);
  }

  const PAPILLOTES = [
    "Que dit un sapin quand on l'enerve ? Rien, il a les boules.",
    "Pourquoi le sapin ne sait pas tricoter ? Il perd toujours ses aiguilles.",
    "Quel est le fruit prefere du Pere Noel ? La renne-claude.",
    "Que mange un bonhomme de neige au petit-dejeuner ? Des flocons d'avoine.",
    "Que dit un cadeau a un autre cadeau ? Tu es bien emballe !",
    "Que fait un lutin qui a froid ? Il va dans un coin : il y fait 90 degres.",
    "Comment appelle-t-on un chat tombe dans la peinture a Noel ? Un chat-peint de Noel.",
    "Pourquoi le Pere Noel est-il si discret ? Il a toujours une hotte d'avance.",
    "Quel est le comble pour un renne ? Perdre les renes.",
    "Pourquoi les bonhommes de neige ne se disputent jamais ? Ils ont toujours un froid d'avance.",
  ];

  // ============================================================
  // Calendrier de l'Avent
  // ============================================================
  const ADVENT = [
    { t: "Bienvenue dans l'atelier ! La neige tombe sur HiSam, les costumes sont dans ta garde-robe.", fx: "blizzard" },
    { t: "Le premier sapin decore dont on garde la trace : Selestat, en Alsace, en 1521." },
    { t: PAPILLOTES[0] },
    { t: "Astuce : clique sur ton personnage pour changer de costume. Le renne a le nez qui s'allume quand il parle." },
    { t: PAPILLOTES[1] },
    { t: "Saint-Nicolas passe par HiSam ! Pluie de chocolats.", fx: "coins" },
    { t: "Les boules de Noel en verre viendraient de Meisenthal, en Moselle : une annee sans pommes a accrocher au sapin, en 1858." },
    { t: "Boite a musique : Vive le vent !", fx: "music" },
    { t: PAPILLOTES[2] },
    { t: "Bataille ! K lance une boule de neige, Maj (Shift) pour se proteger derriere un mur, espace pour l'esquiver d'un saut. Sur mobile : touche quelqu'un." },
    { t: "« Vive le vent » est l'adaptation francaise de Jingle Bells, ecrite par Francis Blanche en 1948." },
    { t: PAPILLOTES[3] },
    { t: "Sainte-Luce : « A la Sainte-Luce, les jours croissent du saut d'une puce. »" },
    { t: "Rudolph, le renne au nez rouge, est ne en 1939 dans une brochure publicitaire d'un grand magasin de Chicago." },
    { t: "Tempete de neige !", fx: "blizzard" },
    { t: PAPILLOTES[4] },
    { t: "Easter egg : tape « hohoho » n'importe ou (hors d'un champ texte). Tout le salon t'entendra." },
    { t: "La buche de Noel etait d'abord une vraie buche, qu'on faisait bruler toute la nuit du reveillon." },
    { t: PAPILLOTES[5] },
    { t: "Un traineau a ete apercu au-dessus du bureau... leve les yeux !", fx: "sleigh" },
    { t: "Solstice d'hiver : la nuit la plus longue de l'annee.", fx: "night" },
    { t: PAPILLOTES[6] },
    { t: "Les papillotes lyonnaises cachent une blague dans leur papier depuis plus de deux siecles." },
    { t: "Joyeux reveillon ! Ce soir, le traineau passe bien plus souvent.", fx: "sleigh" },
  ];

  function openedDoors() {
    try { return new Set(JSON.parse(safeGet(ADVENT_KEY) || "[]")); } catch { return new Set(); }
  }

  function adventDay(now = new Date()) {
    if (now.getMonth() === 11) return Math.min(24, now.getDate());
    if (now.getMonth() === 0 && now.getDate() <= 6) return 24;
    return 0;
  }

  let adventPop = null;
  function toggleAdvent(btn) {
    if (adventPop) { closePopovers(); return; }
    closePopovers();
    const pop = el("div", "noel-pop noel-advent", document.body);
    adventPop = pop;
    const title = el("div", "noel-pop-title", pop);
    const d = daysToChristmas();
    title.textContent = d > 0 ? `Calendrier de l'Avent · Noel dans ${d} jour${d > 1 ? "s" : ""}` : "Calendrier de l'Avent · Joyeux Noel !";
    const grid = el("div", "advent-grid", pop);
    const legend = el("div", "advent-legend", pop);
    legend.innerHTML = '<span><i style="background:linear-gradient(135deg,#ffe08a,#f2c14e)"></i>Aujourd\'hui</span>' +
      '<span><i style="background:#c8202f"></i>A ouvrir</span>' +
      '<span><i style="background:#f3ead9;box-shadow:inset 0 0 0 1px #d9c7a3"></i>Deja ouverte</span>' +
      '<span><i style="background:#4a4552"></i>Pas encore</span>';
    const reveal = el("div", "advent-reveal", pop);
    reveal.textContent = "Une porte par jour. Pas de triche !";
    const today = adventDay();
    const opened = openedDoors();
    const order = Array.from({ length: 24 }, (_, i) => i + 1).sort((a, b) => hash("porte" + a) - hash("porte" + b));
    order.forEach((n) => {
      const door = el("button", "advent-door", grid);
      door.type = "button";
      door.style.setProperty("--hue", String(hash("couleur" + n) % 3));
      const num = el("span", "advent-num", door);
      num.textContent = String(n);
      // Le numero reste toujours visible ; la couleur dit l'etat de la porte
      if (opened.has(n)) door.classList.add("open");
      if (n === today) door.classList.add("today");
      if (n > today) { door.classList.add("locked"); door.title = `Pas avant le ${n} decembre`; }
      else door.title = opened.has(n) ? "Deja ouverte : clique pour relire" : n === today ? "La porte du jour !" : "Pas encore ouverte";
      door.addEventListener("click", (e) => {
        e.stopPropagation();
        if (n > today) {
          door.classList.remove("nope");
          void door.offsetWidth;
          door.classList.add("nope");
          reveal.textContent = `Pas avant le ${n} decembre !`;
          return;
        }
        door.classList.add("open");
        door.title = "Deja ouverte : clique pour relire";
        opened.add(n);
        safeSet(ADVENT_KEY, JSON.stringify([...opened]));
        const item = ADVENT[n - 1];
        reveal.textContent = `${n} decembre · ${item.t}`;
        reveal.classList.remove("pop");
        void reveal.offsetWidth;
        reveal.classList.add("pop");
        const r = door.getBoundingClientRect();
        sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, 16);
        runEffect(item.fx);
        updateAdventBtn();
      });
    });
    positionPop(pop, btn, "below");
  }

  function runEffect(kind) {
    if (kind === "blizzard") blizzard(8000);
    if (kind === "coins") chocolateRain();
    if (kind === "music") playSound("music");
    if (kind === "sleigh") { sleighForced = Date.now(); playSound("bells"); }
    if (kind === "sparkles") {
      for (let k = 0; k < 8; k++) {
        setTimeout(() => sparkleBurst(Math.random() * innerWidth, Math.random() * innerHeight * 0.7, 30), k * 120);
      }
    }
    if (kind === "night") {
      document.documentElement.classList.add("noel-night");
      setTimeout(() => document.documentElement.classList.remove("noel-night"), 12000);
    }
  }

  let adventBtn = null;
  function updateAdventBtn() {
    if (!adventBtn) return;
    const d = daysToChristmas();
    const today = adventDay();
    const fresh = today && !openedDoors().has(today);
    adventBtn.classList.toggle("fresh", !!fresh);
    adventBtn.querySelector(".advent-label").textContent = d > 0 ? `J-${d}` : d === 0 ? "Noel !" : "Fetes";
    adventBtn.title = fresh ? "Calendrier de l'Avent : la porte du jour t'attend" : "Calendrier de l'Avent";
  }

  // ============================================================
  // Garde-robe (clic sur son propre personnage)
  // ============================================================
  let wardrobePop = null;
  function openWardrobe(anchor, current, onPick) {
    if (wardrobePop) { closePopovers(); return; }
    closePopovers();
    safeSet(HINT_KEY, "1");
    document.querySelectorAll(".noel-hint").forEach((h) => h.remove());
    const pop = el("div", "noel-pop noel-wardrobe", document.body);
    wardrobePop = pop;
    el("div", "noel-pop-title", pop).textContent = "Garde-robe de Noel";
    const grid = el("div", "wardrobe-grid", pop);
    const label = el("div", "wardrobe-label", pop);
    label.textContent = "Choisis ton costume, tout le monde le verra.";
    const m = meta();
    const pick = (key, name) => {
      grid.querySelectorAll(".wardrobe-item").forEach((b) => b.classList.toggle("selected", b.dataset.key === key));
      label.textContent = key === NONE ? "Sans costume : ton personnage de tous les jours." : `${name} : ca te va tres bien.`;
      onPick(key);
    };
    (m.variants || []).forEach((v, i) => {
      const b = el("button", "wardrobe-item", grid);
      b.type = "button";
      b.dataset.key = v.key;
      b.title = v.label;
      if (v.key === current) b.classList.add("selected");
      const c = el("canvas", "", b);
      c.width = m.frameW; c.height = m.frameH;
      const ctx = c.getContext("2d");
      drawFrame(ctx, i, 0, 0, 0, 0);
      // Au survol, il marche sur place
      let raf = null;
      const walk = (t) => {
        ctx.clearRect(0, 0, c.width, c.height);
        const f = m.walkCycle[Math.floor(t / 125) % m.walkCycle.length];
        drawFrame(ctx, i, 0, f, 0, 0);
        raf = requestAnimationFrame(walk);
      };
      b.addEventListener("mouseenter", () => { label.textContent = v.label; if (!reduced) raf = requestAnimationFrame(walk); });
      b.addEventListener("mouseleave", () => {
        cancelAnimationFrame(raf);
        ctx.clearRect(0, 0, c.width, c.height);
        drawFrame(ctx, i, 0, 0, 0, 0);
      });
      b.addEventListener("click", (e) => { e.stopPropagation(); pick(v.key, v.label); });
    });
    const none = el("button", "wardrobe-item none", grid);
    none.type = "button";
    none.dataset.key = NONE;
    none.title = "Sans costume";
    none.textContent = "Sans";
    if (current === NONE) none.classList.add("selected");
    none.addEventListener("click", (e) => { e.stopPropagation(); pick(NONE, "Sans costume"); });
    const foot = el("div", "noel-pop-foot", pop);
    const help = el("a", "noel-link", foot);
    help.href = BASE + "readme/";
    help.target = "_blank";
    help.textContent = "Tous les secrets de HiSam";
    positionPop(pop, anchor, "above");
  }

  // Astuce discrete, une seule fois : au-dessus de son personnage
  function hintWardrobe(charEl) {
    if (!charEl || safeGet(HINT_KEY) || charEl.querySelector(".noel-hint")) return;
    const h = el("span", "noel-hint", charEl);
    h.textContent = "Psst... clique sur toi";
    setTimeout(() => h.remove(), 9000);
  }

  function positionPop(pop, anchor, where) {
    const place = () => {
      if (!pop.isConnected) return;
      const r = anchor.getBoundingClientRect();
      const pw = pop.offsetWidth, ph = pop.offsetHeight;
      let left = r.left + r.width / 2 - pw / 2;
      left = Math.max(8, Math.min(innerWidth - pw - 8, left));
      let top = where === "above" ? r.top - ph - 10 : r.bottom + 10;
      if (top < 8) top = r.bottom + 10;
      if (top + ph > innerHeight - 8) top = Math.max(8, r.top - ph - 10);
      pop.style.left = `${left}px`;
      pop.style.top = `${top}px`;
    };
    place();
    pop._place = place;
    pop.addEventListener("click", (e) => e.stopPropagation());
  }

  function closePopovers() {
    [adventPop, wardrobePop].forEach((p) => p && p.remove());
    adventPop = wardrobePop = null;
  }

  // ============================================================
  // Sons : clochettes, boite a musique
  // ============================================================
  let audioCtxGetter = null;
  function bellNote(ctx, out, freq, t, dur, vol) {
    [[1, 1], [2.76, 0.35], [5.4, 0.15]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq * mult, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (mult * 0.8));
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.05);
      o.onended = () => g.disconnect();
    });
  }

  function sleighBells(ctx, out, t, n) {
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.07 + Math.random() * 0.02;
      bellNote(ctx, out, 2200 + Math.random() * 900, tt, 0.25, 0.05);
    }
  }

  const NOTE = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880, B: 987.77, c: 1046.5 };
  const VIVE_LE_VENT = [
    ["E", 1], ["E", 1], ["E", 2], ["E", 1], ["E", 1], ["E", 2], ["E", 1], ["G", 1], ["C", 1.5], ["D", 0.5], ["E", 4],
    ["F", 1], ["F", 1], ["F", 1.5], ["F", 0.5], ["F", 1], ["E", 1], ["E", 1], ["E", 0.5], ["E", 0.5],
    ["E", 1], ["D", 1], ["D", 1], ["E", 1], ["D", 2], ["G", 2],
  ];

  function playSound(type) {
    if (!active || !audioCtxGetter) return false;
    let ctx;
    try { ctx = audioCtxGetter(); } catch { return false; }
    if (!ctx) return false;
    const out = ctx.createGain();
    out.connect(ctx.destination);
    const t = ctx.currentTime + 0.01;
    const done = (s) => setTimeout(() => out.disconnect(), s * 1000 + 300);
    if (type === "wizz" || type === "bells") {
      out.gain.value = type === "wizz" ? 1.2 : 0.9;
      sleighBells(ctx, out, t, type === "wizz" ? 12 : 8);
      bellNote(ctx, out, NOTE.G, t, 0.8, 0.08);
      done(1.4);
      return true;
    }
    if (type === "room") {
      out.gain.value = 1;
      [["E", 0], ["E", 0.14], ["E", 0.28]].forEach(([n, d]) => bellNote(ctx, out, NOTE[n], t + d, 0.6, 0.09));
      sleighBells(ctx, out, t + 0.3, 4);
      done(1.2);
      return true;
    }
    if (type === "chat") {
      out.gain.value = 1;
      bellNote(ctx, out, NOTE.E * 2, t, 0.5, 0.05);
      bellNote(ctx, out, NOTE.G * 2, t + 0.09, 0.6, 0.05);
      done(0.9);
      return true;
    }
    if (type === "online") {
      out.gain.value = 1;
      bellNote(ctx, out, NOTE.G, t, 0.5, 0.08);
      bellNote(ctx, out, NOTE.c, t + 0.12, 0.7, 0.08);
      done(1);
      return true;
    }
    if (type === "pof") {
      // Le "pof" de la neige : un souffle de bruit filtre
      const len = Math.floor(ctx.sampleRate * 0.18);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 900;
      out.gain.value = 0.35;
      src.connect(f); f.connect(out);
      src.start(t);
      src.onended = () => f.disconnect();
      done(0.3);
      return true;
    }
    if (type === "music") {
      out.gain.value = 1;
      let tt = t;
      const beat = 0.24;
      VIVE_LE_VENT.forEach(([n, d]) => {
        bellNote(ctx, out, NOTE[n] * 2, tt, 0.9, 0.06);
        tt += d * beat;
      });
      done(tt - t + 1);
      return true;
    }
    out.disconnect();
    return false;
  }

  // ============================================================
  // Easter eggs clavier
  // ============================================================
  let typed = "";
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konami = 0;
  const EMOTES = [
    ["hohoho", "Ho ho ho !"],
    ["joyeuxnoel", "Joyeux Noel !"],
    ["vivelevent", "♫ Vive le vent ♫"],
  ];

  // Renvoie le texte d'une bulle a publier, ou null
  function onKey(e) {
    const k = e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key;
    konami = k === KONAMI[konami] ? konami + 1 : k === KONAMI[0] ? 1 : 0;
    if (konami === KONAMI.length) {
      konami = 0;
      blizzard(12000);
      toast("Code Konami : tempete de neige !", 3000);
    }
    if (!/^[a-z]$/.test(k || "")) return null;
    typed = (typed + k).slice(-16);
    for (const [word, text] of EMOTES) {
      if (typed.endsWith(word)) {
        typed = "";
        if (word === "vivelevent") playSound("music");
        return text;
      }
    }
    return null;
  }

  // ============================================================
  // Favicon : un petit bonnet sur le "Hi"
  // ============================================================
  function faviconHat(ctx) {
    ctx.fillStyle = "#d9293b";
    ctx.beginPath();
    ctx.moveTo(6, 9); ctx.lineTo(20, 1); ctx.lineTo(26, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(5, 8, 22, 3);
    ctx.beginPath(); ctx.arc(21, 2, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  // ============================================================
  // Mise en place
  // ============================================================
  function mount() {
    const root = document.documentElement;
    root.classList.add("noel");
    if (isChristmasEve()) root.classList.add("noel-eve");
    const font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap";
    document.head.appendChild(font);

    buildBackdrop();
    setupSnow();

    // Guirlande lumineuse sous l'en-tete
    const header = document.querySelector("header");
    if (header) {
      const gar = el("div", "noel-garland", header);
      const fill = () => {
        gar.innerHTML = "";
        const n = Math.max(8, Math.floor(header.offsetWidth / 46));
        for (let i = 0; i < n; i++) {
          const b = el("span", "bulb", gar);
          b.style.setProperty("--i", String(i));
          b.style.left = `${((i + 0.5) / n) * 100}%`;
        }
      };
      fill();
      addEventListener("resize", fill);
      // Calendrier de l'Avent dans l'en-tete
      const right = header.querySelector(".header-right");
      if (right) {
        adventBtn = document.createElement("button");
        adventBtn.type = "button";
        adventBtn.className = "advent-btn";
        adventBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="6" width="12" height="9" fill="#d9293b"/><rect x="1" y="4" width="14" height="3" fill="#ef4b5c"/><rect x="7" y="4" width="2" height="11" fill="#f6c945"/><path d="M8 4 C5 0 3 3 6 4 M8 4 C11 0 13 3 10 4" stroke="#f6c945" stroke-width="1.4" fill="none"/></svg><span class="advent-label"></span>';
        adventBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleAdvent(adventBtn); });
        right.insertBefore(adventBtn, right.firstChild);
        updateAdventBtn();
        setInterval(updateAdventBtn, 60 * 1000);
      }
    }
    // Neige sur le login aussi
    document.addEventListener("click", closePopovers);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePopovers(); });
    addEventListener("resize", () => [adventPop, wardrobePop].forEach((p) => p && p._place && p._place()));
    document.addEventListener("pointerdown", onSleighClick, true);
    document.addEventListener("click", (e) => { if (onMoonPoint(e)) moonMagic(); });
    document.addEventListener("mousemove", onMoonHover, { passive: true });
    document.addEventListener("click", (e) => {
      if (Date.now() < swallowClickUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    if (isChristmasEve()) setTimeout(() => toast("Joyeux Noel a toute l'equipe !", 6000), 2500);
  }

  if (active) mount();

  global.Noel = {
    active,
    NONE,
    loadCostumes,
    meta,
    costumeKeyFor,
    costumeIndex,
    myCostume,
    setMyCostume,
    drawFrame,
    drawGlow,
    WALL_PX,
    decorateScene,
    tick,
    openWardrobe,
    hintWardrobe,
    closePopovers,
    snowSplash,
    snowHit,
    trail,
    bubble,
    note,
    playSound,
    setAudioContext(getter) { audioCtxGetter = getter; },
    onKey,
    faviconHat,
    toast,
    hash,
    sleighNow() { sleighForced = Date.now(); }, // pour les curieux, depuis la console
    moonMagic,
  };
})(window);
