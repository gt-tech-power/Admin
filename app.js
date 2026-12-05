import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// Same live Firebase project & named Firestore database as the ShieldSync Android app
const firebaseConfig = {
  apiKey: "AIzaSyDdpF5AlUz9tW8ftbySJwkKwQ17GLxaeZI",
  authDomain: "gen-lang-client-0299978172.firebaseapp.com",
  projectId: "gen-lang-client-0299978172",
  storageBucket: "gen-lang-client-0299978172.firebasestorage.app",
  messagingSenderId: "602590413575",
  appId: "1:602590413575:android:577c6da2dc2ec236313ba2"
};

const DATABASE_ID = "ai-studio-android-shieldsy-2fb6aa4d-0326-4e6e-a000-a610993e91ac";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, DATABASE_ID);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

// ---------------- I18N ----------------
const STRINGS = {
  BN: {
    tagline: "স্বচ্ছ ও সম্মতি-ভিত্তিক ওয়েব অ্যাডমিন কন্ট্রোল প্যানেল",
    authTitle: "আপনার অ্যাডমিন Google অ্যাকাউন্ট দিয়ে লগইন করুন",
    authSubtitle: "অ্যান্ড্রয়েড অ্যাপের মতোই একই লাইভ Firebase সার্ভারে যুক্ত থাকবে। কোড তৈরি করে যেকোনো রিসিভার ফোন যোগ ও কন্ট্রোল করুন।",
    signInGoogle: "Google দিয়ে সাইন ইন করুন",
    signInRedirect: "পপ-আপ ব্লক হলে Redirect দিয়ে সাইন ইন করুন",
    localHelpSummary: "লোকাল সার্ভার ও ক্রোমে Google Sign-In সমস্যার সমাধান",
    localHelpBody: `
      <div><strong>১. ফাইল ডিরেক্টলি (file://) খুলবেন না:</strong> ফোনে <span class="code-chip">Termux</span>, <span class="code-chip">Acode</span> বা পিসিতে <span class="code-chip">python3 -m http.server 8080</span> চালিয়ে ব্রাউজারে অবশ্যই <span class="code-chip">http://localhost:8080</span> ওপেন করুন।</div>
      <div><strong>২. 127.0.0.1 বা 192.168.x.x এ ব্লক হলে:</strong> একই ফোনে চালালে URL-এ <span class="code-chip">127.0.0.1</span> এর বদলে <span class="code-chip">http://localhost:8080</span> ব্যবহার করুন (Firebase ডিফল্টভাবে localhost অনুমোদন করে)।</div>
      <div><strong>৩. GitHub Pages এ পাবলিশ করলে:</strong> Firebase Console → Authentication → Settings → Authorized domains-এ আপনার <span class="code-chip">username.github.io</span> যোগ করলেই স্থায়ীভাবে কাজ করবে।</div>
    `,
    adminTitle: "অ্যাডমিন প্যানেল (Web)",
    signOut: "সাইন আউট",
    liveSync: "লাইভ সিঙ্ক",
    addDevice: "ডিভাইস যুক্ত করুন",
    pairingDesc: "রিসিভার ফোনে এই ৬-ডিজিটের কোডটি বসালে সেটি স্থায়ীভাবে আপনার অ্যাকাউন্টে যুক্ত হবে (১০ মিনিট মেয়াদ):",
    generateCode: "+ নতুন কোড",
    myDevices: "আমার ডিভাইসসমূহ",
    noDevices: "এখনো কোনো ডিভাইস যুক্ত নেই। উপরে '+ নতুন কোড' চেপে রিসিভার অ্যাপে কোড দিন।",
    selectDeviceTitle: "একটি ডিভাইস নির্বাচন করুন",
    selectDeviceDesc: "বাম পাশের তালিকা থেকে যেকোনো যুক্ত ডিভাইস সিলেক্ট করলে রিমোট কন্ট্রোল, লাইভ ভিউ, ডেটা ও অডিট লগ দেখাবে।",
    tabs: {
      CONTROLS: "কন্ট্রোল",
      LIVE_VIEW: "লাইভ ভিউ",
      ANALYTICS: "ডেটা ও অ্যাপ",
      HEALTH_LOGS: "হেলথ ও লগ"
    },
    online: "অনলাইন",
    offline: "অফলাইন",
    paused: "মালিক কর্তৃক বিরতি",
    flashlight: "ফ্ল্যাশলাইট",
    lockScreen: "স্ক্রিন লক",
    siren: "সাইরেন অ্যালার্ম",
    syncNow: "সিঙ্ক করুন",
    volMedia: "মিডিয়া ভলিউম",
    volRing: "রিংটোন ভলিউম",
    brightness: "স্ক্রিন ব্রাইটনেস",
    ttsTitle: "ভয়েস মেসেজ (TTS)",
    ttsHint: "রিসিভার ফোনের স্পিকারে বলার জন্য মেসেজ লিখুন...",
    sendSpeech: "স্পিকারে শোনান",
    lostTitle: "লস্ট মোড (Lost Mode)",
    lostHint: "লক স্ক্রিনে দেখানোর জরুরি মেসেজ ও নম্বর লিখুন...",
    activateLost: "লস্ট মোড চালু করুন",
    disableLost: "লস্ট মোড বন্ধ করুন",
    drawTitle: "রিমোট ড্রয়িং ও হাইলাইট",
    drawHint: "নিচের স্ক্রিন প্যাডে ক্লিক/ট্যাপ করলে রিসিভার ফোনের স্ক্রিনে সাথে সাথে হাইলাইট বৃত্ত দেখাবে",
    clearHighlight: "হাইলাইট মুছুন",
    liveTitle: "লাইভ স্ক্রিন ও ক্যামেরা প্রিভিউ",
    micLevel: "মাইক্রোফোন লেভেল",
    reqScreen: "স্ক্রিন শেয়ার রিকোয়েস্ট",
    stopStream: "বন্ধ করুন",
    camBack: "ব্যাক ক্যামেরা",
    camFront: "ফ্রন্ট ক্যামেরা",
    battery: "ব্যাটারি",
    ram: "র‍্যাম",
    storage: "স্টোরেজ",
    location: "লোকেশন",
    liveSpeed: "রিয়েল-টাইম নেটওয়ার্ক স্পিড",
    dlSpeed: "ডাউনলোড স্পিড",
    ulSpeed: "আপলোড স্পিড",
    dailyData: "আজকের ডেটা ব্যবহার (Wi-Fi ও Mobile)",
    wifiDl: "Wi-Fi ডাউনলোড",
    wifiUl: "Wi-Fi আপলোড",
    mobDl: "মোবাইল ডাউনলোড",
    mobUl: "মোবাইল আপলোড",
    totalToday: "আজকের মোট ডেটা",
    retentionTitle: "অটো-ডিলিট রিটেনশন টাইমার",
    daysUnit: "দিন পর অটো-ডিলিট",
    appUsage: "প্রতি অ্যাপের ব্যবহার ও ডেটা",
    noUsageYet: "রিসিভার ফোনে Usage Access চালু থাকলে এখানে প্রতিটি অ্যাপের সময় ও ডেটা দেখাবে।",
    permHealth: "পারমিশন হেলথ মনিটর",
    healthy: "সুরক্ষিত",
    issues: "সমস্যা",
    unlinkDevice: "ডিভাইস সংযোগ বিচ্ছিন্ন করুন",
    recentCmds: "সাম্প্রতিক রিমোট কমান্ড স্ট্যাটাস",
    auditLogs: "স্বচ্ছতা ও অ্যাক্টিভিটি অডিট লগ",
    noLogs: "এখনো কোনো লগ নেই।"
  },
  EN: {
    tagline: "Transparent Consent-Based Web Admin Control Panel",
    authTitle: "Sign in with your Admin Google Account",
    authSubtitle: "Connected to the same live Firebase backend as your Android app. Generate pairing codes and manage all linked phones from Chrome.",
    signInGoogle: "Sign in with Google",
    signInRedirect: "Popup blocked? Sign in via Redirect",
    localHelpSummary: "Local Server & Chrome Google Sign-In Fix Guide",
    localHelpBody: `
      <div><strong>1. Never open via file://:</strong> Start a local server (e.g. <span class="code-chip">python3 -m http.server 8080</span>) and open <span class="code-chip">http://localhost:8080</span> in Chrome.</div>
      <div><strong>2. Blocked on 127.0.0.1 or LAN IP?</strong> Always use <span class="code-chip">http://localhost:8080</span> on the same phone/PC — Firebase Auth pre-authorizes <span class="code-chip">localhost</span> by default.</div>
      <div><strong>3. Publishing on GitHub Pages:</strong> Add <span class="code-chip">username.github.io</span> in Firebase Console → Authentication → Settings → Authorized domains.</div>
    `,
    adminTitle: "Web Admin Panel",
    signOut: "Sign Out",
    liveSync: "Live Sync",
    addDevice: "Add Device",
    pairingDesc: "Enter this 6-digit code in the Receiver app to permanently link it to your Gmail (valid 10 min):",
    generateCode: "+ New Code",
    myDevices: "My Devices",
    noDevices: "No paired devices yet. Click '+ New Code' above and enter it in the Receiver app.",
    selectDeviceTitle: "Select a Device",
    selectDeviceDesc: "Pick any paired Receiver device on the left to open remote controls, live view, data analytics, and audit logs.",
    tabs: {
      CONTROLS: "Controls",
      LIVE_VIEW: "Live View",
      ANALYTICS: "Data & Apps",
      HEALTH_LOGS: "Health & Logs"
    },
    online: "Online",
    offline: "Offline",
    paused: "Paused by Owner",
    flashlight: "Flashlight",
    lockScreen: "Lock Screen",
    siren: "Siren Alarm",
    syncNow: "Sync Now",
    volMedia: "Media Volume",
    volRing: "Ring Volume",
    brightness: "Brightness",
    ttsTitle: "Voice Alert (TTS)",
    ttsHint: "Type a message to speak on Receiver speaker...",
    sendSpeech: "Speak Now",
    lostTitle: "Lost Mode",
    lostHint: "Emergency lock banner & contact info...",
    activateLost: "Activate Lost Mode",
    disableLost: "Disable Lost Mode",
    drawTitle: "Remote Drawing & Highlight",
    drawHint: "Click or tap anywhere on the screen pad below to project a highlight ring on the Receiver phone",
    clearHighlight: "Clear Highlight",
    liveTitle: "Live Screen & Camera Preview",
    micLevel: "Mic Input Level",
    reqScreen: "Request Screen Share",
    stopStream: "Stop",
    camBack: "Back Camera",
    camFront: "Front Camera",
    battery: "Battery",
    ram: "RAM",
    storage: "Storage",
    location: "Location",
    liveSpeed: "Real-Time Network Speed",
    dlSpeed: "Download",
    ulSpeed: "Upload",
    dailyData: "Today's Data Usage (Wi-Fi & Mobile)",
    wifiDl: "Wi-Fi DL",
    wifiUl: "Wi-Fi UL",
    mobDl: "Mobile DL",
    mobUl: "Mobile UL",
    totalToday: "Total Today",
    retentionTitle: "Auto-Delete Retention Timer",
    daysUnit: "days auto-delete",
    appUsage: "Per-App Screen Time & Data",
    noUsageYet: "Grant Usage Access on Receiver to populate per-app screen time & data.",
    permHealth: "Permission Health Monitor",
    healthy: "Healthy",
    issues: "Issues",
    unlinkDevice: "Disconnect Device",
    recentCmds: "Recent Command Status",
    auditLogs: "Transparency & Audit Log",
    noLogs: "No logs recorded yet."
  }
};

