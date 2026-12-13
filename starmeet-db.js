(async function () {
  const SUPABASE_URL = "https://zxaoiiwugsbreqmhueje.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_zYOQHXOLCA7G_QzsTNsTsg_DWzk26f2";

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function validateNick(raw) {
    const nick = (raw || "").trim();
    if (!nick) return { ok: false, msg: "Oyuncu Nickname alanı zorunludur." };
    if (nick.includes("@")) return { ok: false, msg: "Gizlilik gereği e-posta adresi Nickname olarak kullanılamaz." };
    if (nick.length < 3 || nick.length > 20) return { ok: false, msg: "Nickname 3 ile 20 karakter arasında olmalıdır." };
    if (!/^[a-zA-Z0-9çğıöşüÇĞİÖŞÜ._-]+$/.test(nick)) {
      return { ok: false, msg: "Nickname yalnızca harf, rakam, nokta (.), alt tire (_) veya tire (-) içerebilir." };
    }
    return { ok: true, nick };
  }

  function safeNick(raw) {
    const s = String(raw || "Oyuncu").trim();
    return s.includes("@") ? "GizliOyuncu" : s;
  }

  const PRESET_AVATARS = [
    { id: "preset:commander", name: "Komutan", bg: "#0284c7", fg: "#e0f2fe", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm0 4.5l3.5 3.5-3.5 3.5-3.5-3.5L12 6.5z"/></svg>' },
    { id: "preset:ghost", name: "Hayalet", bg: "#4f46e5", fg: "#e0e7ff", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a8 8 0 00-8 8v9l3-2 2.5 2L12 17l2.5 2L17 17l3 2v-9a8 8 0 00-8-8zm-2.5 9a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm5 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"/></svg>' },
    { id: "preset:mech", name: "Zırhlı Mech", bg: "#0d9488", fg: "#ccfbf1", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10l2 5v8l-3 5H8l-3-5V8l2-5zm2 6v3h6V9H9zm1 6v2h4v-2h-4z"/></svg>' },
    { id: "preset:sniper", name: "Nişancı", bg: "#dc2626", fg: "#fee2e2", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2v3a7 7 0 017 7h3v2h-3a7 7 0 01-7 7v3h-2v-3a7 7 0 01-7-7H0v-2h3a7 7 0 017-7V2h2zm0 7a3 3 0 100 6 3 3 0 000-6z"/></svg>' },
    { id: "preset:plasma", name: "Plazma", bg: "#9333ea", fg: "#f3e8ff", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>' },
    { id: "preset:hunter", name: "Avcı", bg: "#d97706", fg: "#fef3c7", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3L2 19h20L12 3zm0 5.5L17.5 17h-11L12 8.5z"/></svg>' },
    { id: "preset:nova", name: "Süpernova", bg: "#db2777", fg: "#fce7f3", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>' },
    { id: "preset:ace", name: "Yıldız Pilot", bg: "#059669", fg: "#d1fae5", svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>' }
  ];

  function getPresetById(id) {
    return PRESET_AVATARS.find((p) => p.id === id) || PRESET_AVATARS[0];
  }

  function renderAvatarHtml(avatarVal, nick, size = 20) {
    const val = String(avatarVal || "").trim();
    const s = `${size}px`;
    const baseStyle = `width:${s};height:${s};border-radius:50%;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid rgba(255,255,255,0.18);vertical-align:middle;`;
    if (val.startsWith("http://") || val.startsWith("https://")) {
      return `<span style="${baseStyle}background:#0f172a;"><img src="${val}" alt="" style="width:100%;height:100%;object-fit:cover;" /></span>`;
    }
    const preset = getPresetById(val || "preset:commander");
    const iconSize = Math.max(12, Math.round(size * 0.65));
    return `<span style="${baseStyle}background:${preset.bg};color:${preset.fg};" title="${preset.name}"><span style="width:${iconSize}px;height:${iconSize}px;display:inline-flex;">${preset.svg}</span></span>`;
  }

  function resizeImageToSquareBlob(file, maxSize = 128) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = maxSize;
          canvas.height = maxSize;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, maxSize, maxSize);
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Görsel işlenemedi"));
          }, "image/webp", 0.86);
        };
        img.onerror = () => reject(new Error("Geçersiz görsel dosyası"));
        img.src = ev.target.result;
      };
      reader.onerror = () => reject(new Error("Dosya okunamadı"));
      reader.readAsDataURL(file);
    });
  }

  const COMMANDS = [
    { cmd: "/join #oda", desc: "Kanala katıl veya yeni oda kur" },
    { cmd: "/part", desc: "Mevcut odadan ayrıl (#starcraft kanalına dön)" },
    { cmd: "/msg ", desc: "Oyuncuya özel mesaj gönder (/msg Nick mesaj)" },
    { cmd: "/me ", desc: "Eylem mesajı gönder (/me kahvesini yudumlar)" },
    { cmd: "/away ", desc: "Uzakta durumuna geç (/away Yemek molası)" },
    { cmd: "/back", desc: "Tekrar Müsait durumuna dön" },
    { cmd: "/nick ", desc: "Görünen takma adı değiştir" },
    { cmd: "/topic ", desc: "Kanal konusunu güncelle" },
    { cmd: "/whois ", desc: "Oyuncunun durum bilgisini göster" },
    { cmd: "/clear", desc: "Sohbet ekranını temizle" },
    { cmd: "/help", desc: "Tüm mIRC komutlarını listele" }
  ];

  const style = document.createElement("style");
  style.textContent = `
    #sm-auth-overlay { position:fixed; inset:0; background:rgba(7,11,20,0.96); z-index:99999; display:flex; align-items:center; justify-content:center; font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-auth-card { width:380px; max-width:94vw; background:#0f172a; border:1px solid #1e293b; border-radius:14px; padding:24px; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    .sm-auth-card h2 { margin:0 0 6px; font-size:20px; color:#38bdf8; }
    .sm-auth-card p { margin:0 0 16px; font-size:13px; color:#94a3b8; line-height:1.45; }
    .sm-lbl { display:block; font-size:11.5px; font-weight:600; color:#cbd5e1; margin-bottom:4px; }
    .sm-input { width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:12px; border-radius:8px; border:1px solid #334155; background:#070b14; color:#f8fafc; font-size:14px; }
    .sm-btn-row { display:flex; gap:8px; margin-top:6px; }
    .sm-btn { flex:1; padding:10px; border:none; border-radius:8px; font-weight:600; cursor:pointer; font-size:13px; }
    .sm-btn-primary { background:#0284c7; color:#fff; }
    .sm-btn-secondary { background:#1e293b; color:#cbd5e1; }
    #sm-chat-toggle { position:fixed; right:18px; bottom:18px; z-index:9990; background:#0f172a; color:#38bdf8; border:1px solid #0284c7; padding:10px 16px; border-radius:10px; font-weight:600; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,0.45); display:flex; align-items:center; gap:8px; }
    .sm-badge-dot { width:8px; height:8px; border-radius:50%; background:#f59e0b; display:none; }
    #sm-irc-drawer { position:fixed; right:18px; bottom:66px; width:560px; max-width:95vw; height:540px; background:#0b1120; border:1px solid #1e293b; border-radius:12px; z-index:9991; display:none; flex-direction:column; box-shadow:0 16px 40px rgba(0,0,0,0.65); font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-irc-head { padding:10px 12px; background:#0f172a; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:6px; border-radius:12px 12px 0 0; }
    .sm-irc-tabs { display:flex; gap:5px; padding:6px 10px; background:#080d19; border-bottom:1px solid #1e293b; overflow-x:auto; }
    .sm-tab { background:#1e293b; color:#94a3b8; border:none; border-radius:6px; padding:4px 9px; font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:5px; white-space:nowrap; }
    .sm-tab.active { background:#0284c7; color:#fff; }
    .sm-tab-unread { width:7px; height:7px; border-radius:50%; background:#f59e0b; }
    .sm-irc-topic { padding:5px 12px; font-size:11px; color:#94a3b8; background:#070b14; border-bottom:1px solid #1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sm-irc-body { flex:1; display:flex; min-height:0; }
    .sm-irc-main { flex:1; display:flex; flex-direction:column; min-width:0; }
    #sm-irc-logs { flex:1; overflow-y:auto; padding:10px 12px; font-size:13px; display:flex; flex-direction:column; gap:7px; }
    #sm-typing-bar { height:18px; padding:0 12px; font-size:11px; color:#38bdf8; font-style:italic; }
    .sm-irc-users { width:162px; background:#070b14; border-left:1px solid #1e293b; padding:8px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; }
    .sm-users-title { font-size:10.5px; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:3px; }
    .sm-user-item { display:flex; align-items:center; gap:7px; padding:5px 6px; border-radius:7px; cursor:pointer; font-size:12px; color:#e2e8f0; }
    .sm-user-item:hover { background:#1e293b; }
    .sm-st-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .sm-st-online { background:#10b981; }
    .sm-st-away { background:#f59e0b; }
    .sm-st-busy { background:#ef4444; }
    .sm-msg-line { line-height:1.45; word-break:break-word; display:flex; align-items:center; flex-wrap:wrap; gap:5px; }
    .sm-msg-time { color:#64748b; font-size:11px; }
    .sm-msg-nick { color:#38bdf8; font-weight:600; cursor:pointer; }
    .sm-msg-action { color:#f59e0b; font-style:italic; }
    .sm-msg-sys { color:#10b981; font-size:12px; }
    .sm-irc-foot { position:relative; padding:8px; border-top:1px solid #1e293b; display:flex; gap:6px; background:#0f172a; border-radius:0 0 12px 12px; }
    #sm-irc-input { flex:1; padding:8px 10px; border-radius:7px; border:1px solid #334155; background:#070b14; color:#fff; font-size:13px; }
    #sm-cmd-popup { position:absolute; bottom:50px; left:8px; right:8px; background:#0f172a; border:1px solid #38bdf8; border-radius:8px; display:none; flex-direction:column; max-height:190px; overflow-y:auto; z-index:9995; box-shadow:0 10px 25px rgba(0,0,0,0.7); }
    .sm-cmd-opt { padding:7px 10px; display:flex; justify-content:space-between; font-size:12px; cursor:pointer; border-bottom:1px solid #1e293b; }
    .sm-cmd-opt:hover { background:#1e293b; }
    #sm-profile-modal { position:fixed; inset:0; background:rgba(7,11,20,0.88); z-index:100000; display:none; align-items:center; justify-content:center; font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-av-grid { display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin:10px 0 14px; }
    .sm-av-opt { background:#070b14; border:2px solid #1e293b; border-radius:10px; padding:8px 4px; display:flex; flex-direction:column; align-items:center; gap:5px; cursor:pointer; font-size:11px; color:#cbd5e1; }
    .sm-av-opt:hover { border-color:#38bdf8; }
    .sm-av-opt.selected { border-color:#38bdf8; background:#0c233a; color:#fff; font-weight:600; }
  `;
  document.head.appendChild(style);

  const authOverlay = document.createElement("div");
  authOverlay.id = "sm-auth-overlay";
  authOverlay.innerHTML = `
    <div class="sm-auth-card">
      <h2 id="sm-auth-title">StarMeet Giriş</h2>
      <p id="sm-auth-desc">E-posta adresiniz gizli tutulur; odalarda ve sohbetlerde yalnızca seçtiğiniz Nickname ve ikon görünür.</p>
      <label class="sm-lbl" for="sm-nick-in">Oyuncu Nickname <span style="color:#38bdf8;">(Zorunlu)</span></label>
      <input id="sm-nick-in" class="sm-input" type="text" maxlength="20" placeholder="Örn: RushNRoLL" />
      <div id="sm-cred-fields">
        <label class="sm-lbl" for="sm-email-in">E-posta Adresi (Gizli)</label>
        <input id="sm-email-in" class="sm-input" type="email" placeholder="ornek@mail.com" />
        <label class="sm-lbl" for="sm-pass-in">Şifre</label>
        <input id="sm-pass-in" class="sm-input" type="password" placeholder="En az 6 karakter" />
      </div>
      <div id="sm-auth-err" style="color:#f87171;font-size:12px;min-height:18px;margin-bottom:4px;"></div>
      <div id="sm-auth-btns" class="sm-btn-row">
        <button id="sm-login-btn" class="sm-btn sm-btn-primary">Giriş Yap</button>
        <button id="sm-signup-btn" class="sm-btn sm-btn-secondary">Kayıt Ol</button>
      </div>
      <button id="sm-save-nick-btn" class="sm-btn sm-btn-primary" style="display:none;width:100%;">Nickname Kaydet ve Devam Et</button>
    </div>
  `;
  document.body.appendChild(authOverlay);

  const profileModal = document.createElement("div");
  profileModal.id = "sm-profile-modal";
  profileModal.innerHTML = `
    <div class="sm-auth-card">
      <h2>Oyuncu Profili & İkon</h2>
      <p>Takma adını değiştir, hazır karakter armalarından birini seç veya kendi fotoğrafını yükle.</p>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;background:#070b14;padding:10px;border-radius:10px;border:1px solid #1e293b;">
        <div id="sm-prof-preview"></div>
        <div style="flex:1;min-width:0;">
          <div id="sm-prof-preview-name" style="font-weight:700;color:#fff;font-size:14px;"></div>
          <button id="sm-upload-av-btn" type="button" style="margin-top:5px;background:#1e293b;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:4px 9px;font-size:11.5px;font-weight:600;cursor:pointer;">Fotoğraf Yükle (JPG/PNG/WebP)</button>
          <input id="sm-av-file-in" type="file" accept="image/*" style="display:none;" />
        </div>
      </div>
      <label class="sm-lbl">Hazır Karakter Armaları</label>
      <div id="sm-av-grid" class="sm-av-grid"></div>
      <label class="sm-lbl" for="sm-new-nick-in">Oyuncu Nickname</label>
      <input id="sm-new-nick-in" class="sm-input" type="text" maxlength="20" placeholder="Yeni Nickname" />
      <div id="sm-new-nick-err" style="color:#f87171;font-size:12px;min-height:18px;margin-bottom:6px;"></div>
      <div class="sm-btn-row">
        <button id="sm-cancel-nick-btn" class="sm-btn sm-btn-secondary">İptal</button>
        <button id="sm-apply-nick-btn" class="sm-btn sm-btn-primary">Profili Kaydet</button>
      </div>
    </div>
  `;
  document.body.appendChild(profileModal);

  const toggleBtn = document.createElement("button");
  toggleBtn.id = "sm-chat-toggle";
  toggleBtn.innerHTML = `<span># Kanallar & Sohbet</span><span id="sm-unread-badge" class="sm-badge-dot"></span>`;
  document.body.appendChild(toggleBtn);

  const drawer = document.createElement("div");
  drawer.id = "sm-irc-drawer";
  drawer.innerHTML = `
    <div class="sm-irc-head">
      <div style="display:flex;align-items:center;gap:6px;">
        <select id="sm-room-select" style="background:#070b14;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-weight:600;"></select>
        <select id="sm-status-select" style="background:#070b14;color:#10b981;border:1px solid #334155;border-radius:6px;padding:4px 6px;font-size:11.5px;">
          <option value="online">Müsait</option>
          <option value="away">Uzakta</option>
          <option value="busy">Oyunda</option>
        </select>
      </div>
      <div style="display:flex;gap:5px;">
        <button id="sm-change-nick-btn" title="İkon ve Nickname Ayarları" style="background:#1e293b;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:5px;"><span id="sm-head-av"></span><span>Profil & İkon</span></button>
        <button id="sm-new-room-btn" style="background:#1e293b;color:#e2e8f0;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:11.5px;">+ Oda</button>
        <button id="sm-close-drawer-btn" title="Sohbeti Kapat" style="background:#1e293b;color:#cbd5e1;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;font-weight:600;">✕</button></div>
    </div>
    <div id="sm-irc-tabs" class="sm-irc-tabs"></div>
    <div id="sm-irc-topic" class="sm-irc-topic">Kanal yükleniyor...</div>
    <div class="sm-irc-body">
      <div class="sm-irc-main">
        <div id="sm-irc-logs"></div>
        <div id="sm-typing-bar"></div>
      </div>
      <div class="sm-irc-users">
        <div id="sm-users-count" class="sm-users-title">Çevrimiçi (0)</div>
        <div id="sm-users-list"></div>
      </div>
    </div>
    <div class="sm-irc-foot">
      <div id="sm-cmd-popup"></div>
      <input id="sm-file-in" type="file" style="display:none;" />
      <button id="sm-file-btn" title="Dosya Gönder (Link)" style="background:#1e293b;color:#38bdf8;border:none;border-radius:7px;padding:0 10px;cursor:pointer;font-weight:600;">Dosya</button>
      <input id="sm-irc-input" type="text" placeholder="Mesaj yaz veya / komutlarını kullan..." />
      <button id="sm-send-btn" style="background:#0284c7;color:#fff;border:none;border-radius:7px;padding:0 12px;cursor:pointer;font-weight:600;">Gönder</button>
    </div>
  `;
  document.body.appendChild(drawer);

  if (!window.supabase) {
    try { await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"); }
    catch (_) { await loadScript("https://unpkg.com/@supabase/supabase-js@2"); }
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let currentUser = null;
  let currentNick = "";
  let currentAvatar = "preset:commander";
  let draftAvatar = "preset:commander";
  let userStatus = "online";
  let statusNote = "";
  let activeChannel = "#starcraft";
  let activeDbRoom = "#starcraft";
  let oldestLoadedTime = null;
  let roomSub = null;
  let lobbySub = null;
  let isDrawerOpen = false;
  let onlineUsers = {};
  const avatarCache = new Map();
  const openQueries = new Map();
  const typingUsers = new Map();
  let lastTypingSent = 0;

  const logsEl = document.getElementById("sm-irc-logs");
  const typingBar = document.getElementById("sm-typing-bar");
  const cmdPopup = document.getElementById("sm-cmd-popup");
  const ircInput = document.getElementById("sm-irc-input");

  function getDmRoomKey(uid1, uid2) {
    return "dm:" + [uid1, uid2].sort().join("_");
  }

  function refreshHeaderAvatar() {
    const el = document.getElementById("sm-head-av");
    if (el) el.innerHTML = renderAvatarHtml(currentAvatar, currentNick, 16);
  }

  function syncMainRoomNick(nick) {
    const mainNameInput = document.querySelector('input[placeholder*="Ad"], input[id*="name" i]');
    if (mainNameInput) {
      mainNameInput.value = nick;
      mainNameInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function renderTabs() {
    const tabsEl = document.getElementById("sm-irc-tabs");
    tabsEl.innerHTML = "";
    const chTab = document.createElement("button");
    chTab.className = "sm-tab" + (!activeChannel.startsWith("@") ? " active" : "");
    chTab.textContent = activeChannel.startsWith("@") ? activeDbRoom : activeChannel;
    chTab.onclick = () => switchChannel(activeDbRoom);
    tabsEl.appendChild(chTab);

    openQueries.forEach((qInfo) => {
      const tab = document.createElement("button");
      const label = "@" + safeNick(qInfo.nick);
      tab.className = "sm-tab" + (activeChannel === label ? " active" : "");
      tab.innerHTML = `<span>${label}</span>${qInfo.unread ? '<span class="sm-tab-unread"></span>' : ""}`;
      tab.onclick = () => openPrivateQuery(qInfo.userId, safeNick(qInfo.nick));
      tabsEl.appendChild(tab);
    });
  }

  function renderOnlineUsers() {
    const listEl = document.getElementById("sm-users-list");
    const countEl = document.getElementById("sm-users-count");
    const entries = Object.values(onlineUsers);
    countEl.textContent = `Çevrimiçi (${entries.length})`;
    listEl.innerHTML = "";
    entries.forEach((u) => {
      const displayNick = safeNick(u.nick);
      const av = u.avatar || avatarCache.get(displayNick.toLowerCase()) || "preset:commander";
      avatarCache.set(displayNick.toLowerCase(), av);
      const row = document.createElement("div");
      row.className = "sm-user-item";
      const stClass = u.status === "away" ? "sm-st-away" : (u.status === "busy" ? "sm-st-busy" : "sm-st-online");
      row.title = u.note ? `${displayNick} (${u.note}) - Özel mesaj için tıkla` : `${displayNick} - Özel mesaj için tıkla`;
      row.innerHTML = `<span class="sm-st-dot ${stClass}"></span>${renderAvatarHtml(av, displayNick, 20)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${displayNick}</span>`;
      row.onclick = () => {
        if (u.userId !== currentUser.id) openPrivateQuery(u.userId, displayNick);
      };
      listEl.appendChild(row);
    });
  }

  let typingTimer = null;
  function updateTypingDisplay() {
    const now = Date.now();
    const activeTypers = [];
    typingUsers.forEach((exp, nick) => {
      if (exp > now) activeTypers.push(safeNick(nick));
      else typingUsers.delete(nick);
    });
    const nextText = activeTypers.length > 0 ? `${activeTypers.join(", ")} yazıyor...` : "";
    if (typingBar.textContent !== nextText) typingBar.textContent = nextText;
    if (typingUsers.size > 0) {
      if (!typingTimer) typingTimer = setInterval(updateTypingDisplay, 1000);
    } else if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
  }

  function resolveUserAvatar(username) {
    const clean = safeNick(username).toLowerCase();
    if (clean === safeNick(currentNick).toLowerCase()) return currentAvatar;
    return avatarCache.get(clean) || "preset:commander";
  }

  function appendLine(msg, prepend = false) {
    const div = document.createElement("div");
    div.className = "sm-msg-line";
    const t = new Date(msg.created_at || Date.now()).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    const sender = safeNick(msg.username);
    const avHtml = renderAvatarHtml(resolveUserAvatar(sender), sender, 18);

    if (msg.msg_type === "system") {
      div.className += " sm-msg-sys";
      div.textContent = `[${t}] * ${msg.content}`;
    } else if (msg.msg_type === "action") {
      div.className += " sm-msg-action";
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span>${avHtml}<span>* ${sender} ${msg.content}</span>`;
    } else if (msg.msg_type === "file" && msg.file_url) {
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span>${avHtml}<span class="sm-msg-nick">&lt;${sender}&gt;</span><a href="${msg.file_url}" target="_blank" style="color:#38bdf8;text-decoration:underline;">${msg.content}</a>`;
    } else {
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span>${avHtml}<span class="sm-msg-nick">&lt;${sender}&gt;</span><span></span>`;
      div.lastChild.textContent = msg.content;
    }
    if (prepend) logsEl.prepend(div);
    else {
      logsEl.appendChild(div);
      logsEl.scrollTop = logsEl.scrollHeight;
    }
  }

  async function loadRooms() {
    const { data } = await sb.from("rooms").select("*").order("name");
    const sel = document.getElementById("sm-room-select");
    sel.innerHTML = "";
    (data || []).forEach((r) => {
      if (r.name.startsWith("dm:")) return;
      const opt = document.createElement("option");
      opt.value = r.name;
      opt.textContent = r.name;
      if (r.name === activeDbRoom) opt.selected = true;
      sel.appendChild(opt);
    });
    if (!activeChannel.startsWith("@")) {
      const active = (data || []).find((r) => r.name === activeDbRoom);
      document.getElementById("sm-irc-topic").textContent = active ? active.topic : activeDbRoom;
    }
  }

  async function loadThreeDayWindow(dbTarget, beforeIso = null) {
    const endDate = beforeIso ? new Date(beforeIso) : new Date();
    const startDate = new Date(endDate.getTime() - 3 * 24 * 60 * 60 * 1000);
    const { data } = await sb
      .from("messages")
      .select("*")
      .eq("room_name", dbTarget)
      .gte("created_at", startDate.toISOString())
      .lt("created_at", endDate.toISOString())
      .order("created_at", { ascending: false })
      .limit(100);

    if (!data || data.length === 0) return;
    oldestLoadedTime = data[data.length - 1].created_at;
    if (!beforeIso) {
      logsEl.innerHTML = "";
      data.reverse().forEach((m) => appendLine(m, false));
    } else {
      const prevHeight = logsEl.scrollHeight;
      data.forEach((m) => appendLine(m, true));
      logsEl.scrollTop = logsEl.scrollHeight - prevHeight;
    }
  }

  function subscribeMessages(dbTarget) {
    if (roomSub) sb.removeChannel(roomSub);
    roomSub = sb
      .channel("msgs-" + dbTarget)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: "room_name=eq." + dbTarget },
        (payload) => appendLine(payload.new, false)
      )
      .subscribe();
  }

  
  let bgPresenceSub = null;
  async function ensureBackgroundPresence() {
    if (!currentUser || !currentNick) return;
    if (bgPresenceSub) {
      try {
        await bgPresenceSub.track({
          userId: currentUser.id,
          nick: safeNick(currentNick),
          avatar: currentAvatar,
          status: userStatus,
          note: statusNote
        });
      } catch (_) {}
      return;
    }
    bgPresenceSub = sb.channel("starmeet-global-presence", {
      config: { presence: { key: currentUser.id } }
    });
    bgPresenceSub
      .on("presence", { event: "sync" }, () => {
        const state = bgPresenceSub.presenceState();
        const nextUsers = {};
        Object.keys(state).forEach((uid) => {
          const latest = state[uid][state[uid].length - 1];
          if (latest) {
            const cleanN = safeNick(latest.nick);
            const av = latest.avatar || "preset:commander";
            avatarCache.set(cleanN.toLowerCase(), av);
            nextUsers[uid] = { ...latest, nick: cleanN, avatar: av };
          }
        });
        onlineUsers = nextUsers;
        if (isDrawerOpen) renderOnlineUsers();
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (isDrawerOpen && payload && payload.userId !== currentUser.id && payload.channel === activeChannel) {
          typingUsers.set(safeNick(payload.nick), Date.now() + 3000);
          updateTypingDisplay();
        }
      })
      .on("broadcast", { event: "pm_notify" }, ({ payload }) => {
        if (payload && payload.toUserId === currentUser.id) {
          const cleanFrom = safeNick(payload.fromNick);
          const key = cleanFrom.toLowerCase();
          const isViewing = isDrawerOpen && activeChannel === "@" + cleanFrom;
          openQueries.set(key, { userId: payload.fromUserId, nick: cleanFrom, unread: !isViewing });
          renderTabs();
          if (!isDrawerOpen) document.getElementById("sm-unread-badge").style.display = "inline-block";
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await bgPresenceSub.track({
            userId: currentUser.id,
            nick: safeNick(currentNick),
            avatar: currentAvatar,
            status: userStatus,
            note: statusNote
          });
        }
      });
  }
  
  async function setupLobbyPresence() {
    if (lobbySub) sb.removeChannel(lobbySub);
    lobbySub = sb.channel("starmeet-global-presence", {
      config: { presence: { key: currentUser.id } }
    });

    lobbySub
      .on("presence", { event: "sync" }, () => {
        const state = lobbySub.presenceState();
        const nextUsers = {};
        Object.keys(state).forEach((uid) => {
          const latest = state[uid][state[uid].length - 1];
          if (latest) {
            const cleanN = safeNick(latest.nick);
            const av = latest.avatar || "preset:commander";
            avatarCache.set(cleanN.toLowerCase(), av);
            nextUsers[uid] = { ...latest, nick: cleanN, avatar: av };
          }
        });
        onlineUsers = nextUsers;
        renderOnlineUsers();
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload && payload.userId !== currentUser.id && payload.channel === activeChannel) {
          typingUsers.set(safeNick(payload.nick), Date.now() + 3000);
          updateTypingDisplay();
        }
      })
      .on("broadcast", { event: "pm_notify" }, ({ payload }) => {
        if (payload && payload.toUserId === currentUser.id) {
          const cleanFrom = safeNick(payload.fromNick);
          const key = cleanFrom.toLowerCase();
          const isViewing = isDrawerOpen && activeChannel === "@" + cleanFrom;
          openQueries.set(key, { userId: payload.fromUserId, nick: cleanFrom, unread: !isViewing });
          renderTabs();
          if (!isDrawerOpen) document.getElementById("sm-unread-badge").style.display = "inline-block";
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await lobbySub.track({
            userId: currentUser.id,
            nick: safeNick(currentNick),
            avatar: currentAvatar,
            status: userStatus,
            note: statusNote
          });
        }
      });
  }

  async function switchChannel(roomName) {
    const clean = roomName.startsWith("#") ? roomName.toLowerCase() : "#" + roomName.toLowerCase();
    activeDbRoom = clean;
    activeChannel = clean;
    await sb.from("rooms").upsert({ name: clean, created_by: currentUser.id }, { onConflict: "name", ignoreDuplicates: true });
    oldestLoadedTime = null;
    logsEl.innerHTML = "";
    renderTabs();
    await loadRooms();
    await loadThreeDayWindow(clean, null);
    subscribeMessages(clean);
    appendLine({ msg_type: "system", content: `${clean} kanalına katıldınız (Son 3 günlük geçmiş yüklendi)` });
  }

  async function openPrivateQuery(targetUserId, targetNick) {
    const cleanTarget = safeNick(targetNick);
    const dmKey = getDmRoomKey(currentUser.id, targetUserId);
    activeChannel = "@" + cleanTarget;
    openQueries.set(cleanTarget.toLowerCase(), { userId: targetUserId, nick: cleanTarget, unread: false });
    renderTabs();
    document.getElementById("sm-irc-topic").textContent = `${cleanTarget} ile Birebir Özel Sohbet (Query)`;
    oldestLoadedTime = null;
    logsEl.innerHTML = "";
    await loadThreeDayWindow(dmKey, null);
    subscribeMessages(dmKey);
    appendLine({ msg_type: "system", content: `${cleanTarget} ile özel sohbet penceresi açıldı.` });
  }

  logsEl.addEventListener("scroll", () => {
    if (logsEl.scrollTop === 0 && oldestLoadedTime) {
      const dbTarget = activeChannel.startsWith("@")
        ? getDmRoomKey(currentUser.id, openQueries.get(activeChannel.slice(1).toLowerCase()).userId)
        : activeDbRoom;
      loadThreeDayWindow(dbTarget, oldestLoadedTime);
    }
  });

  toggleBtn.onclick = async () => {
    isDrawerOpen = !isDrawerOpen;
    drawer.style.display = isDrawerOpen ? "flex" : "none";
    document.getElementById("sm-unread-badge").style.display = "none";
    if (isDrawerOpen && currentUser && currentNick) {
      await ensureBackgroundPresence();
      renderOnlineUsers();
      await switchChannel(activeDbRoom);
    } else {
      logsEl.innerHTML = "";
      typingUsers.clear();
      if (roomSub) { sb.removeChannel(roomSub); roomSub = null; }
    }
  };

  document.getElementById("sm-room-select").onchange = (e) => switchChannel(e.target.value);
  document.getElementById("sm-new-room-btn").onclick = () => {
    const r = prompt("Yeni kanal adı (Örn: #taktik):");
    if (r && r.trim()) switchChannel(r.trim());
  };

  document.getElementById("sm-status-select").onchange = async (e) => {
    userStatus = e.target.value;
    if (userStatus !== "away") statusNote = "";
    await ensureBackgroundPresence();
  };

  async function saveUniqueProfile(userId, desiredNick, desiredAvatar) {
    const check = validateNick(desiredNick);
    if (!check.ok) return check;
    try {
      const { data: taken } = await sb
        .from("profiles")
        .select("id")
        .ilike("username", check.nick)
        .neq("id", userId)
        .maybeSingle();
      if (taken) {
        return { ok: false, msg: "Bu Nickname başka bir oyuncu tarafından kullanılıyor." };
      }
    } catch (_) {}

    const finalAv = desiredAvatar || currentAvatar || "preset:commander";
    const { error: authErr } = await sb.auth.updateUser({ data: { username: check.nick, avatar_url: finalAv } });
    if (authErr) return { ok: false, msg: authErr.message };

    try {
      await sb.from("profiles").upsert({ id: userId, username: check.nick });
    } catch (_) {}

    return { ok: true, nick: check.nick, avatar: finalAv };
  }

  function renderProfileModalState() {
    const previewEl = document.getElementById("sm-prof-preview");
    const nameEl = document.getElementById("sm-prof-preview-name");
    const gridEl = document.getElementById("sm-av-grid");
    const nickVal = document.getElementById("sm-new-nick-in").value.trim() || currentNick;
    previewEl.innerHTML = renderAvatarHtml(draftAvatar, nickVal, 44);
    nameEl.textContent = nickVal;
    gridEl.innerHTML = "";
    PRESET_AVATARS.forEach((item) => {
      const card = document.createElement("div");
      card.className = "sm-av-opt" + (draftAvatar === item.id ? " selected" : "");
      card.innerHTML = `${renderAvatarHtml(item.id, item.name, 28)}<span>${item.name}</span>`;
      card.onclick = () => {
        draftAvatar = item.id;
        renderProfileModalState();
      };
      gridEl.appendChild(card);
    });
  }

  document.getElementById("sm-change-nick-btn").onclick = () => {
    draftAvatar = currentAvatar;
    document.getElementById("sm-new-nick-in").value = currentNick;
    document.getElementById("sm-new-nick-err").textContent = "";
    renderProfileModalState();
    profileModal.style.display = "flex";
  };

  document.getElementById("sm-new-nick-in").oninput = renderProfileModalState;
  document.getElementById("sm-cancel-nick-btn").onclick = () => {
    profileModal.style.display = "none";
  };

  document.getElementById("sm-upload-av-btn").onclick = () => document.getElementById("sm-av-file-in").click();
  document.getElementById("sm-av-file-in").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file || !currentUser) return;
    const errEl = document.getElementById("sm-new-nick-err");
    errEl.style.color = "#38bdf8";
    errEl.textContent = "Fotoğraf hazırlanıyor ve yükleniyor...";
    try {
      const webpBlob = await resizeImageToSquareBlob(file, 128);
      const path = `avatars/${currentUser.id}_${Date.now()}.webp`;
      const { error } = await sb.storage.from("starmeet-files").upload(path, webpBlob, {
        contentType: "image/webp",
        upsert: true
      });
      if (error) throw error;
      const { data: pub } = sb.storage.from("starmeet-files").getPublicUrl(path);
      draftAvatar = pub.publicUrl;
      errEl.textContent = "";
      renderProfileModalState();
    } catch (err) {
      errEl.style.color = "#f87171";
      errEl.textContent = "Yükleme hatası: " + err.message;
    }
    e.target.value = "";
  };

  document.getElementById("sm-apply-nick-btn").onclick = async () => {
    const errEl = document.getElementById("sm-new-nick-err");
    errEl.style.color = "#f87171";
    const res = await saveUniqueProfile(currentUser.id, document.getElementById("sm-new-nick-in").value, draftAvatar);
    if (!res.ok) {
      errEl.textContent = res.msg;
      return;
    }
    currentNick = res.nick;
    currentAvatar = res.avatar;
    avatarCache.set(currentNick.toLowerCase(), currentAvatar);
    refreshHeaderAvatar();
    syncMainRoomNick(currentNick);
    if (lobbySub) {
      await lobbySub.track({ userId: currentUser.id, nick: currentNick, avatar: currentAvatar, status: userStatus, note: statusNote });
    }
    renderOnlineUsers();
    if (isDrawerOpen) {
      appendLine({ msg_type: "system", content: `Profiliniz (${currentNick}) ve ikonunuz güncellendi.` });
    }
    profileModal.style.display = "none";
  };

  ircInput.addEventListener("input", () => {
    const val = ircInput.value;
    if (val.startsWith("/") && !val.includes(" ")) {
      const matches = COMMANDS.filter((c) => c.cmd.startsWith(val.toLowerCase()));
      if (matches.length > 0) {
        cmdPopup.innerHTML = "";
        matches.forEach((m) => {
          const row = document.createElement("div");
          row.className = "sm-cmd-opt";
          row.innerHTML = `<strong style="color:#38bdf8;">${m.cmd}</strong><span style="color:#94a3b8;">${m.desc}</span>`;
          row.onclick = () => {
            ircInput.value = m.cmd;
            cmdPopup.style.display = "none";
            ircInput.focus();
          };
          cmdPopup.appendChild(row);
        });
        cmdPopup.style.display = "flex";
      } else {
        cmdPopup.style.display = "none";
      }
    } else {
      cmdPopup.style.display = "none";
    }

    if (val.trim() && !val.startsWith("/") && lobbySub && Date.now() - lastTypingSent > 2000) {
      lastTypingSent = Date.now();
      lobbySub.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: currentUser.id, nick: safeNick(currentNick), channel: activeChannel }
      });
    }
  });

  async function handleSend() {
    const text = ircInput.value.trim();
    cmdPopup.style.display = "none";
    if (!text || !currentUser) return;
    ircInput.value = "";

    if (text === "/help") {
      COMMANDS.forEach((c) => appendLine({ msg_type: "system", content: `${c.cmd} -> ${c.desc}` }));
      return;
    }
    if (text === "/clear") {
      logsEl.innerHTML = "";
      return;
    }
    if (text === "/part") {
      await switchChannel("#starcraft");
      return;
    }
    if (text.startsWith("/join ")) {
      const target = text.slice(6).trim();
      if (target) await switchChannel(target);
      return;
    }
    if (text.startsWith("/away")) {
      userStatus = "away";
      statusNote = text.slice(5).trim() || "Uzakta";
      document.getElementById("sm-status-select").value = "away";
      if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: safeNick(currentNick), avatar: currentAvatar, status: "away", note: statusNote });
      appendLine({ msg_type: "system", content: `Uzakta durumuna geçtiniz (${statusNote}).` });
      return;
    }
    if (text === "/back") {
      userStatus = "online";
      statusNote = "";
      document.getElementById("sm-status-select").value = "online";
      if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: safeNick(currentNick), avatar: currentAvatar, status: "online", note: "" });
      appendLine({ msg_type: "system", content: "Tekrar Müsait durumuna geçtiniz." });
      return;
    }
    if (text.startsWith("/whois ")) {
      const targetName = text.slice(7).trim().toLowerCase();
      const found = Object.values(onlineUsers).find((u) => u.nick.toLowerCase() === targetName);
      if (found) {
        appendLine({ msg_type: "system", content: `WHOIS ${safeNick(found.nick)}: Durum = ${found.status.toUpperCase()} ${found.note ? "(" + found.note + ")" : ""}` });
      } else {
        appendLine({ msg_type: "system", content: `${targetName} şu anda çevrimiçi listede görünmüyor.` });
      }
      return;
    }
    if (text.startsWith("/msg ")) {
      const parts = text.slice(5).trim().split(/\s+/);
      const targetNick = parts[0];
      const pmBody = parts.slice(1).join(" ");
      if (!targetNick || !pmBody) {
        appendLine({ msg_type: "system", content: "Kullanım: /msg OyuncuAdi Mesajınız" });
        return;
      }
      let targetUser = Object.values(onlineUsers).find((u) => u.nick.toLowerCase() === targetNick.toLowerCase());
      if (!targetUser) {
        try {
          const { data: prof } = await sb.from("profiles").select("id, username").ilike("username", targetNick).maybeSingle();
          if (prof && !prof.username.includes("@")) targetUser = { userId: prof.id, nick: prof.username };
        } catch (_) {}
      }
      if (!targetUser) {
        appendLine({ msg_type: "system", content: `${targetNick} adında kayıtlı oyuncu bulunamadı.` });
        return;
      }
      await openPrivateQuery(targetUser.userId, targetUser.nick);
      const dmKey = getDmRoomKey(currentUser.id, targetUser.userId);
      await sb.from("messages").insert({
        room_name: dmKey,
        user_id: currentUser.id,
        username: safeNick(currentNick),
        content: pmBody,
        msg_type: "text"
      });
      if (lobbySub) {
        lobbySub.send({
          type: "broadcast",
          event: "pm_notify",
          payload: { fromUserId: currentUser.id, fromNick: safeNick(currentNick), toUserId: targetUser.userId }
        });
      }
      return;
    }
    if (text.startsWith("/topic ")) {
      const newTopic = text.slice(7).trim();
      await sb.from("rooms").update({ topic: newTopic }).eq("name", activeDbRoom);
      document.getElementById("sm-irc-topic").textContent = newTopic;
      appendLine({ msg_type: "system", content: `Kanal konusu güncellendi: ${newTopic}` });
      return;
    }
    if (text.startsWith("/nick ")) {
      const res = await saveUniqueProfile(currentUser.id, text.slice(6).trim(), currentAvatar);
      if (!res.ok) {
        appendLine({ msg_type: "system", content: `Hata: ${res.msg}` });
        return;
      }
      currentNick = res.nick;
      avatarCache.set(currentNick.toLowerCase(), currentAvatar);
      syncMainRoomNick(currentNick);
      if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: currentNick, avatar: currentAvatar, status: userStatus, note: statusNote });
      appendLine({ msg_type: "system", content: `Takma adınız ${currentNick} olarak değiştirildi.` });
      return;
    }

    const targetDb = activeChannel.startsWith("@")
      ? getDmRoomKey(currentUser.id, openQueries.get(activeChannel.slice(1).toLowerCase()).userId)
      : activeDbRoom;

    if (text.startsWith("/me ")) {
      await sb.from("messages").insert({
        room_name: targetDb,
        user_id: currentUser.id,
        username: safeNick(currentNick),
        content: text.slice(4).trim(),
        msg_type: "action"
      });
      return;
    }

    await sb.from("messages").insert({
      room_name: targetDb,
      user_id: currentUser.id,
      username: safeNick(currentNick),
      content: text,
      msg_type: "text"
    });

    if (activeChannel.startsWith("@") && lobbySub) {
      const qTarget = openQueries.get(activeChannel.slice(1).toLowerCase());
      if (qTarget) {
        lobbySub.send({
          type: "broadcast",
          event: "pm_notify",
          payload: { fromUserId: currentUser.id, fromNick: safeNick(currentNick), toUserId: qTarget.userId }
        });
      }
    }
  }

  document.getElementById("sm-send-btn").onclick = handleSend;
  ircInput.onkeydown = (e) => {
    if (e.key === "Enter") handleSend();
  };

  document.getElementById("sm-file-btn").onclick = () => document.getElementById("sm-file-in").click();
  document.getElementById("sm-file-in").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file || !currentUser) return;
    if (file.size > 50 * 1024 * 1024) {
      alert("Dosya boyutu en fazla 50 MB olabilir.");
      return;
    }
    const targetDb = activeChannel.startsWith("@")
      ? getDmRoomKey(currentUser.id, openQueries.get(activeChannel.slice(1).toLowerCase()).userId)
      : activeDbRoom;
    appendLine({ msg_type: "system", content: `${file.name} bulut sunucuya yükleniyor...` });
    const filePath = `${currentUser.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await sb.storage.from("starmeet-files").upload(filePath, file);
    if (error) {
      appendLine({ msg_type: "system", content: `Yükleme hatası: ${error.message}` });
      return;
    }
    const { data: pub } = sb.storage.from("starmeet-files").getPublicUrl(filePath);
    await sb.from("messages").insert({
      room_name: targetDb,
      user_id: currentUser.id,
      username: safeNick(currentNick),
      content: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
      msg_type: "file",
      file_url: pub.publicUrl
    });
    e.target.value = "";
  };

  function requireNicknameStep(user, reasonMsg) {
    currentUser = user;
    document.getElementById("sm-auth-title").textContent = "Oyuncu Nickname Belirle";
    document.getElementById("sm-auth-desc").textContent = reasonMsg;
    document.getElementById("sm-cred-fields").style.display = "none";
    document.getElementById("sm-auth-btns").style.display = "none";
    document.getElementById("sm-save-nick-btn").style.display = "block";
    document.getElementById("sm-auth-err").textContent = "";
    authOverlay.style.display = "flex";
    document.getElementById("sm-nick-in").focus();
  }

  function finishAuth(nick, avatar) {
    currentNick = safeNick(nick);
    currentAvatar = avatar || "preset:commander";
    avatarCache.set(currentNick.toLowerCase(), currentAvatar);
    refreshHeaderAvatar();
    authOverlay.style.display = "none";
    syncMainRoomNick(currentNick);
    ensureBackgroundPresence();
  }

  async function onAuthenticated(user) {
    currentUser = user;
    const typedNickRaw = document.getElementById("sm-nick-in").value.trim();
    const savedAvatar = (user.user_metadata && user.user_metadata.avatar_url) ? user.user_metadata.avatar_url : "preset:commander";

    if (typedNickRaw) {
      const saved = await saveUniqueProfile(user.id, typedNickRaw, savedAvatar);
      if (!saved.ok) {
        requireNicknameStep(user, saved.msg);
        return;
      }
      finishAuth(saved.nick, saved.avatar);
      return;
    }

    const metaNick = user.user_metadata && user.user_metadata.username ? user.user_metadata.username : "";
    let profNick = "";
    try {
      const { data: prof } = await sb.from("profiles").select("username").eq("id", user.id).maybeSingle();
      if (prof && prof.username) profNick = prof.username;
    } catch (_) {}

    const chosen = metaNick || profNick;
    const emailPrefix = (user.email || "").split("@")[0].toLowerCase();
    const validExisting = chosen && !chosen.includes("@") && chosen.toLowerCase() !== emailPrefix;

    if (validExisting) {
      finishAuth(chosen, savedAvatar);
    } else {
      requireNicknameStep(user, "E-posta adresinizin görünmemesi için odalarda kullanacağınız benzersiz bir Oyuncu Nickname belirleyin.");
    }
  }

  document.getElementById("sm-save-nick-btn").onclick = async () => {
    if (!currentUser) return;
    const errEl = document.getElementById("sm-auth-err");
    const saved = await saveUniqueProfile(currentUser.id, document.getElementById("sm-nick-in").value, "preset:commander");
    if (!saved.ok) {
      errEl.textContent = saved.msg;
      return;
    }
    errEl.textContent = "";
    finishAuth(saved.nick, saved.avatar);
  };

  document.getElementById("sm-login-btn").onclick = async () => {
    const email = document.getElementById("sm-email-in").value.trim();
    const password = document.getElementById("sm-pass-in").value;
    const errEl = document.getElementById("sm-auth-err");
    errEl.textContent = "";
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) errEl.textContent = error.message;
    else if (data.user) await onAuthenticated(data.user);
  };

  document.getElementById("sm-signup-btn").onclick = async () => {
    const nickCheck = validateNick(document.getElementById("sm-nick-in").value);
    const email = document.getElementById("sm-email-in").value.trim();
    const password = document.getElementById("sm-pass-in").value;
    const errEl = document.getElementById("sm-auth-err");
    if (!nickCheck.ok) {
      errEl.textContent = nickCheck.msg;
      return;
    }
    errEl.textContent = "";
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { username: nickCheck.nick, avatar_url: "preset:commander" } }
    });
    if (error) {
      errEl.textContent = error.message;
      return;
    }
    if (data.user) {
      const saved = await saveUniqueProfile(data.user.id, nickCheck.nick, "preset:commander");
      if (!saved.ok) {
        requireNicknameStep(data.user, saved.msg);
        return;
      }
      finishAuth(saved.nick, saved.avatar);
    }
  };


  // sm-click-outside-close
  document.addEventListener("click", (e) => {
    if (!isDrawerOpen) return;
    const target = e.target;
    if (!target) return;
    if (drawer.contains(target)) return;
    if (toggleBtn.contains(target)) return;
    if (profileModal && profileModal.contains(target)) return;
    isDrawerOpen = false;
    drawer.style.display = "none";
    logsEl.innerHTML = "";
    typingUsers.clear();
    if (roomSub) { sb.removeChannel(roomSub); roomSub = null; }
  });

  const closeDrawerBtn = document.getElementById("sm-close-drawer-btn");
  if (closeDrawerBtn) {
    closeDrawerBtn.onclick = () => {
      if (!isDrawerOpen) return;
      isDrawerOpen = false;
      drawer.style.display = "none";
      logsEl.innerHTML = "";
      typingUsers.clear();
      if (roomSub) { sb.removeChannel(roomSub); roomSub = null; }
    };
  }

  const { data: sessionData } = await sb.auth.getSession();
  if (sessionData && sessionData.session && sessionData.session.user) {
    await onAuthenticated(sessionData.session.user);
  }
})();