(function () {
  if (document.getElementById("sm-diag-btn")) return;

  const style = document.createElement("style");
  style.textContent = `
    #sm-diag-btn {
      position: fixed;
      left: 18px;
      bottom: 58px;
      z-index: 9990;
      background: #0f172a;
      color: #38bdf8;
      border: 1px solid #1e293b;
      padding: 7px 12px;
      border-radius: 9px;
      font-family: system-ui, sans-serif;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0,0,0,0.45);
    }
    #sm-diag-btn:hover { border-color: #38bdf8; }
    #sm-diag-panel {
      position: fixed;
      left: 18px;
      bottom: 98px;
      width: 390px;
      max-width: 94vw;
      background: #0b1120;
      border: 1px solid #1e293b;
      border-radius: 12px;
      padding: 14px;
      z-index: 9993;
      display: none;
      flex-direction: column;
      gap: 8px;
      font-family: system-ui, sans-serif;
      color: #e2e8f0;
      font-size: 12px;
      box-shadow: 0 18px 45px rgba(0,0,0,0.75);
    }
    .sm-dg-row {
      background: #070b14;
      border: 1px solid #1e293b;
      border-radius: 8px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .sm-dg-ok { color: #10b981; font-weight: 700; }
    .sm-dg-warn { color: #f59e0b; font-weight: 700; }
    .sm-dg-bad { color: #ef4444; font-weight: 700; }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "sm-diag-btn";
  btn.type = "button";
  btn.textContent = "Ses & Lag Teşhis";
  document.body.appendChild(btn);

  const panel = document.createElement("div");
  panel.id = "sm-diag-panel";
  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #1e293b;padding-bottom:6px;">
      <strong style="color:#38bdf8;font-size:13px;">Canlı WebRTC Ses & Ağ Analizi</strong>
      <button id="sm-dg-close" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:15px;">✕</button>
    </div>
    <div id="sm-dg-body" style="display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;">
      <div class="sm-dg-row">Aktif görüşme bağlantısı bekleniyor...</div>
    </div>
    <div style="font-size:11px;color:#94a3b8;line-height:1.4;">
      İpucu: Jitter 25 ms üzeri veya Kayıp %1 üzerindeyse İstanbul'daki kullanıcıda Wi-Fi yerine kablolu/5GHz bağlantı veya Kamera & Ses panelinden Tasarruf/720p seçimi gecikmeyi düşürür.
    </div>
  `;
  document.body.appendChild(panel);

  const trackedPCs = new Set();
  const OrigPC = window.RTCPeerConnection;
  if (OrigPC && !OrigPC.__smDiagHooked) {
    function HookedPC(...args) {
      const pc = new OrigPC(...args);
      trackedPCs.add(pc);
      pc.addEventListener("connectionstatechange", () => {
        if (pc.connectionState === "closed" || pc.connectionState === "failed") trackedPCs.delete(pc);
      });
      return pc;
    }
    HookedPC.prototype = OrigPC.prototype;
    Object.setPrototypeOf(HookedPC, OrigPC);
    HookedPC.__smDiagHooked = true;
    window.RTCPeerConnection = HookedPC;
  }

  async function collectStats() {
    const bodyEl = document.getElementById("sm-dg-body");
    if (!bodyEl) return;

    const pcs = Array.from(trackedPCs).filter(pc => pc.connectionState !== "closed");
    if (pcs.length === 0) {
      bodyEl.innerHTML = '<div class="sm-dg-row">Şu an aktif eşler arası (Peer) ses/görüntü bağlantısı yok. Odaya girip en az bir kişiyle bağlandığınızda metrikler burada görünür.</div>';
      return;
    }

    const cards = [];
    let idx = 0;
    for (const pc of pcs) {
      idx++;
      let route = "Bilinmiyor";
      let rttMs = null;
      let audioJitterMs = null;
      let audioLossPct = 0;
      let audioCodec = "Opus";

      try {
        const stats = await pc.getStats();
        const pairs = [];
        const candidates = new Map();
        const codecs = new Map();

        stats.forEach((rep) => {
          if (rep.type === "local-candidate" || rep.type === "remote-candidate") {
            candidates.set(rep.id, rep);
          } else if (rep.type === "codec") {
            codecs.set(rep.id, rep);
          } else if (rep.type === "candidate-pair" && (rep.nominated || rep.state === "succeeded")) {
            pairs.push(rep);
          }
        });

        const activePair = pairs.find(p => p.selected) || pairs[0];
        if (activePair) {
          if (typeof activePair.currentRoundTripTime === "number") {
            rttMs = Math.round(activePair.currentRoundTripTime * 1000);
          }
          const loc = candidates.get(activePair.localCandidateId);
          const rem = candidates.get(activePair.remoteCandidateId);
          const types = [loc && loc.candidateType, rem && rem.candidateType].filter(Boolean);
          if (types.includes("relay")) route = "TURN Röle (1000 GB Havuz)";
          else if (types.includes("srflx")) route = "Doğrudan P2P (NAT Geçişli)";
          else route = "Doğrudan P2P (Yerel/Açık)";
        }

        let packetsRecv = 0;
        let packetsLost = 0;
        stats.forEach((rep) => {
          if (rep.type === "inbound-rtp" && rep.kind === "audio") {
            if (typeof rep.jitter === "number") audioJitterMs = Math.round(rep.jitter * 1000);
            packetsRecv += rep.packetsReceived || 0;
            packetsLost += rep.packetsLost || 0;
            if (rep.codecId && codecs.has(rep.codecId)) {
              audioCodec = codecs.get(rep.codecId).mimeType.replace("audio/", "").toUpperCase();
            }
          }
        });

        const totalPkts = packetsRecv + packetsLost;
        if (totalPkts > 0) {
          audioLossPct = Number(((packetsLost / totalPkts) * 100).toFixed(2));
        }
      } catch (_) {}

      const badHealth = (rttMs !== null && rttMs > 140) || (audioJitterMs !== null && audioJitterMs > 30) || audioLossPct > 1.5;
      const warnHealth = !badHealth && ((rttMs !== null && rttMs > 85) || (audioJitterMs !== null && audioJitterMs > 15) || audioLossPct > 0.2);
      const badgeClass = badHealth ? "sm-dg-bad" : (warnHealth ? "sm-dg-warn" : "sm-dg-ok");
      const healthText = badHealth ? "Sorunlu / Lag Riski" : (warnHealth ? "Dalgalı" : "Sağlıklı");

      cards.push(`
        <div class="sm-dg-row">
          <div style="display:flex;justify-content:space-between;">
            <strong>Bağlantı #${idx}</strong>
            <span class="${badgeClass}">${healthText}</span>
          </div>
          <div>Yol: <strong>${route}</strong> • Ses: <strong>${audioCodec}</strong></div>
          <div>Gecikme (RTT): <strong>${rttMs !== null ? rttMs + " ms" : "Ölçülüyor"}</strong> • Jitter: <strong>${audioJitterMs !== null ? audioJitterMs + " ms" : "0 ms"}</strong> • Kayıp: <strong>%${audioLossPct}</strong></div>
        </div>
      `);
    }

    bodyEl.innerHTML = cards.join("");
  }

  btn.onclick = () => {
    const isOpen = panel.style.display === "flex";
    panel.style.display = isOpen ? "none" : "flex";
    if (!isOpen) collectStats();
  };

  document.getElementById("sm-dg-close").onclick = () => {
    panel.style.display = "none";
  };

  setInterval(() => {
    if (panel.style.display === "flex") collectStats();
  }, 1500);
})();