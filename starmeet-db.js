(async function () {
  const SUPABASE_URL = "https://zxaoiiwugsbreqmhueje.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_zYOQHXOLCA7G_QzsTNsTsg_DWzk26f2";

  if (!window.supabase) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let currentUser = null;
  let currentNick = "Oyuncu";
  let currentRoom = "#starcraft";
  let oldestLoadedTime = null;
  let realtimeSub = null;
  let isDrawerOpen = false;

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
    #sm-chat-toggle { position:fixed; right:18px; bottom:18px; z-index:9990; background:#0f172a; color:#38bdf8; border:1px solid #0284c7; padding:10px 16px; border-radius:10px; font-weight:600; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,0.45); }
    #sm-irc-drawer { position:fixed; right:18px; bottom:66px; width:390px; height:500px; background:#0b1120; border:1px solid #1e293b; border-radius:12px; z-index:9991; display:none; flex-direction:column; box-shadow:0 16px 40px rgba(0,0,0,0.65); font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-irc-head { padding:10px 12px; background:#0f172a; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; border-radius:12px 12px 0 0; }
    .sm-irc-topic { padding:6px 12px; font-size:11px; color:#94a3b8; background:#070b14; border-bottom:1px solid #1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #sm-irc-logs { flex:1; overflow-y:auto; padding:10px 12px; font-size:13px; display:flex; flex-direction:column; gap:6px; }
    .sm-msg-line { line-height:1.4; word-break:break-word; }
    .sm-msg-time { color:#64748b; font-size:11px; margin-right:5px; }
    .sm-msg-nick { color:#38bdf8; font-weight:600; margin-right:5px; }
    .sm-msg-action { color:#f59e0b; font-style:italic; }
    .sm-msg-sys { color:#10b981; font-size:12px; }
    .sm-irc-foot { padding:8px; border-top:1px solid #1e293b; display:flex; gap:6px; background:#0f172a; border-radius:0 0 12px 12px; }
    #sm-irc-input { flex:1; padding:8px 10px; border-radius:7px; border:1px solid #334155; background:#070b14; color:#fff; font-size:13px; }
  `;
  document.head.appendChild(style);

  const authOverlay = document.createElement("div");
  authOverlay.id = "sm-auth-overlay";
  authOverlay.innerHTML = `
    <div class="sm-auth-card">
      <h2>StarMeet Giriş</h2>
      <p>Kalıcı odalar ve sohbet geçmişi için hesabınla bağlan.</p>
      <input id="sm-nick-in" class="sm-input" type="text" placeholder="Oyuncu Nickname (Örn: RushNRoLL)" />
      <input id="sm-email-in" class="sm-input" type="email" placeholder="E-posta adresi" />
      <input id="sm-pass-in" class="sm-input" type="password" placeholder="Şifre (en az 6 karakter)" />
      <div id="sm-auth-err" style="color:#f87171;font-size:12px;min-height:16px;"></div>
      <div class="sm-btn-row">
        <button id="sm-login-btn" class="sm-btn sm-btn-primary">Giriş Yap</button>
        <button id="sm-signup-btn" class="sm-btn sm-btn-secondary">Kayıt Ol</button>
      </div>
    </div>
  `;
  document.body.appendChild(authOverlay);

  const toggleBtn = document.createElement("button");
  toggleBtn.id = "sm-chat-toggle";
  toggleBtn.textContent = "# Kanallar & Sohbet";
  document.body.appendChild(toggleBtn);

  const drawer = document.createElement("div");
  drawer.id = "sm-irc-drawer";
  drawer.innerHTML = `
    <div class="sm-irc-head">
      <select id="sm-room-select" style="background:#070b14;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-weight:600;"></select>
      <div style="display:flex;gap:6px;">
        <button id="sm-new-room-btn" style="background:#1e293b;color:#e2e8f0;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">+ Oda</button>
        <button id="sm-logout-btn" style="background:#7f1d1d;color:#fecaca;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">Çıkış</button>
      </div>
    </div>
    <div id="sm-irc-topic" class="sm-irc-topic">Kanal yükleniyor...</div>
    <div id="sm-irc-logs"></div>
    <div class="sm-irc-foot">
      <input id="sm-file-in" type="file" style="display:none;" />
      <button id="sm-file-btn" title="Dosya Gönder (Link)" style="background:#1e293b;color:#38bdf8;border:none;border-radius:7px;padding:0 10px;cursor:pointer;font-weight:600;">📎</button>
      <input id="sm-irc-input" type="text" placeholder="Mesaj veya /join #oda, /me, /topic..." />
      <button id="sm-send-btn" style="background:#0284c7;color:#fff;border:none;border-radius:7px;padding:0 12px;cursor:pointer;font-weight:600;">Gönder</button>
    </div>
  `;
  document.body.appendChild(drawer);

  const logsEl = document.getElementById("sm-irc-logs");

  function appendLine(msg, prepend = false) {
    const div = document.createElement("div");
    div.className = "sm-msg-line";
    const t = new Date(msg.created_at || Date.now()).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
    if (msg.msg_type === "system") {
      div.className += " sm-msg-sys";
      div.textContent = `[${t}] * ${msg.content}`;

cd C:\Users\RushNRoLL\AI-Projelerim\starmeet
cd C:\Users\RushNRoLL\AI-Projelerim\starmeet

$sbUrl = "https://zxaoiiwugsbreqmhueje.supabase.co"
$sbKey = "sb_publishable_zYOQHXOLCA7G_QzsTNsTsg_DWzk26f2"

@'
(async function () {
  const SUPABASE_URL = "https://zxaoiiwugsbreqmhueje.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_zYOQHXOLCA7G_QzsTNsTsg_DWzk26f2";

  if (!window.supabase) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  let currentUser = null;
  let currentNick = "Oyuncu";
  let currentRoom = "#starcraft";
  let oldestLoadedTime = null;
  let realtimeSub = null;
  let isDrawerOpen = false;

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
    #sm-chat-toggle { position:fixed; right:18px; bottom:18px; z-index:9990; background:#0f172a; color:#38bdf8; border:1px solid #0284c7; padding:10px 16px; border-radius:10px; font-weight:600; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,0.45); }
    #sm-irc-drawer { position:fixed; right:18px; bottom:66px; width:390px; height:500px; background:#0b1120; border:1px solid #1e293b; border-radius:12px; z-index:9991; display:none; flex-direction:column; box-shadow:0 16px 40px rgba(0,0,0,0.65); font-family:system-ui,sans-serif; color:#e2e8f0; }
    .sm-irc-head { padding:10px 12px; background:#0f172a; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; border-radius:12px 12px 0 0; }
    .sm-irc-topic { padding:6px 12px; font-size:11px; color:#94a3b8; background:#070b14; border-bottom:1px solid #1e293b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    #sm-irc-logs { flex:1; overflow-y:auto; padding:10px 12px; font-size:13px; display:flex; flex-direction:column; gap:6px; }
    .sm-msg-line { line-height:1.4; word-break:break-word; }
    .sm-msg-time { color:#64748b; font-size:11px; margin-right:5px; }
    .sm-msg-nick { color:#38bdf8; font-weight:600; margin-right:5px; }
    .sm-msg-action { color:#f59e0b; font-style:italic; }
    .sm-msg-sys { color:#10b981; font-size:12px; }
    .sm-irc-foot { padding:8px; border-top:1px solid #1e293b; display:flex; gap:6px; background:#0f172a; border-radius:0 0 12px 12px; }
    #sm-irc-input { flex:1; padding:8px 10px; border-radius:7px; border:1px solid #334155; background:#070b14; color:#fff; font-size:13px; }
  `;
  document.head.appendChild(style);

  const authOverlay = document.createElement("div");
  authOverlay.id = "sm-auth-overlay";
  authOverlay.innerHTML = `
    <div class="sm-auth-card">
      <h2>StarMeet Giriş</h2>
      <p>Kalıcı odalar ve sohbet geçmişi için hesabınla bağlan.</p>
      <input id="sm-nick-in" class="sm-input" type="text" placeholder="Oyuncu Nickname (Örn: RushNRoLL)" />
      <input id="sm-email-in" class="sm-input" type="email" placeholder="E-posta adresi" />
      <input id="sm-pass-in" class="sm-input" type="password" placeholder="Şifre (en az 6 karakter)" />
      <div id="sm-auth-err" style="color:#f87171;font-size:12px;min-height:16px;"></div>
      <div class="sm-btn-row">
        <button id="sm-login-btn" class="sm-btn sm-btn-primary">Giriş Yap</button>
        <button id="sm-signup-btn" class="sm-btn sm-btn-secondary">Kayıt Ol</button>
      </div>
    </div>
  `;
  document.body.appendChild(authOverlay);

  const toggleBtn = document.createElement("button");
  toggleBtn.id = "sm-chat-toggle";
  toggleBtn.textContent = "# Kanallar & Sohbet";
  document.body.appendChild(toggleBtn);

  const drawer = document.createElement("div");
  drawer.id = "sm-irc-drawer";
  drawer.innerHTML = `
    <div class="sm-irc-head">
      <select id="sm-room-select" style="background:#070b14;color:#38bdf8;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-weight:600;"></select>
      <div style="display:flex;gap:6px;">
        <button id="sm-new-room-btn" style="background:#1e293b;color:#e2e8f0;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">+ Oda</button>
        <button id="sm-logout-btn" style="background:#7f1d1d;color:#fecaca;border:none;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">Çıkış</button>
      </div>
    </div>
    <div id="sm-irc-topic" class="sm-irc-topic">Kanal yükleniyor...</div>
    <div id="sm-irc-logs"></div>
    <div class="sm-irc-foot">
      <input id="sm-file-in" type="file" style="display:none;" />
      <button id="sm-file-btn" title="Dosya Gönder (Link)" style="background:#1e293b;color:#38bdf8;border:none;border-radius:7px;padding:0 10px;cursor:pointer;font-weight:600;">📎</button>
      <input id="sm-irc-input" type="text" placeholder="Mesaj veya /join #oda, /me, /topic..." />
      <button id="sm-send-btn" style="background:#0284c7;color:#fff;border:none;border-radius:7px;padding:0 12px;cursor:pointer;font-weight:600;">Gönder</button>
    </div>
  `;
  document.body.appendChild(drawer);

  const logsEl = document.getElementById("sm-irc-logs");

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
      div.innerHTML = `<span class="sm-msg-time">[${t}]</span><span class="sm-msg-nick">&lt;${msg.username}&gt;</span>📎 <a href="${msg.file_url}" target="_blank" style="color:#38bdf8;text-decoration:underline;">${msg.content}</a>`;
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
      const opt = document.createElement("option");
      opt.value = r.name;
      opt.textContent = r.name;
      if (r.name === currentRoom) opt.selected = true;
      sel.appendChild(opt);
    });
    const active = (data || []).find((r) => r.name === currentRoom);
    document.getElementById("sm-irc-topic").textContent = active ? active.topic : currentRoom;
  }

  async function loadThreeDayWindow(beforeIso = null) {
    const endDate = beforeIso ? new Date(beforeIso) : new Date();
    const startDate = new Date(endDate.getTime() - 3 * 24 * 60 * 60 * 1000);
    const { data } = await sb
      .from("messages")
      .select("*")
      .eq("room_name", currentRoom)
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

  function subscribeRoom() {
    if (realtimeSub) sb.removeChannel(realtimeSub);
    realtimeSub = sb
      .channel("room-" + currentRoom)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: "room_name=eq." + currentRoom },
        (payload) => appendLine(payload.new, false)
      )
      .subscribe();
  }

  async function switchRoom(roomName) {
    currentRoom = roomName.startsWith("#") ? roomName.toLowerCase() : "#" + roomName.toLowerCase();
    await sb.from("rooms").upsert({ name: currentRoom, created_by: currentUser.id }, { onConflict: "name", ignoreDuplicates: true });
    oldestLoadedTime = null;
    logsEl.innerHTML = "";
    await loadRooms();
    await loadThreeDayWindow(null);
    subscribeRoom();
    appendLine({ msg_type: "system", content: `${currentRoom} kanalına katıldınız (Son 3 günlük geçmiş yüklendi)` });
  }

  logsEl.addEventListener("scroll", () => {
    if (logsEl.scrollTop === 0 && oldestLoadedTime) {
      loadThreeDayWindow(oldestLoadedTime);
    }
  });

  toggleBtn.onclick = async () => {
    isDrawerOpen = !isDrawerOpen;
    drawer.style.display = isDrawerOpen ? "flex" : "none";
    if (isDrawerOpen && currentUser) {
      await switchRoom(currentRoom);
    } else {
      logsEl.innerHTML = "";
      if (realtimeSub) {
        sb.removeChannel(realtimeSub);
        realtimeSub = null;
      }
    }
  };

  document.getElementById("sm-room-select").onchange = (e) => switchRoom(e.target.value);

  document.getElementById("sm-new-room-btn").onclick = () => {
    const r = prompt("Yeni kanal adı (Örn: #taktik):");
    if (r && r.trim()) switchRoom(r.trim());
  };

  async function handleSend() {
    const inp = document.getElementById("sm-irc-input");
    const text = inp.value.trim();
    if (!text || !currentUser) return;
    inp.value = "";

    if (text.startsWith("/join ")) {
      const target = text.slice(6).trim();
      if (target) await switchRoom(target);
      return;
    }
    if (text.startsWith("/topic ")) {
      const newTopic = text.slice(7).trim();
      await sb.from("rooms").update({ topic: newTopic }).eq("name", currentRoom);
      document.getElementById("sm-irc-topic").textContent = newTopic;
      appendLine({ msg_type: "system", content: `Kanal konusu güncellendi: ${newTopic}` });
      return;
    }
    if (text.startsWith("/nick ")) {
      const newNick = text.slice(6).trim();
      if (newNick) {
        currentNick = newNick;
        await sb.from("profiles").upsert({ id: currentUser.id, username: currentNick });
        appendLine({ msg_type: "system", content: `Takma adınız ${currentNick} olarak değiştirildi.` });
      }
      return;
    }
    if (text.startsWith("/me ")) {
      await sb.from("messages").insert({
        room_name: currentRoom,
        user_id: currentUser.id,
        username: currentNick,
        content: text.slice(4).trim(),
        msg_type: "action"
      });
      return;
    }

    await sb.from("messages").insert({
      room_name: currentRoom,
      user_id: currentUser.id,
      username: currentNick,
      content: text,
      msg_type: "text"
    });
  }

  document.getElementById("sm-send-btn").onclick = handleSend;
  document.getElementById("sm-irc-input").onkeydown = (e) => {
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
    appendLine({ msg_type: "system", content: `${file.name} bulut sunucuya yükleniyor...` });
    const filePath = `${currentUser.id}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error } = await sb.storage.from("starmeet-files").upload(filePath, file);
    if (error) {
      appendLine({ msg_type: "system", content: `Yükleme hatası: ${error.message}` });
      return;
    }
    const { data: pub } = sb.storage.from("starmeet-files").getPublicUrl(filePath);
    await sb.from("messages").insert({
      room_name: currentRoom,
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
      errEl.textContent = "Lütfen bir Oyuncu Nickname girin.";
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

