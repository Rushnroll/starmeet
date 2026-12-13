(function () {
  if (document.getElementById("sm-ver-badge")) return;

  const FALLBACK_VERSION = "1.1.1";
  const REPO_API = "https://api.github.com/repos/Rushnroll/starmeet/releases/latest";
  const REPO_RELEASES_URL = "https://github.com/Rushnroll/starmeet/releases";

  function getInstalledVersion() {
    const raw = window.__STARMEET_EXE_VERSION__ || FALLBACK_VERSION;
    return String(raw).replace(/^v/i, "").trim();
  }

  function isNewerVersion(latest, current) {
    const a = String(latest).replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
    const b = String(current).replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
    const len = Math.max(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const x = a[i] || 0;
      const y = b[i] || 0;
      if (x > y) return true;
      if (x < y) return false;
    }
    return false;
  }

  const style = document.createElement("style");
  style.textContent = `
    #sm-ver-badge {
      position: fixed;
      top: 10px;
      right: 16px;
      z-index: 9989;
      background: rgba(15, 23, 42, 0.92);
      border: 1px solid #1e293b;
      color: #94a3b8;
      padding: 5px 11px;
      border-radius: 8px;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.2px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: border-color 0.2s, color 0.2s, background 0.2s;
      -webkit-app-region: no-drag;
    }
    #sm-ver-badge:hover {
      border-color: #38bdf8;
      color: #e2e8f0;
    }
    #sm-ver-badge.has-update {
      border-color: #f59e0b;
      background: rgba(120, 53, 15, 0.45);
      color: #fde68a;
    }
    .sm-ver-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      flex-shrink: 0;
    }
    #sm-ver-badge.checking .sm-ver-dot { background: #38bdf8; }
    #sm-ver-badge.has-update .sm-ver-dot { background: #f59e0b; }
    #sm-ver-modal {
      position: fixed;
      inset: 0;
      background: rgba(7, 11, 20, 0.85);
      z-index: 100001;
      display: none;
      align-items: center;
      justify-content: center;
      font-family: system-ui, sans-serif;
      color: #e2e8f0;
    }
    .sm-ver-card {
      width: 390px;
      max-width: 92vw;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 14px;
      padding: 22px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
    }
    .sm-ver-card h3 { margin: 0 0 6px; font-size: 17px; color: #38bdf8; }
    .sm-ver-notes {
      background: #070b14;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 10px 12px;
      font-size: 12.5px;
      color: #cbd5e1;
      line-height: 1.5;
      max-height: 170px;
      overflow-y: auto;
      white-space: pre-wrap;
      margin: 12px 0 16px;
    }
    .sm-ver-actions { display: flex; gap: 8px; }
    .sm-ver-btn {
      flex: 1;
      padding: 9px 12px;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const badge = document.createElement("button");
  badge.id = "sm-ver-badge";
  badge.type = "button";
  badge.title = "GÃ¼ncellemeleri kontrol etmek iÃ§in tÄ±klayÄ±n";
  badge.innerHTML = '<span class="sm-ver-dot"></span><span id="sm-ver-text">v' + getInstalledVersion() + '</span>';
  document.body.appendChild(badge);

  const modal = document.createElement("div");
  modal.id = "sm-ver-modal";
  modal.innerHTML = `
    <div class="sm-ver-card">
      <h3 id="sm-vm-title">SÃ¼rÃ¼m Bilgisi</h3>
      <div id="sm-vm-sub" style="font-size:12.5px;color:#94a3b8;"></div>
      <div id="sm-vm-notes" class="sm-ver-notes"></div>
      <div class="sm-ver-actions">
        <button id="sm-vm-close" class="sm-ver-btn" style="background:#1e293b;color:#cbd5e1;">Kapat</button>
        <button id="sm-vm-download" class="sm-ver-btn" style="background:#0284c7;color:#fff;display:none;">GÃ¼ncellemeyi Ä°ndir</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  let latestRelease = null;
  let updateAvailable = false;

  function setBadgeState(state, text) {
    badge.classList.remove("checking", "has-update");
    if (state === "checking") badge.classList.add("checking");
    if (state === "update") badge.classList.add("has-update");
    document.getElementById("sm-ver-text").textContent = text;
  }

  async function checkUpdates(openDialogOnResult = false) {
    const cur = getInstalledVersion();
    setBadgeState("checking", "v" + cur + " â€¢ Kontrol ediliyor...");
    try {
      const res = await fetch(REPO_API + "?t=" + Date.now(), {
        headers: { "Accept": "application/vnd.github+json" }
      });
      if (!res.ok) throw new Error("Release bulunamadÄ±");
      const data = await res.json();
      latestRelease = data;
      const latestTag = String(data.tag_name || "").replace(/^v/i, "").trim();

      if (latestTag && isNewerVersion(latestTag, cur)) {
        updateAvailable = true;
        setBadgeState("update", "v" + latestTag + " Mevcut â€¢ GÃ¼ncelle");
        if (openDialogOnResult) showReleaseModal();
      } else {
        updateAvailable = false;
        setBadgeState("ok", "v" + cur + " â€¢ GÃ¼ncel");
        if (openDialogOnResult) showReleaseModal();
      }
    } catch (_) {
      updateAvailable = false;
      setBadgeState("ok", "v" + cur + " â€¢ Kontrol Et");
      if (openDialogOnResult) {
        document.getElementById("sm-vm-title").textContent = "StarMeet v" + cur;
        document.getElementById("sm-vm-sub").textContent = "YÃ¼klÃ¼ sÃ¼rÃ¼m bilgisi";
        document.getElementById("sm-vm-notes").textContent = "GitHub Ã¼zerinde henÃ¼z yayÄ±nlanmÄ±ÅŸ bir Release paketi bulunamadÄ± veya baÄŸlantÄ± kurulamadÄ±.";
        document.getElementById("sm-vm-download").style.display = "none";
        modal.style.display = "flex";
      }
    }
  }

  function showReleaseModal() {
    const cur = getInstalledVersion();
    const latestTag = latestRelease ? String(latestRelease.tag_name || "").replace(/^v/i, "").trim() : cur;
    const dlBtn = document.getElementById("sm-vm-download");

    if (updateAvailable && latestRelease) {
      document.getElementById("sm-vm-title").textContent = "Yeni SÃ¼rÃ¼m Mevcut: v" + latestTag;
      document.getElementById("sm-vm-sub").textContent = "Mevcut sÃ¼rÃ¼mÃ¼nÃ¼z: v" + cur;
      document.getElementById("sm-vm-notes").textContent = latestRelease.body || "Yeni performans ve Ã¶zellik iyileÅŸtirmeleri hazÄ±r.";
      const exeAsset = (latestRelease.assets || []).find(a => /\.exe$/i.test(a.name));
      const targetUrl = exeAsset ? exeAsset.browser_download_url : (latestRelease.html_url || REPO_RELEASES_URL);
      dlBtn.style.display = "block";
      dlBtn.onclick = () => window.open(targetUrl, "_blank");
    } else {
      document.getElementById("sm-vm-title").textContent = "Son SÃ¼rÃ¼mÃ¼ KullanÄ±yorsunuz";
      document.getElementById("sm-vm-sub").textContent = "Aktif sÃ¼rÃ¼m: v" + cur;
      document.getElementById("sm-vm-notes").textContent = (latestRelease && latestRelease.body)
        ? latestRelease.body
        : "StarMeet gÃ¼ncel durumda. Yeni bir sÃ¼rÃ¼m yayÄ±nlandÄ±ÄŸÄ±nda saÄŸ Ã¼stteki rozet otomatik olarak sizi uyaracaktÄ±r.";
      dlBtn.style.display = "none";
    }
    modal.style.display = "flex";
  }

  badge.onclick = () => {
    if (updateAvailable && latestRelease) showReleaseModal();
    else checkUpdates(true);
  };

  document.getElementById("sm-vm-close").onclick = () => {
    modal.style.display = "none";
  };

  setTimeout(() => checkUpdates(false), 1000);
  setInterval(() => checkUpdates(false), 30 * 60 * 1000);
})();
