(async function () {
  const isElectron = navigator.userAgent.includes("Electron");
  if (!isElectron) return;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
  }
  const hideTopRightGhost = () => {
    document.querySelectorAll('a, button, div, span').forEach((el) => {
      if (el.id && el.id.startsWith('sm-')) return;
      if (el.closest('#sm-auth-overlay, #sm-upd-backdrop, #sm-irc-drawer, #sm-tele-panel')) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.width < 280 && r.height > 0 && r.height < 80 && r.top >= 0 && r.top < 80 && r.right > window.innerWidth - 140) {
        el.style.setProperty('display', 'none', 'important');
      }
    });
  };
  hideTopRightGhost();
  setTimeout(hideTopRightGhost, 400);
  setTimeout(hideTopRightGhost, 1200);
  window.addEventListener('resize', hideTopRightGhost);


  document.documentElement.classList.add("sm-desktop");
  const cleanTopRight = () => {
    const hdr = document.querySelector("header");
    if (hdr) {
      Array.from(hdr.children).forEach((el, idx) => {
        if (idx > 0) el.style.setProperty("display", "none", "important");
      });
    }
  };
  cleanTopRight();
  setTimeout(cleanTopRight, 500);


  const style = document.createElement("style");
  style.textContent = `
    #sm-upd-backdrop { position:fixed; inset:0; background:rgba(4,8,18,0.82); backdrop-filter:blur(6px); z-index:100000; display:none; align-items:center; justify-content:center; font-family:system-ui,-apple-system,sans-serif; color:#f1f5f9; }
    .sm-upd-modal { width:430px; max-width:92vw; background:linear-gradient(160deg,#0f172a 0%,#090e1a 100%); border:1px solid rgba(56,189,248,0.35); border-radius:16px; padding:24px; box-shadow:0 24px 60px rgba(0,0,0,0.75); }
    .sm-upd-badge { display:inline-block; background:rgba(14,165,233,0.16); color:#38bdf8; border:1px solid rgba(56,189,248,0.4); font-size:11px; font-weight:700; letter-spacing:0.6px; padding:4px 10px; border-radius:999px; margin-bottom:12px; }
    .sm-upd-title { margin:0 0 6px; font-size:20px; font-weight:700; color:#fff; }
    .sm-upd-sub { margin:0 0 14px; font-size:13px; color:#94a3b8; }
    .sm-upd-notes { background:#070b14; border:1px solid #1e293b; border-radius:10px; padding:12px; font-size:12.5px; color:#cbd5e1; max-height:110px; overflow-y:auto; line-height:1.5; margin-bottom:16px; white-space:pre-line; }
    .sm-upd-bar-wrap { display:none; margin-bottom:16px; }
    .sm-upd-bar-bg { width:100%; height:8px; background:#1e293b; border-radius:999px; overflow:hidden; }
    .sm-upd-bar-fill { width:0%; height:100%; background:linear-gradient(90deg,#0284c7,#38bdf8); transition:width 0.2s ease; }
    .sm-upd-bar-txt { font-size:12px; color:#38bdf8; margin-top:6px; text-align:right; font-weight:600; }
    .sm-upd-actions { display:flex; gap:10px; }
    .sm-upd-btn { flex:1; padding:11px 14px; border-radius:10px; border:none; font-weight:600; font-size:13.5px; cursor:pointer; }
    .sm-upd-btn-now { background:linear-gradient(135deg,#0284c7,#0ea5e9); color:#fff; box-shadow:0 6px 20px rgba(14,165,233,0.35); }
    .sm-upd-btn-later { background:#1e293b; color:#94a3b8; }
  `;
  document.head.appendChild(style);

  const backdrop = document.createElement("div");
  backdrop.id = "sm-upd-backdrop";
  backdrop.innerHTML = `
    <div class="sm-upd-modal">
      <div class="sm-upd-badge">YEN\u0130 S\u00dcR\u00dcM MEVCUT</div>
      <h3 id="sm-upd-title" class="sm-upd-title">StarMeet G\u00fcncellemesi Haz\u0131r</h3>
      <p id="sm-upd-sub" class="sm-upd-sub"></p>
      <div id="sm-upd-notes" class="sm-upd-notes"></div>
      <div id="sm-upd-bar-wrap" class="sm-upd-bar-wrap">
        <div class="sm-upd-bar-bg"><div id="sm-upd-bar-fill" class="sm-upd-bar-fill"></div></div>
        <div id="sm-upd-bar-txt" class="sm-upd-bar-txt">%0</div>
      </div>
      <div class="sm-upd-actions">
        <button id="sm-upd-later" class="sm-upd-btn sm-upd-btn-later">Daha Sonra</button>
        <button id="sm-upd-now" class="sm-upd-btn sm-upd-btn-now">\u015eimdi G\u00fcncelle</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  let targetUrl = "https://github.com/Rushnroll/starmeet/releases/latest/download/StarMeet-Setup.exe";

  function showModal(info) {
    targetUrl = info.downloadUrl || targetUrl;
    document.getElementById("sm-upd-title").textContent = "StarMeet v" + info.latestVersion + " Yay\u0131nland\u0131";
    document.getElementById("sm-upd-sub").textContent = "Mevcut s\u00fcr\u00fcm: v" + info.currentVersion + " \u2192 Yeni s\u00fcr\u00fcm: v" + info.latestVersion;
    document.getElementById("sm-upd-notes").textContent = info.notes || "Yeni \u00f6zellikler ve performans iyile\u015ftirmeleri haz\u0131r.";
    backdrop.style.display = "flex";
  }

  document.getElementById("sm-upd-later").onclick = () => {
    backdrop.style.display = "none";
  };

  document.getElementById("sm-upd-now").onclick = async () => {
    const nowBtn = document.getElementById("sm-upd-now");
    const laterBtn = document.getElementById("sm-upd-later");
    const barWrap = document.getElementById("sm-upd-bar-wrap");
    const barTxt = document.getElementById("sm-upd-bar-txt");

    nowBtn.disabled = true;
    laterBtn.style.display = "none";
    nowBtn.textContent = "G\u00fcncelleme \u0130ndiriliyor...";
    barWrap.style.display = "block";
    barTxt.textContent = "Ba\u011flan\u0131l\u0131yor...";

    if (window.starmeetDesktop && window.starmeetDesktop.startUpdate) {
      await window.starmeetDesktop.startUpdate(targetUrl);
    } else {
      window.open(targetUrl, "_blank");
      barTxt.textContent = "Kurulum dosyas\u0131 indirildi, l\u00fctfen \u00e7al\u0131\u015ft\u0131r\u0131n.";
      nowBtn.textContent = "\u0130ndirme Ba\u015flat\u0131ld\u0131";
    }
  };

  if (window.starmeetDesktop && window.starmeetDesktop.onUpdateStatus) {
    window.starmeetDesktop.onUpdateStatus((data) => {
      if (data.status === "available") showModal(data);
      else if (data.status === "downloading") {
        document.getElementById("sm-upd-bar-fill").style.width = data.percent + "%";
        document.getElementById("sm-upd-bar-txt").textContent = "%" + data.percent + " indirildi";
      } else if (data.status === "installing") {
        document.getElementById("sm-upd-bar-txt").textContent = "Kurulum ba\u015flat\u0131l\u0131yor, uygulama yeniden a\u00e7\u0131lacak...";
      } else if (data.status === "error") {
        document.getElementById("sm-upd-bar-txt").textContent = "Hata: " + data.message;
      }
    });
    if (window.starmeetDesktop.checkUpdate) window.starmeetDesktop.checkUpdate();
  } else {
    // Eski kurulumlar (v1.0.0 / v1.0.1) icin dogrudan GitHub API kontrolu
    try {
      const res = await fetch("https://api.github.com/repos/Rushnroll/starmeet/releases/latest");
      if (res.ok) {
        const rel = await res.json();
        const remoteVer = (rel.tag_name || "").replace(/^v/i, "");
        if (remoteVer && remoteVer !== "1.0.1" && remoteVer !== "1.0.0") {
          const exe = (rel.assets || []).find((a) => a.name && a.name.toLowerCase().endsWith(".exe"));
          showModal({
            currentVersion: "1.0.1",
            latestVersion: remoteVer,
            notes: rel.body,
            downloadUrl: exe ? exe.browser_download_url : targetUrl
          });
        }
      }
    } catch (_) {}
  }
})();