// ---------------- STATE ----------------
const state = {
  lang: localStorage.getItem("shieldsync_web_lang") || "BN",
  user: null,
  devices: [],
  selectedDeviceId: localStorage.getItem("shieldsync_web_selected_dev") || null,
  activeTab: "CONTROLS",
  pairingCode: null,
  pairingTimerInterval: null,
  unsubDevices: null,
  unsubDetail: []
};

// ---------------- HELPERS ----------------
const $ = (id) => document.getElementById(id);

function showToast(msg) {
  $("toast-message").textContent = msg;
  $("toast-banner").classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => $("toast-banner").classList.add("hidden"), 4200);
}

function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  const kb = b / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function formatSpeed(bps) {
  return `${formatBytes(bps)}/s`;
}

function formatDurationMs(ms) {
  const totalSec = Math.floor((Number(ms) || 0) / 1000);
  const mins = Math.floor(totalSec / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  if (mins > 0) return `${mins}m ${totalSec % 60}s`;
  return `${totalSec}s`;
}

function genId(prefix) {
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return `${prefix}_${Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function checkLocalEnvironment() {
  const box = $("env-warning-box");
  const { protocol, hostname, port } = window.location;
  const bn = state.lang === "BN";

  if (protocol === "file:") {
    box.classList.remove("hidden");
    box.innerHTML = bn
      ? `⚠️ <strong>সতর্কতা:</strong> আপনি ফাইলটি সরাসরি <span class="code-chip">file://</span> দিয়ে খুলেছেন। Google Sign-In নিরাপত্তার কারণে <span class="code-chip">file://</span> ব্লক করে। ফোনে/পিসিতে লোকাল সার্ভার চালু করে <span class="code-chip">http://localhost:8080</span> ওপেন করুন।`
      : `⚠️ <strong>Notice:</strong> Opened via <span class="code-chip">file://</span>. Google Sign-In blocks <span class="code-chip">file://</span>. Start a local HTTP server and open <span class="code-chip">http://localhost:8080</span>.`;
    return;
  }

  if (hostname === "127.0.0.1" || hostname === "0.0.0.0") {
    const fixedUrl = `${protocol}//localhost${port ? ":" + port : ""}${window.location.pathname}`;
    box.classList.remove("hidden");
    box.innerHTML = "";
    const msg = document.createElement("div");
    msg.innerHTML = bn
      ? `💡 লোকাল সার্ভারে <span class="code-chip">${hostname}</span> বদলে <span class="code-chip">localhost</span> ব্যবহার করলে Google Sign-In ব্লক হবে না:`
      : `💡 Switch from <span class="code-chip">${hostname}</span> to <span class="code-chip">localhost</span> so Google Sign-In works immediately:`;
    const switchBtn = document.createElement("button");
    switchBtn.type = "button";
    switchBtn.className = "btn btn-mini";
    switchBtn.style.marginTop = "8px";
    switchBtn.textContent = bn ? "localhost এ যান →" : "Switch to localhost →";
    switchBtn.onclick = () => { window.location.href = fixedUrl; };
    box.appendChild(msg);
    box.appendChild(switchBtn);
    return;
  }

  const isPrivateLan = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(hostname);
  if (isPrivateLan) {
    box.classList.remove("hidden");
    box.innerHTML = bn
      ? `⚠️ লোকাল IP (<span class="code-chip">${hostname}</span>)-এ Chrome Google Sign-In ব্লক করতে পারে। একই ফোনে বা পিসিতে লোকাল সার্ভার চালালে <span class="code-chip">http://localhost${port ? ":" + port : ""}</span> ওপেন করুন, অথবা Firebase Console → Authorized domains-এ <span class="code-chip">${hostname}</span> যোগ করুন।`
      : `⚠️ Chrome / Firebase blocks Google Sign-In on raw LAN IPs (<span class="code-chip">${hostname}</span>). Open <span class="code-chip">http://localhost${port ? ":" + port : ""}</span> on the host device or add this IP to Firebase Authorized domains.`;
    return;
  }

  box.classList.add("hidden");
}

