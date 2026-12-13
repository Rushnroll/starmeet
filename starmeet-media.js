(function () {
  const STORAGE_KEY = "starmeet_media_prefs_v1";
  const DEFAULT_PREFS = {
    resolution: "720p",
    fps: 30,
    highBitrate: false,
    gameMode: true,
    noiseSuppression: true,
    echoCancellation: true,
    autoGainControl: true
  };

  const RES_MAP = {
    "1080p": { width: 1920, height: 1080, label: "1080p Full HD" },
    "720p": { width: 1280, height: 720, label: "720p HD" },
    "480p": { width: 854, height: 480, label: "480p SD" }
  };

  function loadPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return { ...DEFAULT_PREFS, ...saved };
    } catch (_) {
      return { ...DEFAULT_PREFS };
    }
  }

  function savePrefs(prefs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }

  let prefs = loadPrefs();
  const activeStreams = new Set();

  function buildVideoConstraint(rawVideo) {
    if (rawVideo === false) return false;
    const base = typeof rawVideo === "object" && rawVideo !== null ? { ...rawVideo } : {};
    const target = RES_MAP[prefs.resolution] || RES_MAP["1080p"];
    const targetFps = Number(prefs.fps) || 60;
    base.width = { ideal: target.width };
    base.height = { ideal: target.height };
    base.frameRate = { ideal: targetFps, max: targetFps };
    return base;
  }

  function buildAudioConstraint(rawAudio) {
    if (rawAudio === false) return false;
    const base = typeof rawAudio === "object" && rawAudio !== null ? { ...rawAudio } : {};
    base.noiseSuppression = Boolean(prefs.noiseSuppression);
    base.echoCancellation = Boolean(prefs.echoCancellation);
    base.autoGainControl = Boolean(prefs.autoGainControl);
    return base;
  }

  function trackStream(stream) {
    if (!stream) return stream;
    activeStreams.add(stream);
    stream.getTracks().forEach((t) => {
      t.addEventListener("ended", () => {
        if (stream.getTracks().every((tr) => tr.readyState === "ended")) {
          activeStreams.delete(stream);
        }
        updateLiveTelemetry();
      });
    });
    setTimeout(updateLiveTelemetry, 400);
    return stream;
  }

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    const origGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async function (constraints) {
      const req = constraints ? { ...constraints } : { video: true, audio: true };
      if (req.video !== undefined && req.video !== false) {
        req.video = buildVideoConstraint(req.video);
      }
      if (req.audio !== undefined && req.audio !== false) {
        req.audio = buildAudioConstraint(req.audio);
      }
      try {
        const stream = await origGetUserMedia(req);
        return trackStream(stream);
      } catch (err) {
        const fallback = constraints ? { ...constraints } : { video: true, audio: true };
        const stream = await origGetUserMedia(fallback);
        return trackStream(stream);
      }
    };
  }

  if (window.RTCPeerConnection) {
    const OrigPC = window.RTCPeerConnection;
    window.RTCPeerConnection = function (...args) {
      const pc = new OrigPC(...args);
      const origAddTrack = pc.addTrack.bind(pc);
      pc.addTrack = function (track, ...streams) {
        const sender = origAddTrack(track, ...streams);
        if (track && track.kind === "video" && sender && sender.getParameters && sender.setParameters) {
          setTimeout(async () => {
            try {
              const params = sender.getParameters();
              if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
              if (prefs.highBitrate) {
                params.encodings[0].maxBitrate = prefs.gameMode ? 1200000 : 3000000;
                params.encodings[0].maxFramerate = Number(prefs.fps) || 60;
                params.degradationPreference = "maintain-framerate";
              }
              await sender.setParameters(params);
            } catch (_) {}
          }, 500);
        }
        return sender;
      };
      return pc;
    };
    window.RTCPeerConnection.prototype = OrigPC.prototype;
  }

  async function applyLiveToActiveTracks() {
    const target = RES_MAP[prefs.resolution] || RES_MAP["1080p"];
    const targetFps = Number(prefs.fps) || 60;

    for (const stream of activeStreams) {
      for (const vTrack of stream.getVideoTracks()) {
        if (vTrack.readyState === "live") {
          try {
            await vTrack.applyConstraints({
              width: { ideal: target.width },
              height: { ideal: target.height },
              frameRate: { ideal: targetFps, max: targetFps }
            });
          } catch (_) {}
        }
      }
      for (const aTrack of stream.getAudioTracks()) {
        if (aTrack.readyState === "live") {
          try {
            await aTrack.applyConstraints({
              noiseSuppression: Boolean(prefs.noiseSuppression),
              echoCancellation: Boolean(prefs.echoCancellation),
              autoGainControl: Boolean(prefs.autoGainControl)
            });
          } catch (_) {}
        }
      }
    }
    setTimeout(updateLiveTelemetry, 300);
  }

  const style = document.createElement("style");
  style.textContent = `
    #sm-media-btn {
      position: fixed;
      left: 18px;
      bottom: 98px;
      transform: none;
      z-index: 9990;
      background: #0f172a;
      color: #e2e8f0;
      border: 1px solid #334155;
      padding: 7px 12px;
      border-radius: 9px;
      font-family: system-ui, sans-serif;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 7px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
    }
    #sm-media-btn:hover { border-color: #38bdf8; }
    .sm-media-pill {
      background: #070b14;
      color: #38bdf8;
      border: 1px solid #1e293b;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 11px;
    }
    #sm-media-panel {
      position: fixed;
      left: 18px;
      bottom: 140px;
      transform: none;
      width: 390px;
      max-width: 94vw;
      background: #0b1120;
      border: 1px solid #1e293b;
      border-radius: 12px;
      padding: 18px;
      z-index: 9992;
      display: none;
      flex-direction: column;
      gap: 12px;
      font-family: system-ui, sans-serif;
      color: #e2e8f0;
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.7);
    }
    .sm-mp-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #1e293b;
      padding-bottom: 8px;
    }
    .sm-mp-head h3 { margin: 0; font-size: 15px; color: #38bdf8; }
    .sm-mp-telemetry {
      background: #070b14;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 12px;
      color: #10b981;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .sm-mp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .sm-mp-lbl { display: block; font-size: 11px; color: #94a3b8; margin-bottom: 4px; font-weight: 600; }
    .sm-mp-sel {
      width: 100%;
      padding: 8px 10px;
      border-radius: 7px;
      border: 1px solid #334155;
      background: #070b14;
      color: #f8fafc;
      font-size: 13px;
    }
    .sm-mp-check {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #0f172a;
      border: 1px solid #1e293b;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12.5px;
      cursor: pointer;
    }
    .sm-mp-check input { accent-color: #0284c7; width: 16px; height: 16px; cursor: pointer; }
    .sm-mp-apply {
      background: #0284c7;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 10px;
      font-weight: 600;
      font-size: 13px;
      cursor: pointer;
    }
    .sm-mp-apply:hover { background: #0369a1; }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "sm-media-btn";
  btn.innerHTML = `<span>Kamera & Ses</span><span id="sm-media-pill" class="sm-media-pill">1080p • 60 FPS</span>`;
  document.body.appendChild(btn);

  const panel = document.createElement("div");
  panel.id = "sm-media-panel";
  panel.innerHTML = `
    <div class="sm-mp-head">
      <h3>Kamera Kilidi & Ses İşleme</h3>
      <button id="sm-mp-close" style="background:none;border:none;color:#94a3b8;font-size:16px;cursor:pointer;">✕</button>
    </div>
    <div class="sm-mp-telemetry">
      <span>Aktif Sensör Çıktısı:</span>
      <strong id="sm-mp-live-stat">Bekleniyor...</strong>
    </div>
    <div class="sm-mp-grid">
      <div>
        <label class="sm-mp-lbl" for="sm-mp-res">Çözünürlük Kilidi</label>
        <select id="sm-mp-res" class="sm-mp-sel">
          <option value="1080p">1080p (1920×1080)</option>
          <option value="720p">720p (1280×720)</option>
          <option value="480p">480p (854×480)</option>
        </select>
      </div>
      <div>
        <label class="sm-mp-lbl" for="sm-mp-fps">Kare Hızı (FPS)</label>
        <select id="sm-mp-fps" class="sm-mp-sel">
          <option value="60">60 FPS (Akıcı)</option>
          <option value="30">30 FPS (Standart)</option>
        </select>
      </div>
    </div>
    <label class="sm-mp-check">
      <span>Gürültü Engelleme (Noise Suppression)</span>
      <input id="sm-mp-ns" type="checkbox" />
    </label>
    <label class="sm-mp-check">
      <span>Yankı İptali (Echo Cancellation)</span>
      <input id="sm-mp-ec" type="checkbox" />
    </label>
    <label class="sm-mp-check">
      <span>Otomatik Ses Dengesi (Auto Gain)</span>
      <input id="sm-mp-agc" type="checkbox" />
    </label>
    <label class="sm-mp-check">
      <span>Oyun Modu (Düşük CPU • 720p/30fps/1.2Mbps)</span>
      <input id="sm-mp-game-mode" type="checkbox" />
    </label>
    <button id="sm-mp-apply" class="sm-mp-apply">Ayarları Kaydet ve Canlı Uygula</button>
  `;
  document.body.appendChild(panel);

  function syncFormFromPrefs() {
    document.getElementById("sm-mp-res").value = prefs.resolution;
    document.getElementById("sm-mp-fps").value = String(prefs.fps);
    document.getElementById("sm-mp-ns").checked = Boolean(prefs.noiseSuppression);
    document.getElementById("sm-mp-ec").checked = Boolean(prefs.echoCancellation);
    document.getElementById("sm-mp-agc").checked = Boolean(prefs.autoGainControl);
    document.getElementById("sm-mp-game-mode").checked = Boolean(prefs.gameMode !== false);
    const ncLabel = prefs.noiseSuppression ? "NC Açık" : "NC Kapalı";
    document.getElementById("sm-media-pill").textContent = `${prefs.resolution} • ${prefs.fps} FPS • ${ncLabel}`;
  }

  function updateLiveTelemetry() {
    const statEl = document.getElementById("sm-mp-live-stat");
    if (!statEl) return;
    let liveTrack = null;
    for (const s of activeStreams) {
      const vt = s.getVideoTracks().find((t) => t.readyState === "live");
      if (vt) { liveTrack = vt; break; }
    }
    if (!liveTrack) {
      const videos = document.querySelectorAll("video");
      for (const v of videos) {
        if (v.srcObject && v.srcObject.getVideoTracks) {
          const vt = v.srcObject.getVideoTracks().find((t) => t.readyState === "live");
          if (vt) { liveTrack = vt; trackStream(v.srcObject); break; }
        }
      }
    }
    if (liveTrack && liveTrack.getSettings) {
      const st = liveTrack.getSettings();
      const w = st.width || "?";
      const h = st.height || "?";
      const f = st.frameRate ? Math.round(st.frameRate) : "?";
      statEl.textContent = `${w}×${h} @ ${f} FPS`;
      document.getElementById("sm-media-pill").textContent = `${h}p • ${f} FPS • ${prefs.noiseSuppression ? "NC Açık" : "NC Kapalı"}`;
    } else {
      statEl.textContent = "Kamera hazır (Kilit aktif)";
    }
  }

  let telemetryTimer = null;
  function startTelemetryTimer() {
    if (telemetryTimer) return;
    telemetryTimer = setInterval(() => {
      if (panel.style.display === "flex" && !document.hidden) updateLiveTelemetry();
    }, 4000);
  }
  function stopTelemetryTimer() {
    if (telemetryTimer) {
      clearInterval(telemetryTimer);
      telemetryTimer = null;
    }
  }

  syncFormFromPrefs();

  btn.onclick = () => {
    const isOpen = panel.style.display === "flex";
    panel.style.display = isOpen ? "none" : "flex";
    if (!isOpen) {
      syncFormFromPrefs();
      updateLiveTelemetry();
      startTelemetryTimer();
    } else {
      stopTelemetryTimer();
    }
  };

  document.getElementById("sm-mp-close").onclick = () => {
    panel.style.display = "none";
    stopTelemetryTimer();
  };

  document.getElementById("sm-mp-apply").onclick = async () => {
    const gameMode = Boolean(document.getElementById("sm-mp-game-mode")?.checked);
    prefs = {
      ...prefs,
      resolution: document.getElementById("sm-mp-res").value,
      fps: Number(document.getElementById("sm-mp-fps").value),
      noiseSuppression: document.getElementById("sm-mp-ns").checked,
      echoCancellation: document.getElementById("sm-mp-ec").checked,
      autoGainControl: document.getElementById("sm-mp-agc").checked,
      gameMode,
      highBitrate: !gameMode
    };
    savePrefs(prefs);
    syncFormFromPrefs();
    await applyLiveToActiveTracks();
    const applyBtn = document.getElementById("sm-mp-apply");
    applyBtn.textContent = "Kaydedildi ve Uygulandı ✓";
    setTimeout(() => { applyBtn.textContent = "Ayarları Kaydet ve Canlı Uygula"; }, 1800);
  };
})();
setTimeout(function(){ if(!document.getElementById('sm-ver-badge')){ var s=document.createElement('script'); s.src='starmeet-version.js?t='+Date.now(); document.body.appendChild(s); } }, 500);
