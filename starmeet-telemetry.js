(function () {
  const activePCs = new Set();
  const OrigRTCPeerConnection = window.RTCPeerConnection;

  if (OrigRTCPeerConnection && !OrigRTCPeerConnection.__smWrapped) {
    function WrappedRTCPeerConnection(...args) {
      const pc = new OrigRTCPeerConnection(...args);
      activePCs.add(pc);
      pc.addEventListener("connectionstatechange", () => {
        if (pc.connectionState === "closed" || pc.connectionState === "failed") {
          activePCs.delete(pc);
        }
      });
      return pc;
    }
    WrappedRTCPeerConnection.prototype = OrigRTCPeerConnection.prototype;
    Object.setPrototypeOf(WrappedRTCPeerConnection, OrigRTCPeerConnection);
    WrappedRTCPeerConnection.__smWrapped = true;
    window.RTCPeerConnection = WrappedRTCPeerConnection;
  }

  const style = document.createElement("style");
  style.textContent = `
    #sm-tele-toggle { position:fixed; left:18px; bottom:18px; z-index:9990; background:#0f172a; color:#34d399; border:1px solid #059669; padding:10px 14px; border-radius:10px; font-weight:600; font-size:13px; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,0.45); font-family:system-ui,sans-serif; }
    #sm-tele-panel { position:fixed; left:18px; bottom:66px; width:340px; background:rgba(11,17,32,0.96); border:1px solid #1e293b; border-radius:12px; z-index:9991; display:none; flex-direction:column; padding:14px; box-shadow:0 16px 40px rgba(0,0,0,0.65); font-family:ui-monospace,SFMono-Regular,Consolas,monospace; color:#e2e8f0; font-size:12px; }
    .sm-tele-head { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #1e293b; padding-bottom:8px; margin-bottom:10px; font-family:system-ui,sans-serif; }
    .sm-tele-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
    .sm-tele-box { background:#070b14; border:1px solid #1e293b; border-radius:8px; padding:8px; }
    .sm-tele-lbl { color:#64748b; font-size:10px; text-transform:uppercase; margin-bottom:3px; font-family:system-ui,sans-serif; }
    .sm-tele-val { color:#f8fafc; font-weight:700; font-size:13px; }
    .sm-ok { color:#34d399; }
    .sm-warn { color:#fbbf24; }
    .sm-bad { color:#f87171; }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "sm-tele-toggle";
  btn.textContent = "FPS & GPU Telemetri";
  document.body.appendChild(btn);

  const panel = document.createElement("div");
  panel.id = "sm-tele-panel";
  document.body.appendChild(panel);

  let isOpen = false;
  let timer = null;
  let prevBytesSent = 0;
  let prevBytesRecv = 0;
  let prevTs = 0;

  function classifyAccel(impl) {
    if (!impl) return { text: "Bekleniyor", cls: "sm-warn" };
    const low = impl.toLowerCase();
    if (low.includes("libvpx") || low.includes("openh264") || low.includes("libaom") || low.includes("ffmpeg")) {
      return { text: "Yaz\u0131l\u0131msal (" + impl + ")", cls: "sm-warn" };
    }
    return { text: "GPU Donan\u0131msal (" + impl + ")", cls: "sm-ok" };
  }

  async function collectStats() {
    if (window.peers && typeof window.peers === "object") {
      Object.values(window.peers).forEach((p) => {
        if (p && p.pc) activePCs.add(p.pc);
      });
    }

    let outRes = "-", outFps = 0, outCodec = "-", encImpl = "";
    let inRes = "-", inFps = 0, inCodec = "-", decImpl = "";
    let rttMs = "-", jitterMs = "-", pktLost = 0, dropped = 0;
    let routeType = "Bekleniyor", limitReason = "none";
    let totalSent = 0, totalRecv = 0;

    for (const pc of activePCs) {
      if (pc.connectionState === "closed") {
        activePCs.delete(pc);
        continue;
      }
      try {
        const stats = await pc.getStats();
        const codecs = {};
        const localCands = {};

        stats.forEach((r) => {
          if (r.type === "codec") codecs[r.id] = (r.mimeType || "").replace("video/", "");
          if (r.type === "local-candidate") localCands[r.id] = r.candidateType;
        });

        stats.forEach((r) => {
          if (r.type === "outbound-rtp" && r.kind === "video") {
            if (r.frameWidth && r.frameHeight) outRes = r.frameWidth + "x" + r.frameHeight;
            if (r.framesPerSecond) outFps = Math.round(r.framesPerSecond);
            if (r.codecId && codecs[r.codecId]) outCodec = codecs[r.codecId];
            if (r.encoderImplementation) encImpl = r.encoderImplementation;
            if (r.qualityLimitationReason) limitReason = r.qualityLimitationReason;
            totalSent += r.bytesSent || 0;
          }
          if (r.type === "inbound-rtp" && r.kind === "video") {
            if (r.frameWidth && r.frameHeight) inRes = r.frameWidth + "x" + r.frameHeight;
            if (r.framesPerSecond) inFps = Math.round(r.framesPerSecond);
            if (r.codecId && codecs[r.codecId]) inCodec = codecs[r.codecId];
            if (r.decoderImplementation) decImpl = r.decoderImplementation;
            if (typeof r.jitter === "number") jitterMs = (r.jitter * 1000).toFixed(1) + " ms";
            pktLost += r.packetsLost || 0;
            dropped += r.framesDropped || 0;
            totalRecv += r.bytesReceived || 0;
          }
          if (r.type === "candidate-pair" && (r.state === "succeeded" || r.nominated)) {
            if (typeof r.currentRoundTripTime === "number") {
              rttMs = Math.round(r.currentRoundTripTime * 1000) + " ms";
            }
            const cType = localCands[r.localCandidateId];
            if (cType === "relay") routeType = "TURN R\u00f6le (\u015eehirleraras\u0131)";
            else if (cType) routeType = "Do\u011frudan P2P (" + cType + ")";
          }
        });
      } catch (_) {}
    }

    // Oda henuz kurulmadiysa yerel kamera onizleme cozunurlugunu oku
    if (outRes === "-") {
      const vid = Array.from(document.querySelectorAll("video")).find((v) => v.videoWidth > 0);
      if (vid) outRes = vid.videoWidth + "x" + vid.videoHeight + " (\u00d6nizleme)";
    }

    const now = Date.now();
    let upMbps = "0.00", downMbps = "0.00";
    if (prevTs > 0 && now > prevTs) {
      const sec = (now - prevTs) / 1000;
      if (totalSent >= prevBytesSent) upMbps = (((totalSent - prevBytesSent) * 8) / sec / 1e6).toFixed(2);
      if (totalRecv >= prevBytesRecv) downMbps = (((totalRecv - prevBytesRecv) * 8) / sec / 1e6).toFixed(2);
    }
    prevBytesSent = totalSent;
    prevBytesRecv = totalRecv;
    prevTs = now;

    const enc = classifyAccel(encImpl);
    const dec = classifyAccel(decImpl);
    const limitMap = { none: "Yok (Tam Kalite)", bandwidth: "A\u011f Bant Geni\u015fli\u011fi", cpu: "CPU Y\u00fck\u00fc", other: "Di\u011fer" };

    panel.innerHTML = `
      <div class="sm-tele-head">
        <strong style="color:#34d399;font-size:13px;">Canl\u0131 Medya & GPU Telemetri</strong>
        <span style="color:#64748b;font-size:11px;">${activePCs.size} aktif hat</span>
      </div>
      <div class="sm-tele-grid">
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Giden G\u00f6r\u00fcnt\u00fc / FPS</div>
          <div class="sm-tele-val">${outRes} ${outFps ? "@ " + outFps + " FPS" : ""}</div>
        </div>
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Gelen G\u00f6r\u00fcnt\u00fc / FPS</div>
          <div class="sm-tele-val">${inRes} ${inFps ? "@ " + inFps + " FPS" : ""}</div>
        </div>
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Bitrate (Giden / Gelen)</div>
          <div class="sm-tele-val">${upMbps} / ${downMbps} Mbps</div>
        </div>
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Ping (RTT) / Jitter</div>
          <div class="sm-tele-val">${rttMs} / ${jitterMs}</div>
        </div>
        <div class="sm-tele-box" style="grid-column:span 2;">
          <div class="sm-tele-lbl">GPU Encode (${outCodec})</div>
          <div class="sm-tele-val ${enc.cls}" style="font-size:12px;">${enc.text}</div>
        </div>
        <div class="sm-tele-box" style="grid-column:span 2;">
          <div class="sm-tele-lbl">GPU Decode (${inCodec})</div>
          <div class="sm-tele-val ${dec.cls}" style="font-size:12px;">${dec.text}</div>
        </div>
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Ba\u011flant\u0131 Yolu</div>
          <div class="sm-tele-val" style="font-size:11px;">${routeType}</div>
        </div>
        <div class="sm-tele-box">
          <div class="sm-tele-lbl">Paket / Kare Kayb\u0131</div>
          <div class="sm-tele-val ${pktLost + dropped > 0 ? "sm-warn" : "sm-ok"}">${pktLost} pkt / ${dropped} frm</div>
        </div>
        <div class="sm-tele-box" style="grid-column:span 2;">
          <div class="sm-tele-lbl">Kalite K\u0131s\u0131tlamas\u0131</div>
          <div class="sm-tele-val" style="font-size:11px;">${limitMap[limitReason] || limitReason}</div>
        </div>
      </div>
    `;
  }

  btn.onclick = () => {
    isOpen = !isOpen;
    panel.style.display = isOpen ? "flex" : "none";
    if (isOpen) {
      prevTs = 0;
      collectStats();
      timer = setInterval(collectStats, 1500);
    } else {
      if (timer) clearInterval(timer);
      timer = null;
      panel.innerHTML = "";
    }
  };
})();