function applyTranslations() {
  const t = STRINGS[state.lang] || STRINGS.BN;
  document.documentElement.lang = state.lang === "BN" ? "bn" : "en";

  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === state.lang);
  });

  $("auth-tagline").textContent = t.tagline;
  $("auth-title").textContent = t.authTitle;
  $("auth-subtitle").textContent = t.authSubtitle;
  $("btn-google-signin-text").textContent = t.signInGoogle;
  $("btn-google-redirect-text").textContent = t.signInRedirect;
  $("local-help-summary").textContent = t.localHelpSummary;
  $("local-help-body").innerHTML = t.localHelpBody;

  $("nav-admin-title").textContent = t.adminTitle;
  $("nav-live-sync-label").textContent = t.liveSync;
  $("btn-signout-text").textContent = t.signOut;
  $("lbl-add-device").textContent = t.addDevice;
  $("lbl-pairing-desc").textContent = t.pairingDesc;
  $("btn-generate-code-text").textContent = t.generateCode;
  $("lbl-my-devices").textContent = t.myDevices;
  $("lbl-select-device-title").textContent = t.selectDeviceTitle;
  $("lbl-select-device-desc").textContent = t.selectDeviceDesc;

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.textContent = t.tabs[btn.dataset.tab] || btn.dataset.tab;
  });

  $("lbl-flashlight").textContent = t.flashlight;
  $("lbl-lock").textContent = t.lockScreen;
  $("lbl-siren").textContent = t.siren;
  $("lbl-sync").textContent = t.syncNow;
  $("lbl-vol-media").textContent = t.volMedia;
  $("lbl-vol-ring").textContent = t.volRing;
  $("lbl-brightness").textContent = t.brightness;
  $("lbl-tts-title").textContent = t.ttsTitle;
  $("input-tts").placeholder = t.ttsHint;
  $("btn-send-tts").textContent = t.sendSpeech;
  $("lbl-lost-title").textContent = t.lostTitle;
  $("input-lost-msg").placeholder = t.lostHint;
  $("lbl-draw-title").textContent = t.drawTitle;
  $("lbl-draw-hint").textContent = t.drawHint;
  $("btn-clear-highlight").textContent = t.clearHighlight;

  $("lbl-live-title").textContent = t.liveTitle;
  $("lbl-mic-level").textContent = t.micLevel;
  $("btn-req-screen").textContent = t.reqScreen;
  $("btn-stop-stream").textContent = t.stopStream;
  $("btn-cam-back").textContent = t.camBack;
  $("btn-cam-front").textContent = t.camFront;
  $("lbl-stat-battery").textContent = t.battery;
  $("lbl-stat-ram").textContent = t.ram;
  $("lbl-stat-storage").textContent = t.storage;
  $("lbl-stat-location").textContent = t.location;

  $("lbl-live-speed").textContent = t.liveSpeed;
  $("lbl-dl-speed").textContent = t.dlSpeed;
  $("lbl-ul-speed").textContent = t.ulSpeed;
  $("lbl-daily-data").textContent = t.dailyData;
  $("lbl-wifi-dl").textContent = t.wifiDl;
  $("lbl-wifi-ul").textContent = t.wifiUl;
  $("lbl-mob-dl").textContent = t.mobDl;
  $("lbl-mob-ul").textContent = t.mobUl;
  $("lbl-total-today").textContent = t.totalToday;
  $("lbl-retention-title").textContent = t.retentionTitle;
  $("lbl-app-usage").textContent = t.appUsage;

  $("lbl-perm-health").textContent = t.permHealth;
  $("btn-unlink-device").textContent = t.unlinkDevice;
  $("lbl-recent-cmds").textContent = t.recentCmds;
  $("lbl-audit-logs").textContent = t.auditLogs;

  checkLocalEnvironment();
  renderDevicesList();
  renderSelectedDeviceDetails();
}

