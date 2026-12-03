(function () {
  const STARMEET_ICE_SERVERS = [
    { urls: "stun:stun.cloudflare.com:3478" },
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    {
      urls: [
        "turn:free.expressturn.com:3478?transport=udp",
        "turn:free.expressturn.com:3478?transport=tcp"
      ],
      username: "000000002111775318",
      credential: "ANVMal+EH+Og6l+XfcSe3Fr04w8="
    }
  ];

  window.__STARMEET_ICE_CONFIG__ = {
    iceServers: STARMEET_ICE_SERVERS,
    iceCandidatePoolSize: 6
  };

  const OrigPC = window.RTCPeerConnection;
  if (OrigPC && !OrigPC.__smIcePatched) {
    function PatchedRTCPeerConnection(config, constraints) {
      const nextConfig = Object.assign({}, config || {}, {
        iceServers: STARMEET_ICE_SERVERS,
        iceTransportPolicy: "all"
      });
      return new OrigPC(nextConfig, constraints);
    }
    PatchedRTCPeerConnection.prototype = OrigPC.prototype;
    Object.setPrototypeOf(PatchedRTCPeerConnection, OrigPC);
    PatchedRTCPeerConnection.__smIcePatched = true;
    window.RTCPeerConnection = PatchedRTCPeerConnection;
  }
})();