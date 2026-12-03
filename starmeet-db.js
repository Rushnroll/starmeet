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

  const COMMANDS = [
    { cmd: "/join #oda", desc: "Kanala kat\u0131l veya yeni oda kur" },
    { cmd: "/part", desc: "Mevcut odadan ayr\u0131l (#starcraft kanal\u0131na d\u00f6n)" },
    { cmd: "/msg ", desc: "Oyuncuya \u00f6zel mesaj g\u00f6nder (/msg Nick mesaj)" },
    { cmd: "/me ", desc: "Eylem mesaj\u0131 g\u00f6nder (/me kahvesini yudumlar)" },
    { cmd: "/away ", desc: "Uzakta durumuna ge\u00e7 (/away Yemek molas\u0131)" },
    { cmd: "/back", desc: "Tekrar M\u00fcsait durumuna d\u00f6n" },
    { cmd: "/nick ", desc: "G\u00f6r\u00fcnen takma ad\u0131 de\u011fi\u015ftir" },
    { cmd: "/topic ", desc: "Kanal konusunu g\u00fcncelle" },
    { cmd: "/whois ", desc: "Oyuncunun durum bilgisini g\u00f6ster" },
    { cmd: "/clear", desc: "Sohbet ekran\u0131n\u0131 temizle" },
    { cmd: "/help", desc: "T\u00fcm mIRC komutlar\u0131n\u0131 listele" }
  ];

  const style = document.createElement("style");
  style.textContent = `
    #sm-auth-overlay { position:fixed; inset:0; background:rgba(7,11,20,0.96); z-index:99999; display:flex; align-items:center; justify-content:center; font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-auth-card { width:360px; background:#0f172a; border:1px solid #1e293b; border-radius:14px; padding:24px; box-shadow:0 20px 50px rgba(0,0,0,0.6); }
    .sm-auth-card h2 { margin:0 0 6px; font-size:20px; color:#38bdf8; }
    .sm-auth-card p { margin:0 0 16px; font-size:13px; color:#94a3b8; }
    .sm-input { width:100%; box-sizing:border-box; padding:10px 12px; margin-bottom:10px; border-radius:8px; border:1px solid #334155; background:#070b14; color:#f8fafc; font-size:14px; }
    .sm-btn-row { display:flex; gap:8px; margin-top:6px; }
    .sm-btn { flex:1; padding:10px; border:none; border-radius:8px; font-weight:600; cursor:pointer; font-size:13px; }
    .sm-btn-primary { background:#0284c7; color:#fff; }
    .sm-btn-secondary { background:#1e293b; color:#cbd5e1; }
    #sm-chat-toggle { position:fixed; right:18px; bottom:18px; z-index:9990; background:#0f172a; color:#38bdf8; border:1px solid #0284c7; padding:10px 16px; border-radius:10px; font-weight:600; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,0.45); display:flex; align-items:center; gap:8px; }
    .sm-badge-dot { width:8px; height:8px; border-radius:50%; background:#f59e0b; display:none; }
    #sm-irc-drawer { position:fixed; right:18px; bottom:66px; width:520px; max-width:94vw; height:530px; background:#0b1120; border:1px solid #1e293b; border-radius:12px; z-index:9991; display:none; flex-direction:column; box-shadow:0 16px 40px rgba(0,0,0,0.65); font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-irc-head { padding:10px 12px; background:#0f172a; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:8px; border-radius:12px 12px 0 0; }
    .sm-irc-tabs { display:flex; gap:5px; padding:6px 10px; background:#080d19; border-bottom:1px solid #1e293b; overflow-x:auto; }
    .sm-tab { background:#1e293b; color:#94a3b8; border:none; border-radius:6px; padding:4px 9px; font-size:11.5px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:5px; white-space:nowrap; }
    .sm-tab.active { background:#0284c7; color:#fff; }
    .sm-tab-unread { width:7px; height:7px; border-radius:50%; background:#f59e0b; }
    .sm-irc-topic { padding:5px 12px; font-size:11px; color:#94a3b8; background:#070b14; border-bottom:1px solid #1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sm-irc-body { flex:1; display:flex; min-height:0; }
    .sm-irc-main { flex:1; display:flex; flex-direction:column; min-width:0; }
    #sm-irc-logs { flex:1; overflow-y:auto; padding:10px 12px; font-size:13px; display:flex; flex-direction:column; gap:6px; }
    #sm-typing-bar { height:18px; padding:0 12px; font-size:11px; color:#38bdf8; font-style:italic; }
    .sm-irc-users { width:145px; background:#070b14; border-left:1px solid #1e293b; padding:8px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; }
    .sm-users-title { font-size:10.5px; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:3px; }
    .sm-user-item { display:flex; align-items:center; gap:6px; padding:4px 6px; border-radius:6px; cursor:pointer; font-size:12px; color:#e2e8f0; }
    .sm-user-item:hover { background:#1e293b; }
    .sm-st-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .sm-st-online { background:#10b981; }
    .sm-st-away { background:#f59e0b; }
    .sm-st-busy { background:#ef4444; }
    .sm-msg-line { line-height:1.4; word-break:break-word; }
    .sm-msg-time { color:#64748b; font-size:11px; margin-right:5px; }
    .sm-msg-nick { color:#38bdf8; font-weight:600; margin-right:5px; cursor:pointer; }
    .sm-msg-action { color:#f59e0b; font-style:italic; }
    .sm-msg-sys { color:#10b981; font-size:12px; }
    .sm-msg-pm { color:#e879f9; }
    .sm-irc-foot { position:relative; padding:8px; border-top:1px solid #1e293b; display:flex; gap:6px; background:#0f172a; border-radius:0 0 12px 12px; }
    #sm-irc-input { flex:1; padding:8px 10px; border-radius:7px; border:1px solid #334155; background:#070b14; color:#fff; font-size:13px; }
    #sm-cmd-popup { position:absolute; bottom:50px; left:8px; right:8px; background:#0f172a; border:1px solid #38bdf8; border-radius:8px; display:none; flex-direction:column; max-height:190px; overflow-y:auto; z-index:9995; box-shadow:0 10px 25px rgba(0,0,0,0.7); }
    .sm-cmd-opt { padding:7px 10px; display:flex; justify-content:space-between; font-size:12px; cursor:pointer; border-bottom:1px solid #1e293b; }
    .sm-cmd-opt:hover { background:#1e293b; }
  `;
  document.head.appendChild(style);

  const authOverlay = document.createElement("div");
  authOverlay.id = "sm-auth-overlay";
  authOverlay.innerHTML = `
    <div class="sm-auth-card">
      <h2>StarMeet Giri\u015f</h2>
      <p>Kal\u0131c\u0131 odalar ve sohbet ge\u00e7mi\u015fi i\u00e7in hesab\u0131nla ba\u011flan.</p>
      <input id="sm-nick-in" class="sm-input" type="text" placeholder="Oyuncu Nickname (\u00d6rn: RushNRoLL)" />
      <input id="sm-email-in" class="sm-input" type="email" placeholder="E-posta adresi" />
      <input id="sm-pass-in" class="sm-input" type="password" placeholder="\u015eifre (en az 6 karakter)" />
      <div id="sm-auth-err" style="color:#f87171;font-size:12px;min-height:16px;"></div>
      <div class="sm-btn-row">
        <button id="sm-login-btn" class="sm-btn sm-btn-primary">Giri\u015f Yap</button>
        <button id="sm-signup-btn" class="sm-btn sm-btn-secondary">Kay\u0131t Ol</button>
      </div>
    </div>
  `;
  document.body.appendChild(authOverlay);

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
          <option value="online">M\u00fcsait</option>
          <option value="away">Uzakta</option>
          <option value="busy">Oyunda</option>
        </select>
      </div>
      <div style="display:flex;gap:6px;">
        <button id="sm-new-room-btn" style="background:#1e293b;color:#e2e8f0;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">+ Oda</button>
        <button id="sm-logout-btn" style="background:#7f1d1d;color:#fecaca;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">\u00c7\u0131k\u0131\u015f</button>
      </div>
    </div>
    <div id="sm-irc-tabs" class="sm-irc-tabs"></div>
    <div id="sm-irc-topic" class="sm-irc-topic">Kanal y\u00fckleniyor...</div>
    <div class="sm-irc-body">
      <div class="sm-irc-main">
        <div id="sm-irc-logs"></div>
        <div id="sm-typing-bar"></div>
      </div>
      <div class="sm-irc-users">
        <div id="sm-users-count" class="sm-users-title">\u00c7evrimi\u00e7i (0)</div>
        <div id="sm-users-list"></div>
      </div>
    </div>
    <div class="sm-irc-foot">
      <div id="sm-cmd-popup"></div>
      <input id="sm-file-in" type="file" style="display:none;" />
      <button id="sm-file-btn" title="Dosya G\u00f6nder (Link)" style="background:#1e293b;color:#38bdf8;border:none;border-radius:7px;padding:0 10px;cursor:pointer;font-weight:600;">Dosya</button>
      <input id="sm-irc-input" type="text" placeholder="Mesaj yaz veya / komutlar\u0131n\u0131 kullan..." />
      <button id="sm-send-btn" style="background:#0284c7;color:#fff;border:none;border-radius:7px;padding:0 12px;cursor:pointer;font-weight:600;">G\u00f6nder</button>
    </div>
  `;
  document.body.appendChild(drawer);

  if (!window.supabase) {
    try { await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"); }
    catch (_) { await loadScript("https://unpkg.com/@supabase/supabase-js@2"); }
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let currentUser = null;
  let currentNick = "Oyuncu";
  let userStatus = "online";
  let statusNote = "";
  let activeChannel = "#starcraft";
  let activeDbRoom = "#starcraft";
  let oldestLoadedTime = null;
  let roomSub = null;
  let lobbySub = null;
  let isDrawerOpen = false;
  let onlineUsers = {};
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

  function renderTabs() {
    const tabsEl = document.getElementById("sm-irc-tabs");
    tabsEl.innerHTML = "";
    const chTab = document.createElement("button");
    chTab.className = "sm-tab" + (!activeChannel.startsWith("@") ? " active" : "");
    chTab.textContent = activeChannel.startsWith("@") ? activeDbRoom : activeChannel;
    chTab.onclick = () => switchChannel(activeDbRoom);
    tabsEl.appendChild(chTab);

    openQueries.forEach((qInfo, nickKey) => {
      const tab = document.createElement("button");
      const label = "@" + qInfo.nick;
      tab.className = "sm-tab" + (activeChannel === label ? " active" : "");
      tab.innerHTML = `<span>${label}</span>${qInfo.unread ? '<span class="sm-tab-unread"></span>' : ""}`;
      tab.onclick = () => openPrivateQuery(qInfo.userId, qInfo.nick);
      tabsEl.appendChild(tab);
    });
  }

  function renderOnlineUsers() {
    const listEl = document.getElementById("sm-users-list");
    const countEl = document.getElementById("sm-users-count");
    const entries = Object.values(onlineUsers);
    countEl.textContent = `\u00c7evrimi\u00e7i (${entries.length})`;
    listEl.innerHTML = "";
    entries.forEach((u) => {
      const row = document.createElement("div");
      row.className = "sm-user-item";
      const stClass = u.status === "away" ? "sm-st-away" : (u.status === "busy" ? "sm-st-busy" : "sm-st-online");
      row.title = u.note ? `${u.nick} (${u.note}) - \u00d6zel mesaj i\u00e7in t\u0131kla` : `${u.nick} - \u00d6zel mesaj i\u00e7in t\u0131kla`;
      row.innerHTML = `<span class="sm-st-dot ${stClass}"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${u.nick}</span>`;
      row.onclick = () => {
        if (u.userId !== currentUser.id) openPrivateQuery(u.userId, u.nick);
      };
      listEl.appendChild(row);
    });
  }

  function updateTypingDisplay() {
    const now = Date.now();
    const activeTypers = [];
    typingUsers.forEach((exp, nick) => {
      if (exp > now) activeTypers.push(nick);
      else typingUsers.delete(nick);
    });
    typingBar.textContent = activeTypers.length > 0 ? `${activeTypers.join(", ")} yaz\u0131yor...` : "";
  }
  setInterval(updateTypingDisplay, 1000);

  function appendLine(msg, prepend = false) {
    const div = document.createElement("div");
    div.className = "sm-msg-line";
    const t = new Date(msg.created_at || Date.now()).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    if (msg.msg_type === "system") {
      div.className += " sm-msg-sys";
      div.textContent = `[${t}] * ${msg.content}`;
    } else if (msg.msg_type === "action") {
      div.className += " sm-msg-action";
      div.textContent = `[${t}] * ${msg.username} ${msg.content}`;
    } else if (msg.msg_type === "file" && msg.file_url) {
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span><span class="sm-msg-nick">&lt;${msg.username}&gt;</span><a href="${msg.file_url}" target="_blank" style="color:#38bdf8;text-decoration:underline;">${msg.content}</a>`;
    } else {
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span><span class="sm-msg-nick">&lt;${msg.username}&gt;</span><span></span>`;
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
          if (latest) nextUsers[uid] = latest;
        });
        onlineUsers = nextUsers;
        renderOnlineUsers();
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload && payload.userId !== currentUser.id && payload.channel === activeChannel) {
          typingUsers.set(payload.nick, Date.now() + 3000);
          updateTypingDisplay();
        }
      })
      .on("broadcast", { event: "pm_notify" }, ({ payload }) => {
        if (payload && payload.toUserId === currentUser.id) {
          const key = payload.fromNick.toLowerCase();
          const isViewing = isDrawerOpen && activeChannel === "@" + payload.fromNick;
          openQueries.set(key, { userId: payload.fromUserId, nick: payload.fromNick, unread: !isViewing });
          renderTabs();
          if (!isDrawerOpen) document.getElementById("sm-unread-badge").style.display = "inline-block";
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await lobbySub.track({
            userId: currentUser.id,
            nick: currentNick,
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
    appendLine({ msg_type: "system", content: `${clean} kanal\u0131na kat\u0131ld\u0131n\u0131z (Son 3 g\u00fcnl\u00fck ge\u00e7mi\u015f y\u00fcklendi)` });
  }

  async function openPrivateQuery(targetUserId, targetNick) {
    const dmKey = getDmRoomKey(currentUser.id, targetUserId);
    activeChannel = "@" + targetNick;
    openQueries.set(targetNick.toLowerCase(), { userId: targetUserId, nick: targetNick, unread: false });
    renderTabs();
    document.getElementById("sm-irc-topic").textContent = `${targetNick} ile Birebir \u00d6zel Sohbet (Query)`;
    oldestLoadedTime = null;
    logsEl.innerHTML = "";
    await loadThreeDayWindow(dmKey, null);
    subscribeMessages(dmKey);
    appendLine({ msg_type: "system", content: `${targetNick} ile \u00f6zel sohbet penceresi a\u00e7\u0131ld\u0131.` });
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
    if (isDrawerOpen && currentUser) {
      await setupLobbyPresence();
      await switchChannel(activeDbRoom);
    } else {
      logsEl.innerHTML = "";
      typingUsers.clear();
      if (roomSub) { sb.removeChannel(roomSub); roomSub = null; }
      if (lobbySub) { sb.removeChannel(lobbySub); lobbySub = null; }
    }
  };

  document.getElementById("sm-room-select").onchange = (e) => switchChannel(e.target.value);
  document.getElementById("sm-new-room-btn").onclick = () => {
    const r = prompt("Yeni kanal ad\u0131 (\u00d6rn: #taktik):");
    if (r && r.trim()) switchChannel(r.trim());
  };

  document.getElementById("sm-status-select").onchange = async (e) => {
    userStatus = e.target.value;
    if (userStatus !== "away") statusNote = "";
    if (lobbySub) {
      await lobbySub.track({ userId: currentUser.id, nick: currentNick, status: userStatus, note: statusNote });
    }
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
        payload: { userId: currentUser.id, nick: currentNick, channel: activeChannel }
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
      if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: currentNick, status: "away", note: statusNote });
      appendLine({ msg_type: "system", content: `Uzakta durumuna ge\u00e7tiniz (${statusNote}).` });
      return;
    }
    if (text === "/back") {
      userStatus = "online";
      statusNote = "";
      document.getElementById("sm-status-select").value = "online";
      if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: currentNick, status: "online", note: "" });
      appendLine({ msg_type: "system", content: "Tekrar M\u00fcsait durumuna ge\u00e7tiniz." });
      return;
    }
    if (text.startsWith("/whois ")) {
      const targetName = text.slice(7).trim().toLowerCase();
      const found = Object.values(onlineUsers).find((u) => u.nick.toLowerCase() === targetName);
      if (found) {
        appendLine({ msg_type: "system", content: `WHOIS ${found.nick}: Durum = ${found.status.toUpperCase()} ${found.note ? "(" + found.note + ")" : ""}` });
      } else {
        appendLine({ msg_type: "system", content: `${targetName} \u015fu anda \u00e7evrimi\u00e7i listede g\u00f6r\u00fcnm\u00fcyor.` });
      }
      return;
    }
    if (text.startsWith("/msg ")) {
      const parts = text.slice(5).trim().split(/\s+/);
      const targetNick = parts[0];
      const pmBody = parts.slice(1).join(" ");
      if (!targetNick || !pmBody) {
        appendLine({ msg_type: "system", content: "Kullan\u0131m: /msg OyuncuAdi Mesaj\u0131n\u0131z" });
        return;
      }
      let targetUser = Object.values(onlineUsers).find((u) => u.nick.toLowerCase() === targetNick.toLowerCase());
      if (!targetUser) {
        const { data: prof } = await sb.from("profiles").select("id, username").ilike("username", targetNick).maybeSingle();
        if (prof) targetUser = { userId: prof.id, nick: prof.username };
      }
      if (!targetUser) {
        appendLine({ msg_type: "system", content: `${targetNick} ad\u0131nda kay\u0131tl\u0131 oyuncu bulunamad\u0131.` });
        return;
      }
      await openPrivateQuery(targetUser.userId, targetUser.nick);
      const dmKey = getDmRoomKey(currentUser.id, targetUser.userId);
      await sb.from("messages").insert({
        room_name: dmKey,
        user_id: currentUser.id,
        username: currentNick,
        content: pmBody,
        msg_type: "text"
      });
      if (lobbySub) {
        lobbySub.send({
          type: "broadcast",
          event: "pm_notify",
          payload: { fromUserId: currentUser.id, fromNick: currentNick, toUserId: targetUser.userId }
        });
      }
      return;
    }
    if (text.startsWith("/topic ")) {
      const newTopic = text.slice(7).trim();
      await sb.from("rooms").update({ topic: newTopic }).eq("name", activeDbRoom);
      document.getElementById("sm-irc-topic").textContent = newTopic;
      appendLine({ msg_type: "system", content: `Kanal konusu g\u00fcncellendi: ${newTopic}` });
      return;
    }
    if (text.startsWith("/nick ")) {
      const newNick = text.slice(6).trim();
      if (newNick) {
        currentNick = newNick;
        await sb.from("profiles").upsert({ id: currentUser.id, username: currentNick });
        if (lobbySub) await lobbySub.track({ userId: currentUser.id, nick: currentNick, status: userStatus, note: statusNote });
        appendLine({ msg_type: "system", content: `Takma ad\u0131n\u0131z ${currentNick} olarak de\u011fi\u015ftirildi.` });
      }
      return;
    }

    const targetDb = activeChannel.startsWith("@")
      ? getDmRoomKey(currentUser.id, openQueries.get(activeChannel.slice(1).toLowerCase()).userId)
      : activeDbRoom;

    if (text.startsWith("/me ")) {
      await sb.from("messages").insert({
        room_name: targetDb,
        user_id: currentUser.id,
        username: currentNick,
        content: text.slice(4).trim(),
        msg_type: "action"
      });
      return;
    }

    await sb.from("messages").insert({
      room_name: targetDb,
      user_id: currentUser.id,
      username: currentNick,
      content: text,
      msg_type: "text"
    });

    if (activeChannel.startsWith("@") && lobbySub) {
      const qTarget = openQueries.get(activeChannel.slice(1).toLowerCase());
      if (qTarget) {
        lobbySub.send({
          type: "broadcast",
          event: "pm_notify",
          payload: { fromUserId: currentUser.id, fromNick: currentNick, toUserId: qTarget.userId }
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
    appendLine({ msg_type: "system", content: `${file.name} bulut sunucuya y\u00fckleniyor...` });
    const filePath = `${currentUser.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await sb.storage.from("starmeet-files").upload(filePath, file);
    if (error) {
      appendLine({ msg_type: "system", content: `Y\u00fckleme hatas\u0131: ${error.message}` });
      return;
    }
    const { data: pub } = sb.storage.from("starmeet-files").getPublicUrl(filePath);
    await sb.from("messages").insert({
      room_name: targetDb,
      user_id: currentUser.id,
      username: currentNick,
      content: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`,
      msg_type: "file",
      file_url: pub.publicUrl
    });
    e.target.value = "";
  };

  async function onAuthenticated(user) {
    currentUser = user;
    const { data: prof } = await sb.from("profiles").select("username").eq("id", user.id).maybeSingle();
    if (prof && prof.username) {
      currentNick = prof.username;
    } else {
      const typedNick = document.getElementById("sm-nick-in").value.trim();
      currentNick = typedNick || user.email.split("@")[0];
      await sb.from("profiles").upsert({ id: user.id, username: currentNick });
    }
    authOverlay.style.display = "none";
    const mainNameInput = document.querySelector('input[placeholder*="Ad"], input[id*="name" i]');
    if (mainNameInput && !mainNameInput.value) mainNameInput.value = currentNick;
  }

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
    const nick = document.getElementById("sm-nick-in").value.trim();
    const email = document.getElementById("sm-email-in").value.trim();
    const password = document.getElementById("sm-pass-in").value;
    const errEl = document.getElementById("sm-auth-err");
    if (!nick) {
      errEl.textContent = "L\u00fctfen bir Oyuncu Nickname girin.";
      return;
    }
    errEl.textContent = "";
    const { data, error } = await sb.auth.signUp({ email, password });
    if (error) errEl.textContent = error.message;
    else if (data.user) {
      await sb.from("profiles").upsert({ id: data.user.id, username: nick });
      await onAuthenticated(data.user);
    }
  };

  document.getElementById("sm-logout-btn").onclick = async () => {
    await sb.auth.signOut();
    location.reload();
  };

  const { data: sessionData } = await sb.auth.getSession();
  if (sessionData && sessionData.session && sessionData.session.user) {
    await onAuthenticated(sessionData.session.user);
  }
})();