// ---------------- AUTH ----------------
function showAuthError(err) {
  const box = $("auth-error-box");
  const code = err?.code || "";
  const host = window.location.hostname || "localhost";
  const bn = state.lang === "BN";

  box.classList.remove("hidden");
  if (code === "auth/unauthorized-domain") {
    box.innerHTML = bn
      ? `<strong>ডোমেইন অনুমোদিত নয় (${host}):</strong><br/>১) Firebase Console → Authentication → Settings → <strong>Authorized domains</strong>-এ গিয়ে <span class="code-chip">${host}</span> যোগ করুন।<br/>২) অথবা লোকাল সার্ভারে <span class="code-chip">http://localhost:${window.location.port || "8080"}</span> দিয়ে খুলুন।`
      : `<strong>Unauthorized Domain (${host}):</strong><br/>Add <span class="code-chip">${host}</span> in Firebase Console → Authentication → Settings → Authorized domains, or run via <span class="code-chip">http://localhost:${window.location.port || "8080"}</span>.`;
  } else if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request" || code === "auth/internal-error") {
    $("btn-google-redirect").classList.remove("hidden");
    box.textContent = bn
      ? "পপ-আপ লগইন সম্পন্ন হয়নি। নিচের Redirect বাটন চেপে সাইন ইন করুন।"
      : "Popup sign-in was blocked or interrupted. Use the Redirect Sign-In button below.";
  } else if (code === "auth/operation-not-supported-in-this-environment") {
    box.textContent = bn
      ? "file:// প্রোটোকলে সাইন ইন সাপোর্ট করে না। লোকাল সার্ভার (http://localhost) বা GitHub Pages (https://) থেকে খুলুন।"
      : "Unsupported environment (likely file://). Open over http://localhost or https://.";
  } else {
    box.textContent = err?.message || String(err);
  }
}

async function handleSignIn(useRedirect = false) {
  $("auth-error-box").classList.add("hidden");
  const btn = $("btn-google-signin");
  btn.disabled = true;
  try {
    await setPersistence(auth, browserLocalPersistence);
    if (useRedirect) {
      await signInWithRedirect(auth, googleProvider);
    } else {
      await signInWithPopup(auth, googleProvider);
    }
  } catch (err) {
    showAuthError(err);
  } finally {
    btn.disabled = false;
  }
}

// ---------------- FIRESTORE SUBSCRIPTIONS ----------------
function clearDetailListeners() {
  state.unsubDetail.forEach((fn) => { try { fn(); } catch (_) {} });
  state.unsubDetail = [];
}

function clearAllListeners() {
  if (state.unsubDevices) {
    try { state.unsubDevices(); } catch (_) {}
    state.unsubDevices = null;
  }
  clearDetailListeners();
}

function subscribeAdminDevices(user) {
  clearAllListeners();
  const q = query(collection(db, "devices"), where("authorizedAdminUid", "==", user.uid));
  state.unsubDevices = onSnapshot(
    q,
    (snap) => {
      state.devices = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.online === true ? 1 : 0) - (a.online === true ? 1 : 0));

      $("device-count-badge").textContent = String(state.devices.length);

      // Keep selected device synced or auto-select if saved ID exists
      if (state.selectedDeviceId) {
        const stillThere = state.devices.some((d) => d.id === state.selectedDeviceId);
        if (!stillThere) {
          state.selectedDeviceId = null;
          localStorage.removeItem("shieldsync_web_selected_dev");
          clearDetailListeners();
        }
      }
      renderDevicesList();
      renderSelectedDeviceDetails();
    },
    (err) => showToast(`Devices sync error: ${err.message}`)
  );
}

function selectDevice(deviceId) {
  state.selectedDeviceId = deviceId;
  if (deviceId) {
    localStorage.setItem("shieldsync_web_selected_dev", deviceId);
    document.querySelector(".workspace-grid").classList.add("mobile-detail-open");
    subscribeSelectedDeviceStreams(deviceId);
  } else {
    localStorage.removeItem("shieldsync_web_selected_dev");
    document.querySelector(".workspace-grid").classList.remove("mobile-detail-open");
    clearDetailListeners();
  }
  renderDevicesList();
  renderSelectedDeviceDetails();
}

function subscribeSelectedDeviceStreams(deviceId) {
  clearDetailListeners();
  if (!state.user || !deviceId) return;
  const uid = state.user.uid;

  // 1. Live Stream Frame
  const u1 = onSnapshot(doc(db, "devices", deviceId, "live_stream", "latest"), (snap) => {
    renderLiveStream(snap.exists() ? snap.data() : null);
  });

  // 2. Daily Usage (must filter by adminUid to match firestore.rules)
  const u2 = onSnapshot(
    query(collection(db, "devices", deviceId, "daily_usage"), where("adminUid", "==", uid)),
    (snap) => {
      const list = snap.docs.map((d) => d.data()).sort((a, b) => (b.dateKey || "").localeCompare(a.dateKey || ""));
      renderDailyUsage(list[0] || null);
    }
  );

  // 3. Audit Logs (must filter by adminUid)
  const u3 = onSnapshot(
    query(collection(db, "devices", deviceId, "audit_logs"), where("adminUid", "==", uid)),
    (snap) => {
      const logs = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        .slice(0, 40);
      renderAuditLogs(logs);
    }
  );

  // 4. Recent Commands (must filter by adminUid)
  const u4 = onSnapshot(
    query(collection(db, "devices", deviceId, "commands"), where("adminUid", "==", uid)),
    (snap) => {
      const cmds = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
        .slice(0, 12);
      renderRecentCommands(cmds);
    }
  );

  state.unsubDetail = [u1, u2, u3, u4];
}

// ---------------- RENDERING ----------------
function renderDevicesList() {
  const container = $("devices-list");
  const t = STRINGS[state.lang] || STRINGS.BN;
  container.innerHTML = "";

  if (state.devices.length === 0) {
    const empty = document.createElement("div");
    empty.className = "glass-card";
    const p = document.createElement("p");
    p.className = "card-desc";
    p.textContent = t.noDevices;
    empty.appendChild(p);
    container.appendChild(empty);
    return;
  }

  for (const dev of state.devices) {
    const card = document.createElement("div");
    const missingTotal = (dev.missingPermissions?.length || 0) + (dev.stalePermissions?.length || 0);
    let glowClass = "";
    if (dev.lostModeActive) glowClass = "glow-coral";
    else if (missingTotal > 0) glowClass = "glow-amber";
    else if (dev.online) glowClass = "glow-cyan";

    card.className = `glass-card device-card ${glowClass} ${state.selectedDeviceId === dev.id ? "selected" : ""}`;
    card.onclick = () => selectDevice(dev.id);

    const topRow = document.createElement("div");
    topRow.className = "row-between";

    const titleWrap = document.createElement("div");
    titleWrap.className = "row-gap";
    const dot = document.createElement("span");
    dot.className = "dot-online";
    dot.style.background = dev.online ? "var(--emerald)" : "var(--text-muted)";
    dot.style.boxShadow = dev.online ? "0 0 10px var(--emerald)" : "none";

    const nameBlock = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.className = "device-title";
    nameEl.textContent = dev.deviceName || "Android Device";
    const metaEl = document.createElement("div");
    metaEl.className = "device-meta";
    metaEl.textContent = `${dev.deviceModel || "Android"} • ${dev.ownerEmail || ""}`;
    nameBlock.append(nameEl, metaEl);

    titleWrap.append(dot, nameBlock);

    const arrow = document.createElement("span");
    arrow.className = "accent-cyan";
    arrow.textContent = "→";
    topRow.append(titleWrap, arrow);

    const badges = document.createElement("div");
    badges.className = "badges-row";

    const bat = document.createElement("span");
    bat.className = `pill-badge ${(dev.batteryLevel || 0) <= 20 ? "badge-coral" : "badge-emerald"}`;
    bat.textContent = `${dev.batteryCharging ? "⚡" : "🔋"} ${dev.batteryLevel ?? 0}%`;

    const spd = document.createElement("span");
    spd.className = "pill-badge badge-cyan mono";
    spd.textContent = `↓ ${formatSpeed(dev.rxSpeedBps)}`;

    const health = document.createElement("span");
    health.className = `pill-badge ${missingTotal > 0 ? "badge-amber" : "badge-emerald"}`;
    health.textContent = missingTotal > 0 ? `⚠ ${missingTotal}` : `✓ ${t.healthy}`;

    badges.append(bat, spd, health);
    card.append(topRow, badges);
    container.appendChild(card);
  }
}

function getSelectedDevice() {
  return state.devices.find((d) => d.id === state.selectedDeviceId) || null;
}

function renderSelectedDeviceDetails() {
  const dev = getSelectedDevice();
  const t = STRINGS[state.lang] || STRINGS.BN;

  if (!dev) {
    $("detail-empty-state").classList.remove("hidden");
    $("detail-content").classList.add("hidden");
    return;
  }

  $("detail-empty-state").classList.add("hidden");
  $("detail-content").classList.remove("hidden");

  $("det-device-name").textContent = dev.deviceName || "Android Device";
  $("det-device-meta").textContent = `${dev.deviceModel || ""} • ${dev.androidVersion || ""} • ${dev.ownerEmail || ""}`;

  const badge = $("det-status-badge");
  if (dev.pausedByOwner) {
    badge.className = "pill-badge badge-amber";
    badge.textContent = t.paused;
  } else if (dev.online) {
    badge.className = "pill-badge badge-emerald";
    badge.textContent = t.online;
  } else {
    badge.className = "pill-badge";
    badge.textContent = t.offline;
  }

  // Quick Tiles
  $("act-flashlight").classList.toggle("active", !!dev.flashlightOn);
  $("val-flashlight").textContent = dev.flashlightOn ? "ON" : "OFF";

  $("act-siren").classList.toggle("active-danger", !!dev.sirenActive);
  $("val-siren").textContent = dev.sirenActive ? "ACTIVE" : "OFF";

  // Sliders (update when not actively dragging)
  if (document.activeElement !== $("slider-media")) {
    $("slider-media").value = dev.mediaVolumePct ?? 50;
    $("val-vol-media").textContent = `${dev.mediaVolumePct ?? 50}%`;
  }
  if (document.activeElement !== $("slider-ring")) {
    $("slider-ring").value = dev.ringVolumePct ?? 50;
    $("val-vol-ring").textContent = `${dev.ringVolumePct ?? 50}%`;
  }
  if (document.activeElement !== $("slider-brightness")) {
    $("slider-brightness").value = dev.brightnessPct ?? 50;
    $("val-brightness").textContent = `${dev.brightnessPct ?? 50}%`;
  }

  // Lost Mode
  $("lost-mode-card").classList.toggle("glow-coral", !!dev.lostModeActive);
  if (document.activeElement !== $("input-lost-msg") && dev.lostModeMessage) {
    $("input-lost-msg").value = dev.lostModeMessage;
  }
  const lostBtn = $("btn-lost-mode");
  lostBtn.textContent = dev.lostModeActive ? t.disableLost : t.activateLost;
  lostBtn.className = `btn btn-full ${dev.lostModeActive ? "btn-primary" : "btn-danger"}`;

  // Hardware Stats & Speed
  $("val-stat-battery").textContent = `${dev.batteryLevel ?? 0}% (${Number(dev.batteryTempC || 0).toFixed(1)}°C)`;
  $("val-stat-ram").textContent = `${dev.ramUsedMb ?? 0}/${dev.ramTotalMb ?? 0} MB`;
  $("val-stat-storage").textContent = `${formatBytes(dev.storageUsedBytes)} / ${formatBytes(dev.storageTotalBytes)}`;

  const lat = Number(dev.latitude || 0);
  const lon = Number(dev.longitude || 0);
  const locEl = $("val-stat-location");
  locEl.innerHTML = "";
  if (lat === 0 && lon === 0) {
    locEl.textContent = "Unavailable";
  } else {
    const link = document.createElement("a");
    link.href = `https://maps.google.com/?q=${lat},${lon}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "accent-amber";
    link.textContent = `${lat.toFixed(4)}, ${lon.toFixed(4)} ↗`;
    locEl.appendChild(link);
  }

  $("val-dl-speed").textContent = formatSpeed(dev.rxSpeedBps);
  $("val-ul-speed").textContent = formatSpeed(dev.txSpeedBps);

  // Retention
  const retDays = Number(dev.retentionDays || 30);
  $("val-retention-days").textContent = `${retDays} ${t.daysUnit}`;
  document.querySelectorAll(".ret-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.days) === retDays);
  });

  // Permission Health
  const missing = dev.missingPermissions || [];
  const stale = dev.stalePermissions || [];
  const totalIssues = missing.length + stale.length;
  $("perm-health-card").className = `glass-card stack-gap ${totalIssues === 0 ? "glow-emerald" : "glow-amber"}`;
  const permBadge = $("val-perm-badge");
  permBadge.className = `pill-badge ${totalIssues === 0 ? "badge-emerald" : "badge-amber"}`;
  permBadge.textContent = totalIssues === 0 ? t.healthy : `${totalIssues} ${t.issues}`;

  const missEl = $("val-perm-missing");
  if (missing.length > 0) {
    missEl.classList.remove("hidden");
    missEl.textContent = `Missing: ${missing.join(", ")}`;
  } else {
    missEl.classList.add("hidden");
  }

  const staleEl = $("val-perm-stale");
  if (stale.length > 0) {
    staleEl.classList.remove("hidden");
    staleEl.textContent = `Needs Off/On Toggle: ${stale.join(", ")}`;
  } else {
    staleEl.classList.add("hidden");
  }
}

function renderLiveStream(frame) {
  const img = $("live-frame-img");
  const idle = $("live-idle-text");
  const badge = $("live-source-badge");

  if (!frame) {
    badge.textContent = "IDLE";
    img.classList.add("hidden");
    idle.classList.remove("hidden");
    idle.textContent = "Stream Idle";
    $("val-mic-db").textContent = "0.0 dB";
    $("bar-mic-db").style.width = "0%";
    return;
  }

  badge.textContent = frame.sourceType || "IDLE";
  const dbVal = Number(frame.micDb || 0);
  $("val-mic-db").textContent = `${dbVal.toFixed(1)} dB`;
  $("bar-mic-db").style.width = `${Math.max(0, Math.min(100, dbVal))}%`;

  if (frame.frameBase64) {
    img.src = `data:image/jpeg;base64,${frame.frameBase64}`;
    img.classList.remove("hidden");
    idle.classList.add("hidden");
  } else {
    img.classList.add("hidden");
    idle.classList.remove("hidden");
    idle.textContent = frame.active ? `Waiting for frame (${frame.sourceType})...` : "Stream Idle";
  }
}

function renderDailyUsage(summary) {
  const t = STRINGS[state.lang] || STRINGS.BN;
  $("val-wifi-dl").textContent = formatBytes(summary?.wifiRxBytes || 0);
  $("val-wifi-ul").textContent = formatBytes(summary?.wifiTxBytes || 0);
  $("val-mob-dl").textContent = formatBytes(summary?.mobileRxBytes || 0);
  $("val-mob-ul").textContent = formatBytes(summary?.mobileTxBytes || 0);
  $("val-total-today").textContent = formatBytes(summary?.totalBytes || 0);

  const list = $("top-apps-list");
  list.innerHTML = "";
  const apps = summary?.topApps || [];
  if (apps.length === 0) {
    const card = document.createElement("div");
    card.className = "glass-card";
    const p = document.createElement("p");
    p.className = "card-desc";
    p.textContent = t.noUsageYet;
    card.appendChild(p);
    list.appendChild(card);
    return;
  }

  const maxFg = Math.max(1, ...apps.map((a) => Number(a.foregroundMs || 0)));
  for (const appItem of apps) {
    const card = document.createElement("div");
    card.className = "glass-card stack-xs";

    const row = document.createElement("div");
    row.className = "row-between";
    const name = document.createElement("strong");
    name.textContent = appItem.appName || appItem.packageName || "App";
    const dur = document.createElement("span");
    dur.className = "mono accent-cyan";
    dur.textContent = formatDurationMs(appItem.foregroundMs);
    row.append(name, dur);

    const track = document.createElement("div");
    track.className = "progress-track";
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = `${Math.max(3, Math.min(100, ((appItem.foregroundMs || 0) / maxFg) * 100))}%`;
    track.appendChild(fill);

    const sub = document.createElement("div");
    sub.className = "device-meta mono";
    sub.textContent = `Total: ${formatBytes(appItem.totalBytes)} • Wi-Fi ↓${formatBytes(appItem.wifiRxBytes)} ↑${formatBytes(appItem.wifiTxBytes)} • Mob ↓${formatBytes(appItem.mobileRxBytes)}`;

    card.append(row, track, sub);
    list.appendChild(card);
  }
}

function renderRecentCommands(cmds) {
  const list = $("commands-list");
  list.innerHTML = "";
  if (cmds.length === 0) {
    const c = document.createElement("div");
    c.className = "glass-card";
    c.textContent = "—";
    list.appendChild(c);
    return;
  }
  for (const cmd of cmds) {
    const card = document.createElement("div");
    card.className = "glass-card stack-xs";
    const row = document.createElement("div");
    row.className = "row-between";
    const title = document.createElement("strong");
    title.className = "accent-cyan mono";
    title.textContent = cmd.type;
    const st = document.createElement("span");
    const ok = cmd.status === "EXECUTED";
    st.className = `pill-badge ${ok ? "badge-emerald" : cmd.status === "PENDING" ? "badge-amber" : "badge-coral"}`;
    st.textContent = cmd.status;
    row.append(title, st);
    const msg = document.createElement("div");
    msg.className = "card-desc";
    msg.textContent = cmd.resultMessage || (cmd.status === "PENDING" ? "Waiting for Receiver..." : "");
    card.append(row, msg);
    list.appendChild(card);
  }
}

function renderAuditLogs(logs) {
  const t = STRINGS[state.lang] || STRINGS.BN;
  const list = $("audit-logs-list");
  list.innerHTML = "";
  if (logs.length === 0) {
    const card = document.createElement("div");
    card.className = "glass-card";
    const p = document.createElement("p");
    p.className = "card-desc";
    p.textContent = t.noLogs;
    card.appendChild(p);
    list.appendChild(card);
    return;
  }
  for (const log of logs) {
    const card = document.createElement("div");
    card.className = "glass-card stack-xs";
    const row = document.createElement("div");
    row.className = "row-between";
    const action = document.createElement("strong");
    action.className = "accent-cyan";
    action.textContent = log.action || "EVENT";
    const status = document.createElement("span");
    status.className = "pill-badge badge-emerald";
    status.textContent = log.status || "OK";
    row.append(action, status);
    const detail = document.createElement("div");
    detail.className = "card-desc";
    detail.textContent = log.detail || "";
    card.append(row, detail);
    list.appendChild(card);
  }
}

// ---------------- FIRESTORE ACTIONS ----------------
async function generatePairingCode() {
  if (!state.user) return;
  const btn = $("btn-generate-code");
  btn.disabled = true;
  try {
    const code = String(Math.floor(100000 + Math.random() * 899999));
    const expiresAtMs = Date.now() + 10 * 60 * 1000;
    const safeEmail = (state.user.email || "admin@shieldsync.app").slice(0, 200);
    const safeName = (state.user.displayName || "").slice(0, 120);

    await setDoc(doc(db, "pairing_codes", code), {
      adminUid: state.user.uid,
      adminEmail: safeEmail,
      adminName: safeName,
      expiresAtMs,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    state.pairingCode = { code, expiresAtMs };
    $("pairing-code-value").textContent = code;
    $("pairing-code-display").classList.remove("hidden");

    clearInterval(state.pairingTimerInterval);
    const tickTimer = () => {
      const rem = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
      const m = String(Math.floor(rem / 60)).padStart(2, "0");
      const s = String(rem % 60).padStart(2, "0");
      $("pairing-code-timer").textContent = `${m}:${s}`;
      if (rem <= 0) clearInterval(state.pairingTimerInterval);
    };
    tickTimer();
    state.pairingTimerInterval = setInterval(tickTimer, 1000);
    showToast(state.lang === "BN" ? `নতুন কোড তৈরি হয়েছে: ${code}` : `Pairing code generated: ${code}`);
  } catch (err) {
    showToast(err.message || "Failed to generate code");
  } finally {
    btn.disabled = false;
  }
}

async function sendCommand(type, { stream = "", intValue = 0, boolValue = false, textValue = "", xPct = 0.0, yPct = 0.0 } = {}) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  const cmdId = genId("cmd");
  try {
    await setDoc(doc(db, "devices", dev.id, "commands", cmdId), {
      ownerUid: dev.ownerUid,
      adminUid: state.user.uid,
      adminEmail: (state.user.email || "admin@shieldsync.app").slice(0, 200),
      type,
      stream: String(stream).slice(0, 40),
      intValue: Math.round(Number(intValue) || 0),
      boolValue: Boolean(boolValue),
      textValue: String(textValue).slice(0, 500),
      xPct: Number(xPct) || 0.0,
      yPct: Number(yPct) || 0.0,
      status: "PENDING",
      resultMessage: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    showToast(state.lang === "BN" ? `কমান্ড পাঠানো হয়েছে: ${type}` : `Sent: ${type}`);
  } catch (err) {
    showToast(err.message || "Command failed");
  }
}

async function toggleLostMode() {
  const dev = getSelectedDevice();
  if (!dev) return;
  const enable = !dev.lostModeActive;
  const msg = ($("input-lost-msg").value || "").trim() || "Device Lost! Please contact owner.";
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      lostModeActive: enable,
      lostModeMessage: msg.slice(0, 400),
      sirenActive: enable,
      updatedAt: serverTimestamp()
    });
    await sendCommand("SET_LOST_MODE", {
      boolValue: enable,
      intValue: enable ? 1 : 0,
      textValue: msg
    });
  } catch (err) {
    showToast(err.message);
  }
}

async function setRetentionDays(days) {
  const dev = getSelectedDevice();
  if (!dev) return;
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      retentionDays: Number(days),
      updatedAt: serverTimestamp()
    });
    showToast(state.lang === "BN" ? `রিটেনশন টাইমার ${days} দিন সেট হয়েছে` : `Retention set to ${days} days`);
  } catch (err) {
    showToast(err.message);
  }
}

async function unlinkSelectedDevice() {
  const dev = getSelectedDevice();
  if (!dev) return;
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      authorizedAdminUid: "",
      authorizedAdminEmail: "",
      updatedAt: serverTimestamp()
    });
    selectDevice(null);
    showToast(state.lang === "BN" ? "ডিভাইস সংযোগ বিচ্ছিন্ন হয়েছে" : "Device unlinked");
  } catch (err) {
    showToast(err.message);
  }
}

// ---------------- EVENT WIRING ----------------
function bindEvents() {
  $("toast-close").onclick = () => $("toast-banner").classList.add("hidden");

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.onclick = () => {
      state.lang = btn.dataset.lang;
      localStorage.setItem("shieldsync_web_lang", state.lang);
      applyTranslations();
    };
  });

  $("btn-google-signin").onclick = () => handleSignIn(false);
  $("btn-google-redirect").onclick = () => handleSignIn(true);
  $("btn-signout").onclick = async () => {
    clearAllListeners();
    await signOut(auth);
  };

  $("btn-generate-code").onclick = generatePairingCode;
  $("btn-copy-code").onclick = async () => {
    const code = $("pairing-code-value").textContent;
    try {
      await navigator.clipboard.writeText(code);
      showToast(state.lang === "BN" ? `কোড কপি হয়েছে: ${code}` : `Copied: ${code}`);
    } catch (_) {}
  };

  $("btn-mobile-back").onclick = () => {
    document.querySelector(".workspace-grid").classList.remove("mobile-detail-open");
  };

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${state.activeTab}`));
    };
  });

  // Controls
  $("act-flashlight").onclick = () => {
    const dev = getSelectedDevice();
    if (dev) sendCommand("TOGGLE_FLASHLIGHT", { boolValue: !dev.flashlightOn });
  };
  $("act-lock").onclick = () => sendCommand("LOCK_SCREEN", { boolValue: true });
  $("act-siren").onclick = () => {
    const dev = getSelectedDevice();
    if (!dev) return;
    sendCommand(dev.sirenActive ? "STOP_SIREN" : "START_SIREN", { boolValue: !dev.sirenActive });
  };
  $("act-sync").onclick = () => sendCommand("REQUEST_SYNC");

  $("slider-media").oninput = (e) => { $("val-vol-media").textContent = `${e.target.value}%`; };
  $("slider-media").onchange = (e) => sendCommand("SET_VOLUME", { stream: "MEDIA", intValue: e.target.value });

  $("slider-ring").oninput = (e) => { $("val-vol-ring").textContent = `${e.target.value}%`; };
  $("slider-ring").onchange = (e) => sendCommand("SET_VOLUME", { stream: "RING", intValue: e.target.value });

  $("slider-brightness").oninput = (e) => { $("val-brightness").textContent = `${e.target.value}%`; };
  $("slider-brightness").onchange = (e) => sendCommand("SET_BRIGHTNESS", { intValue: e.target.value });

  $("btn-send-tts").onclick = () => {
    const txt = ($("input-tts").value || "").trim();
    if (!txt) return;
    sendCommand("TTS_SPEAK", { textValue: txt });
    $("input-tts").value = "";
  };

  $("btn-lost-mode").onclick = toggleLostMode;

  $("highlight-touchpad").onclick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const marker = $("highlight-marker");
    marker.style.left = `${nx * 100}%`;
    marker.style.top = `${ny * 100}%`;
    marker.classList.remove("hidden");
    sendCommand("DRAW_HIGHLIGHT", { boolValue: true, xPct: nx, yPct: ny });
  };

  $("btn-clear-highlight").onclick = () => {
    $("highlight-marker").classList.add("hidden");
    sendCommand("CLEAR_HIGHLIGHT", { boolValue: false });
  };

  // Live View
  $("btn-req-screen").onclick = () => sendCommand("REQUEST_SCREEN_SHARE", { stream: "SCREEN", boolValue: true });
  $("btn-stop-stream").onclick = () => sendCommand("STOP_SCREEN_SHARE", { boolValue: false });
  $("btn-cam-back").onclick = () => sendCommand("REQUEST_CAMERA_PREVIEW", { stream: "BACK", boolValue: true });
  $("btn-cam-front").onclick = () => sendCommand("REQUEST_CAMERA_PREVIEW", { stream: "FRONT", boolValue: true });

  // Retention & Unlink
  document.querySelectorAll(".ret-btn").forEach((btn) => {
    btn.onclick = () => setRetentionDays(Number(btn.dataset.days));
  });
  $("btn-unlink-device").onclick = unlinkSelectedDevice;
}

// ---------------- BOOTSTRAP ----------------
bindEvents();
applyTranslations();

getRedirectResult(auth).catch((err) => {
  if (err?.code) showAuthError(err);
});

onAuthStateChanged(auth, (user) => {
  state.user = user;
  if (user) {
    $("auth-view").classList.add("hidden");
    $("admin-view").classList.remove("hidden");
    $("nav-admin-email").textContent = user.email || user.uid;
    subscribeAdminDevices(user);
    if (state.selectedDeviceId) {
      subscribeSelectedDeviceStreams(state.selectedDeviceId);
    }
  } else {
    clearAllListeners();
    state.devices = [];
    $("admin-view").classList.add("hidden");
    $("auth-view").classList.remove("hidden");
  }
});
