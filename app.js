import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  arrayUnion,
  query,
  where,
  getDocs,
  writeBatch,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// Primary (#1) live Firebase project & named Firestore database (Control, Pairing, Telemetry, Signaling)
const firebaseConfig = {
  apiKey: "AIzaSyAcDZNCMMWXio5hnHGqCASzO5CnLyll4sI",
  authDomain: "atr-main.firebaseapp.com",
  projectId: "atr-main",
  storageBucket: "atr-main.firebasestorage.app",
  messagingSenderId: "576466394671",
  appId: "1:576466394671:android:096e912274f6d5573c30da"
};

// Secondary (#2) Backup Firebase project (atr-backup-765f1) ONLY for user-confirmed fallback media
const backupFirebaseConfig = {
  apiKey: "AIzaSyAnF8h5GNcVS3NUmYwylu-6anJAI705HcI",
  authDomain: "atr-backup-765f1.firebaseapp.com",
  projectId: "atr-backup-765f1",
  storageBucket: "atr-backup-765f1.firebasestorage.app",
  messagingSenderId: "137050146889",
  appId: "1:137050146889:web:60651c7cb749bd13cf9798",
  measurementId: "G-74X71ZK18X"
};

const DATABASE_ID = "ai-studio-android-shieldsy-2fb6aa4d-0326-4e6e-a000-a610993e91ac";
const SPARK_FREE_STORAGE_BYTES = 1024 * 1024 * 1024; // 1 GiB Spark Free Tier
const PERMANENT_PAIRING_EXPIRES_MS = 4102444800000; // Year 2100 permanent multi-device pairing

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, DATABASE_ID);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const backupApp = initializeApp(backupFirebaseConfig, "atr-backup");
const backupAuth = getAuth(backupApp);
const backupDb = getFirestore(backupApp);
const backupGoogleProvider = new GoogleAuthProvider();
backupGoogleProvider.setCustomParameters({ prompt: "select_account" });

// ---------------- I18N ----------------
const STRINGS = {
  BN: {
    tagline: "স্বচ্ছ ও সম্মতি-ভিত্তিক ওয়েব অ্যাডমিন কন্ট্রোল প্যানেল",
    authTitle: "আপনার অ্যাডমিন Google অ্যাকাউন্ট দিয়ে লগইন করুন",
    authSubtitle: "অ্যান্ড্রয়েড অ্যাপের মতোই একই লাইভ Firebase সার্ভারে যুক্ত থাকবে। আপনার নির্দিষ্ট কোড দিয়ে যেকোনো রিসিভার ফোন যোগ ও কন্ট্রোল করুন।",
    signInGoogle: "Google দিয়ে সাইন ইন করুন",
    signInRedirect: "পপ-আপ ব্লক হলে Redirect দিয়ে সাইন ইন করুন",
    localHelpSummary: "লোকাল সার্ভার ও ক্রোমে Google Sign-In সমস্যার সমাধান",
    localHelpBody: `
      <div><strong>১. ফাইল ডিরেক্টলি (file://) খুলবেন না:</strong> ফোনে <span class="code-chip">Termux</span>, <span class="code-chip">Acode</span> বা পিসিতে <span class="code-chip">python3 -m http.server 8080</span> চালিয়ে ব্রাউজারে অবশ্যই <span class="code-chip">http://localhost:8080</span> ওপেন করুন।</div>
      <div><strong>২. GitHub Pages এ পাবলিশ করলে:</strong> Firebase Console → Authentication → Settings → Authorized domains-এ আপনার <span class="code-chip">username.github.io</span> যোগ করলেই স্থায়ীভাবে কাজ করবে।</div>
    `,
    adminTitle: "অ্যাডমিন প্যানেল (Web)",
    signOut: "সাইন আউট",
    liveSync: "লাইভ সিঙ্ক",
    addDevice: "ডিভাইস যুক্ত করুন",
    pairingDesc: "আপনার অ্যাকাউন্টের স্থায়ী কোড — এই একটি কোড দিয়েই যত ইচ্ছা রিসিভার ফোন যুক্ত করতে পারবেন। নতুন কোড বানালে আগেরটি বাতিল হবে।",
    generateCode: "+ নতুন কোড",
    pairingBadgePerm: "স্থায়ী • সব ডিভাইস",
    navPairingLabel: "কোড:",
    myDevices: "আমার ডিভাইসসমূহ",
    noDevices: "এখনো কোনো ডিভাইস যুক্ত নেই। উপরের স্থায়ী কোডটি রিসিভার অ্যাপে বসালেই যুক্ত হবে।",
    selectDeviceTitle: "একটি ডিভাইস নির্বাচন করুন",
    selectDeviceDesc: "বাম পাশের তালিকা থেকে যেকোনো যুক্ত ডিভাইস সিলেক্ট করলে রিমোট কন্ট্রোল, লাইভ ভিউ, প্রি-রেকর্ডড, লোকেশন ও অ্যানালিটিক্স দেখাবে।",
    tabs: {
      CONTROLS: "কন্ট্রোল",
      LIVE_VIEW: "লাইভ ভিউ",
      PRE_RECORDED: "প্রি-রেকর্ডড",
      LOCATION: "লোকেশন",
      ANALYTICS: "ডেটা ও অ্যাপ",
      HEALTH_LOGS: "হেলথ ও লগ",
      APP_UPDATE: "অ্যাপ আপডেট"
    },
    online: "অনলাইন",
    offline: "অফলাইন",
    lastSeen: "সর্বশেষ সক্রিয়:",
    screenUnlockedOn: "স্ক্রিন চালু • আনলক",
    screenLockedOn: "স্ক্রিন চালু • লকড",
    screenLockedOff: "স্ক্রিন বন্ধ • লকড",
    updaterTitle: "আপডেটেড ভার্সন আপলোড",
    updaterSub: "APK সিলেক্ট করে ভার্সন, নোট ও নির্দিষ্ট ডিভাইসে ইনস্টল করুন",
    updaterPickApk: "📤 আপডেটেড ভার্সন আপলোড (.apk)",
    updaterLatestBadge: "🌟 সর্বশেষ ভার্সন",
    updaterRepo: "GitHub রিপো (owner/repo)",
    updaterGhSetupTitle: "🔑 অটো-আপলোড সেটআপ (১-বার)",
    updaterGhToken: "GitHub Token (শুধু এই ব্রাউজারে সেভ থাকবে)",
    updaterSaveGhToken: "✓ সেটআপ সেভ করুন",
    updaterCreateToken: "↗ টোকেন বানান",
    updaterGhHint: "GitHub → Repository permissions → Contents: Read & write টিক দিয়ে টোকেন তৈরি করে এখানে একবার পেস্ট করুন।",
    updaterManualSummary: "অ্যাডভান্সড: ডাইরেক্ট লিংক বা GitHub Release আনুন",
    updaterFetchGh: "🔄 GitHub আনুন",
    updaterOpenGh: "↗ GitHub-এ যান",
    updaterVerName: "নতুন ভার্সন নাম",
    updaterVerCode: "ভার্সন কোড",
    updaterApkUrl: "ডাইরেক্ট .apk লিংক",
    updaterNotes: "কী কী আপডেট হয়েছে (আপডেট ডেটা)",
    updaterSave: "⬆️ আপলোড ও সেভ করুন",
    updaterHistoryTitle: "📚 আপলোড হওয়া ভার্সনসমূহ",
    updaterSelectDevices: "ডিভাইস নির্বাচন",
    updaterSelectAll: "সব সিলেক্ট",
    updaterSelectOutdated: "পুরোনোগুলো",
    updaterAutoPrompt: "ডাউনলোডের পর অটো ইনস্টল পপআপ",
    updaterBatchDl: "📲 ইনস্টল পুশ করুন",
    updaterBatchInst: "পুনরায় পপআপ",
    detScreenTitle: "রিসিভার স্ক্রিন ও লক অবস্থা",
    detUpdTitle: "ইন-অ্যাপ আপডেট নিয়ন্ত্রণ",
    detInstalledVer: "ইনস্টলড ভার্সন",
    detTargetVer: "টার্গেট রিলিজ",
    detAutoPrompt: "ডাউনলোডের পর অটো ইনস্টল পপআপ পাঠাও",
    detDlBtn: "⬇ আপডেট ডাউনলোড",
    detInstBtn: "📲 ইনস্টল পপআপ পাঠান",
    paused: "মালিক কর্তৃক বিরতি",
    flashlight: "ফ্ল্যাশলাইট",
    lockScreen: "স্ক্রিন লক",
    siren: "সাইরেন অ্যালার্ম",
    syncNow: "সিঙ্ক করুন",
    connectivityTitle: "নেটওয়ার্ক ও রেডিও কন্ট্রোল (লাইভ অবস্থা)",
    wifi: "Wi-Fi",
    mobileData: "মোবাইল ডেটা",
    bluetooth: "ব্লুটুথ",
    statusOn: "চালু (ON)",
    statusOff: "বন্ধ (OFF)",
    statusPendingOn: "পেন্ডিং অন...",
    statusPendingOff: "পেন্ডিং অফ...",
    statusChecking: "চেক হচ্ছে...",
    statusStillPlaying: "স্টিল প্লেইং",
    statusPendingCancelOn: "পেন্ডিং অন (বাতিল)",
    statusPendingCancelOff: "পেন্ডিং বন্ধ (বাতিল)",
    statusCancelling: "বাতিল হচ্ছে...",
    connectivityOsNote: "নোট: Android 10+/13+ নিরাপত্তার কারণে ব্যাকগ্রাউন্ড সাইলেন্ট টগল ব্লক থাকলে রিসিভার ফোনে ইন্টারনেট/ব্লুটুথ প্যানেল ওপেন ও নোটিফিকেশন পাঠানো হবে।",
    volMedia: "মিডিয়া ভলিউম",
    volRing: "রিংটোন ভলিউম",
    brightness: "স্ক্রিন ব্রাইটনেস",
    ttsTitle: "ভয়েস মেসেজ (বাংলা / EN TTS)",
    ttsHint: "বাংলা বা ইংরেজিতে রিসিভার স্পিকারে বলার জন্য লিখুন...",
    sendSpeech: "স্পিকারে শোনান",
    lostTitle: "লস্ট মোড (Lost Mode)",
    lostHint: "লক স্ক্রিনে দেখানোর জরুরি মেসেজ ও নম্বর লিখুন...",
    activateLost: "লস্ট মোড চালু করুন",
    disableLost: "লস্ট মোড বন্ধ করুন",
    drawTitle: "রিমোট ড্রয়িং ও হাইলাইট (স্ক্রিনশট সহ)",
    drawHint: "'Screenshot Sync' চেপে লাইভ স্ক্রিন আনুন, তারপর নির্দিষ্ট জায়গায় ক্লিক/ট্যাপ করে হাইলাইট করুন",
    highlightSync: "📸 স্ক্রিনশট সিঙ্ক",
    clearHighlight: "হাইলাইট মুছুন",
    liveTitle: "লাইভ স্ক্রিন, ক্যামেরা ও অডিও প্রিভিউ",
    micLevel: "মাইক্রোফোন লেভেল",
    listenLiveAudio: "🔊 লাইভ অডিও শুনুন",
    muteLiveAudio: "🔇 সাউন্ড মিউট",
    reqScreen: "স্ক্রিন শেয়ার রিকোয়েস্ট",
    stopStream: "বন্ধ করুন",
    camBack: "ব্যাক ক্যামেরা",
    camFront: "ফ্রন্ট ক্যামেরা",
    audioLiveStart: "🎙️ শুধু লাইভ অডিও",
    audioLiveStop: "⏹ অডিও লাইভ বন্ধ",
    recordFromLive: "⏺ অডিও রেকর্ড",
    stopAudioRecord: "⏹ রেকর্ড থামান ও পাঠান",
    streamQuality: "ভিডিও কোয়ালিটি, FPS ও বিটরেট প্রোফাইল",
    battery: "ব্যাটারি",
    ram: "র‍্যাম",
    storage: "স্টোরেজ",
    location: "লোকেশন",
    prerecTitle: "প্রি-রেকর্ডড (তাৎক্ষণিক ক্যাপচার ও অডিও)",
    prerecNotice: "⚠️ সতর্কতা: প্রতিটি ফাইল Firebase-এ মাত্র ১০ মিনিট থাকবে এবং ১০ মিনিট পর স্বয়ংক্রিয়ভাবে ডিলিট হয়ে যাবে। প্রয়োজনে ১০ মিনিটের মধ্যে ডাউনলোড করে নিন।",
    storageMeter: "Firebase ক্লাউড স্টোরেজ ব্যবহার (1 GB Spark ফ্রি)",
    takeScreenshot: "📸 স্ক্রিনশট তুলুন",
    startAudioRec: "🎙️ অডিও রেকর্ড শুরু",
    takeBackPhoto: "📷 ব্যাক ক্যামেরা ছবি",
    takeFrontPhoto: "🤳 ফ্রন্ট ক্যামেরা ছবি",
    download: "⬇ ডাউনলোড",
    deleteBtn: "🗑 ডিলিট",
    noPrerec: "এখনো কোনো প্রি-রেকর্ডড ফাইল নেই। উপরের বাটন চেপে স্ক্রিনশট, ছবি বা অডিও ক্যাপচার করুন।",
    locSectionTitle: "লোকেশন ও ১-মিনিট ট্র্যাকার (অফলাইনেও সেভ)",
    locSectionDesc: "প্রতি ২-৩ মিনিটে ব্যাটারি ও ফ্রি কোটা-সেফ নিয়মে GPS লোকেশন আপডেট হয়। ফোন অফলাইন হলেও সর্বশেষ লোকেশন ও সময় স্থায়ীভাবে সংরক্ষিত থাকে।",
    locUpdatedAt: "সর্বশেষ লোকেশন আপডেট",
    refreshLocation: "🔄 এখনই লোকেশন নিন",
    openMaps: "🗺️ Google Maps-এ দেখুন",
    liveSpeed: "রিয়েল-টাইম নেটওয়ার্ক স্পিড",
    dlSpeed: "ডাউনলোড স্পিড",
    ulSpeed: "আপলোড স্পিড",
    calendarTitle: "ক্যালেন্ডার / দিন পরিবর্তন করুন",
    dailyData: "দৈনিক ডেটা ব্যবহার (Wi-Fi ও Mobile)",
    totalScreenTime: "মোট স্ক্রিন টাইম",
    wifiDl: "Wi-Fi ডাউনলোড",
    wifiUl: "Wi-Fi আপলোড",
    mobDl: "মোবাইল ডাউনলোড",
    mobUl: "মোবাইল আপলোড",
    totalToday: "মোট ডেটা",
    retentionTitle: "অটো-ডিলিট রিটেনশন টাইমার",
    daysUnit: "দিন পর অটো-ডিলিট",
    appUsage: "প্রতি অ্যাপের ব্যবহার ও ডেটা",
    noUsageYet: "এই দিনের কোনো ডেটা নেই (রিসিভারে Usage Access চালু আছে কিনা দেখুন)।",
    uninstallTitle: "অ্যাপ আনইনস্টল ব্লক প্রোটেকশন",
    uninstallDesc: "চালু থাকলে রিসিভার ফোনে ShieldSync আনইনস্টল বা Device Admin বন্ধ করা আটকাবে (বন্ধ করতে এখান থেকেই অফ করুন)।",
    permHealth: "পারমিশন হেলথ মনিটর",
    healthy: "সুরক্ষিত",
    issues: "সমস্যা",
    unlinkDevice: "ডিভাইস সংযোগ বিচ্ছিন্ন করুন",
    cmdControlTitle: "কমান্ড কিউ ও জরুরি স্টপ",
    clearStopCmds: "🛑 সব কমান্ড মুছে বন্ধ করুন",
    resumeCmds: "▶ পুনরায় কমান্ড চালু করুন",
    cmdsFrozenBanner: "কমান্ড বন্ধ করা আছে",
    cmdsFrozenDesc: "এই ডিভাইসে সব পুরনো কমান্ড মুছে ফেলা হয়েছে এবং নতুন কমান্ড পাঠানো বন্ধ (Frozen) করা আছে। আবার পাঠাতে 'পুনরায় কমান্ড চালু করুন' চাপুন।",
    cmdsActiveDesc: "সম্পন্ন কমান্ড রিসিভারে কাজ শেষে অটো-ডিলিট হয়ে যায় যাতে ফ্রি কোটা বাঁচে। জরুরি প্রয়োজনে সব কমান্ড মুছে নতুন কমান্ড ব্লক করতে পারেন।",
    recentCmds: "চলমান / অপেক্ষমাণ কমান্ড কিউ",
    cmdsAutoCleanHint: "কাজ শেষ হওয়া কমান্ড অটো-ডিলিট হয়; শুধু অপেক্ষমাণ কমান্ড এখানে দেখাবে।",
    auditLogs: "স্বচ্ছতা ও অ্যাক্টিভিটি অডিট লগ",
    logsKeep10Hint: "সর্বশেষ ১০টি লগ অটো-সেভ থাকে, পুরোনো লগ স্বয়ংক্রিয়ভাবে মুছে যায়।",
    clearAllLogs: "🗑 সব মুছুন",
    noLogs: "এখনো কোনো লগ নেই।",
    refreshBtn: "🔄 রিফ্রেশ",
    sync14dBtn: "📊 ১৪ দিনের হিস্ট্রি সিঙ্ক",
    offlineWarningBanner: "⚠️ ডিভাইসটি বর্তমানে অফলাইন — সর্বশেষ হার্টবিট ২৫ মিনিটের বেশি পুরনো বা অনলাইন চেকে সাড়া দেয়নি।",
    onlineCheckSync: "🔄 অনলাইন চেক সিঙ্ক",
    onlineCheckRunning: "⏳ চেক হচ্ছে...",
    autoSyncTitle: "অটো-সিঙ্ক ও কিপ-অ্যালাইভ সেটিং",
    autoSyncDesc: "নতুন ডিভাইস ডিফল্টভাবে 'কখনোই সিঙ্ক করবে না (০ কোটা)' মোডে থাকে। ফোনে অ্যাপ কিল হয়ে গেলে 'প্রতি ১০ মিনিটে' অন করুন।",
    autoSyncNever: "কখনোই সিঙ্ক করবে না (০ কোটা)",
    autoSync10m: "প্রতি ১০ মিনিটে সিঙ্ক",
    granularSyncTitle: "আলাদা আলাদা আইটেম সিঙ্ক (সাশ্রয়ী)",
    gsyncFlash: "🔦 ফ্ল্যাশলাইট",
    gsyncBat: "🔋 ব্যাটারি/নেট",
    gsyncScreen: "📱 স্ক্রিন/লক",
    gsyncLoc: "📍 লোকেশন",
    gsyncUsage: "📊 আজকের ডেটা",
    ssViewTitle: "স্ক্রিনশট টু স্ক্রিন লাইভ ভিউ (০ পপআপ)",
    ssViewDesc: "অনুমতি পপআপ ছাড়াই WebRTC P2P দিয়ে ধারাবাহিক স্ক্রিনশট দেখাবে (কোটা ০)!",
    ssViewStart: "▶ স্ক্রিনশট ভিউ",
    ssFpsLabel: "স্ক্রিনশট রেট (FPS)",
    ssQualityLabel: "স্ক্রিনশট কোয়ালিটি",
    fallbackNo: "না",
    fallbackYes: "হ্যাঁ (Backup #2 ব্যবহার)",
    backupAuthNeeded: "🔑 Backup #2 লগইন",
    backupAuthReady: "✓ Backup #2 রেডি",
    rtcDiagTitle: "🩺 WebRTC ও কমান্ড লাইভ লগ",
    rtcDiagHint: "WebRTC বা অ্যালার্ম টেস্ট করার পর \"সব লগ কপি\" চেপে পুরো রিপোর্টটি পাঠাতে পারেন।",
    copyRtcLog: "📋 সব লগ কপি",
    clearRtcLog: "🗑️ ক্লিয়ার",
    turnSetupTitle: "🌐 TURN Relay সেটআপ (ভিন্ন নেটওয়ার্কে WebRTC-র জন্য)",
    turnSetupDesc: "Metered.ca ফ্রি অ্যাকাউন্টের Username ও Password একবার সেভ করলে আপনার অ্যাডমিন অ্যাকাউন্টে নিরাপদে সেভ থাকবে এবং ভিন্ন নেটওয়ার্কেও (Wi-Fi ↔ 4G) WebRTC কাজ করবে।",
    turnSaveBtn: "✓ সেভ ও চালু করুন",
    turnResetBtn: "রিসেট",
    turnReady: "TURN ✓ চালু",
    turnNotSet: "TURN: সেট নেই",
    turnForceTcpLabel: "শুধু TCP/TLS Relay-Only ব্যবহার করুন (সাধারণত বন্ধ রাখুন — এক Wi-Fi-তে বন্ধ না রাখলে WebRTC আটকে যেতে পারে)",
    fcmSetupTitle: "🔔 FCM Wake Push সেটআপ (স্লিপ ফোন জাগাতে — ফ্রি, কার্ড ছাড়া)",
    fcmSetupDesc: "Cloudflare Worker URL একবার সেভ করলে আপনার অ্যাডমিন অ্যাকাউন্টে নিরাপদে সিঙ্ক থাকবে। কমান্ড পাঠানোর সাথে সাথেই এটি ঘুমন্ত ফোনকে (v3.4+) High-Priority Push দিয়ে জাগিয়ে তুলবে।",
    fcmSaveBtn: "✓ সেভ ও চালু করুন",
    fcmTestBtn: "টেস্ট",
    fcmResetBtn: "রিসেট"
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
      <div><strong>2. Publishing on GitHub Pages:</strong> Add <span class="code-chip">username.github.io</span> in Firebase Console → Authentication → Settings → Authorized domains.</div>
    `,
    adminTitle: "Web Admin Panel",
    signOut: "Sign Out",
    liveSync: "Live Sync",
    addDevice: "Add Device",
    pairingDesc: "Your account's permanent pairing code — link unlimited Receiver phones with this single code. Generating a new one invalidates the old code.",
    generateCode: "+ New Code",
    pairingBadgePerm: "Permanent • Unlimited",
    navPairingLabel: "Code:",
    myDevices: "My Devices",
    noDevices: "No paired devices yet. Enter your permanent code above in the Receiver app to link.",
    selectDeviceTitle: "Select a Device",
    selectDeviceDesc: "Pick any paired Receiver device on the left to open remote controls, live view, pre-recorded captures, location, and analytics.",
    tabs: {
      CONTROLS: "Controls",
      LIVE_VIEW: "Live View",
      PRE_RECORDED: "Pre-Recorded",
      LOCATION: "Location",
      ANALYTICS: "Data & Apps",
      HEALTH_LOGS: "Health & Logs",
      APP_UPDATE: "App Updates"
    },
    online: "Online",
    offline: "Offline",
    lastSeen: "Last seen:",
    screenUnlockedOn: "Screen ON • Unlocked",
    screenLockedOn: "Screen ON • Locked",
    screenLockedOff: "Screen OFF • Locked",
    updaterTitle: "Upload Updated Version",
    updaterSub: "Select an APK, set next version & notes, and push to selected devices",
    updaterPickApk: "📤 Upload Updated Version (.apk)",
    updaterLatestBadge: "🌟 Latest Version",
    updaterRepo: "GitHub Repo (owner/repo)",
    updaterGhSetupTitle: "🔑 Auto-Upload Setup (1-Time)",
    updaterGhToken: "GitHub Token (stored only in this browser)",
    updaterSaveGhToken: "✓ Save Setup",
    updaterCreateToken: "↗ Create Token",
    updaterGhHint: "Create a GitHub fine-grained token with Repository Contents: Read & write permission and paste it once here.",
    updaterManualSummary: "Advanced: Direct URL or Fetch GitHub Release",
    updaterFetchGh: "🔄 Fetch GitHub",
    updaterOpenGh: "↗ Open GitHub",
    updaterVerName: "New Version Name",
    updaterVerCode: "Version Code",
    updaterApkUrl: "Direct .apk URL",
    updaterNotes: "What's Updated (Release Notes)",
    updaterSave: "⬆️ Upload & Save Version",
    updaterHistoryTitle: "📚 Uploaded Versions",
    updaterSelectDevices: "Select Target Devices",
    updaterSelectAll: "Select All",
    updaterSelectOutdated: "Outdated",
    updaterAutoPrompt: "Auto-show install popup after download",
    updaterBatchDl: "📲 Push & Install",
    updaterBatchInst: "Resend Popup",
    detScreenTitle: "Receiver Screen & Lock State",
    detUpdTitle: "In-App OTA Update Control",
    detInstalledVer: "Installed Version",
    detTargetVer: "Target Release",
    detAutoPrompt: "Auto-send install popup after download",
    detDlBtn: "⬇ Download Update",
    detInstBtn: "📲 Send Install Popup",
    paused: "Paused by Owner",
    flashlight: "Flashlight",
    lockScreen: "Lock Screen",
    siren: "Siren Alarm",
    syncNow: "Sync Now",
    connectivityTitle: "Connectivity Status & Radio Controls",
    wifi: "Wi-Fi",
    mobileData: "Mobile Data",
    bluetooth: "Bluetooth",
    statusOn: "ON",
    statusOff: "OFF",
    statusPendingOn: "Pending ON...",
    statusPendingOff: "Pending OFF...",
    statusChecking: "Checking...",
    statusStillPlaying: "Still Playing",
    statusPendingCancelOn: "Pending ON (Cancel)",
    statusPendingCancelOff: "Pending OFF (Cancel)",
    statusCancelling: "Cancelling...",
    connectivityOsNote: "Note: Where Android 10+/13+ restricts silent background radio toggles, ShieldSync opens/notifies the OS Internet or Bluetooth panel on the Receiver.",
    volMedia: "Media Volume",
    volRing: "Ring Volume",
    brightness: "Brightness",
    ttsTitle: "Voice Alert (Bangla / EN TTS)",
    ttsHint: "Type Bangla or English message to speak on Receiver...",
    sendSpeech: "Speak Now",
    lostTitle: "Lost Mode",
    lostHint: "Emergency lock banner & contact info...",
    activateLost: "Activate Lost Mode",
    disableLost: "Disable Lost Mode",
    drawTitle: "Remote Highlight + Screenshot Sync",
    drawHint: "Click 'Screenshot Sync' to pull live phone screen here, then click any exact spot to highlight it",
    highlightSync: "📸 Screenshot Sync",
    clearHighlight: "Clear Highlight",
    liveTitle: "Live Screen, Camera & Audio Preview",
    micLevel: "Mic Input Level",
    listenLiveAudio: "🔊 Listen Live Audio",
    muteLiveAudio: "🔇 Mute Audio",
    reqScreen: "Request Screen Share",
    stopStream: "Stop",
    camBack: "Back Camera",
    camFront: "Front Camera",
    audioLiveStart: "🎙️ Audio Only Live",
    audioLiveStop: "⏹ Stop Audio Live",
    recordFromLive: "⏺ Record Audio Clip",
    stopAudioRecord: "⏹ Stop & Send Clip",
    streamQuality: "Video Quality, FPS & Bitrate Profiles",
    battery: "Battery",
    ram: "RAM",
    storage: "Storage",
    location: "Location",
    prerecTitle: "Pre-Recorded (Instant Capture & Audio)",
    prerecNotice: "⚠️ Notice: Each file remains on Firebase for 10 minutes and auto-deletes automatically. Download within 10 minutes if needed.",
    storageMeter: "Firebase Cloud Storage Usage (1 GB Spark Free)",
    takeScreenshot: "📸 Snap Screenshot",
    startAudioRec: "🎙️ Record Audio",
    takeBackPhoto: "📷 Back Cam Photo",
    takeFrontPhoto: "🤳 Front Cam Photo",
    download: "⬇ Download",
    deleteBtn: "🗑 Delete",
    noPrerec: "No captured files yet. Click any button above to capture a screenshot, photo, or audio clip.",
    locSectionTitle: "Location & 1-Min Auto Tracker (Saved Offline)",
    locSectionDesc: "Battery & quota-safe auto GPS sync every 2–3 minutes. Last valid coordinates remain preserved even when offline.",
    locUpdatedAt: "Last Location Updated",
    refreshLocation: "🔄 Refresh Location Now",
    openMaps: "🗺️ Open in Google Maps",
    liveSpeed: "Real-Time Network Speed",
    dlSpeed: "Download",
    ulSpeed: "Upload",
    calendarTitle: "Calendar / Switch Day",
    dailyData: "Daily Data Usage (Wi-Fi & Mobile)",
    totalScreenTime: "Total Screen Time",
    wifiDl: "Wi-Fi DL",
    wifiUl: "Wi-Fi UL",
    mobDl: "Mobile DL",
    mobUl: "Mobile UL",
    totalToday: "Total Data",
    retentionTitle: "Auto-Delete Retention Timer",
    daysUnit: "days auto-delete",
    appUsage: "Per-App Screen Time & Data",
    noUsageYet: "No usage records found for this date (ensure Usage Access is granted on Receiver).",
    uninstallTitle: "Block App Uninstall Protection",
    uninstallDesc: "Prevents unauthorized uninstallation or Device Admin removal on Receiver until disabled here.",
    permHealth: "Permission Health Monitor",
    healthy: "Healthy",
    issues: "Issues",
    unlinkDevice: "Disconnect Device",
    cmdControlTitle: "Command Queue & Emergency Stop",
    clearStopCmds: "🛑 Clear All & Stop Commands",
    resumeCmds: "▶ Resume Commands",
    cmdsFrozenBanner: "Commands Frozen",
    cmdsFrozenDesc: "All commands were cleared and new commands are blocked by database rules. Tap 'Resume Commands' to allow commands again.",
    cmdsActiveDesc: "Completed commands auto-delete on Receiver to protect free quota. Tap below to clear everything and block new commands.",
    recentCmds: "Pending Commands Queue",
    cmdsAutoCleanHint: "Completed commands auto-delete automatically; only pending items stay here.",
    auditLogs: "Transparency & Audit Log",
    logsKeep10Hint: "Only the latest 10 entries are kept; older records auto-delete automatically.",
    clearAllLogs: "🗑 Clear All",
    noLogs: "No logs recorded yet.",
    refreshBtn: "🔄 Refresh",
    sync14dBtn: "📊 Sync 14d History",
    offlineWarningBanner: "⚠️ Device is currently offline — last heartbeat is older than 25 minutes or did not respond to Online Check.",
    onlineCheckSync: "🔄 Online Check Sync",
    onlineCheckRunning: "⏳ Checking...",
    autoSyncTitle: "Auto-Sync & Keep-Alive Mode",
    autoSyncDesc: "Default 'Never (0 Quota)' sends zero periodic heartbeats. Enable 'Every 10 Min' only if phone OEM kills background apps.",
    autoSyncNever: "Never Sync (0 Quota)",
    autoSync10m: "Sync Every 10 Min",
    granularSyncTitle: "Granular Item Sync (Quota Saver)",
    gsyncFlash: "🔦 Flashlight",
    gsyncBat: "🔋 Battery/Net",
    gsyncScreen: "📱 Screen/Lock",
    gsyncLoc: "📍 Location",
    gsyncUsage: "📊 Today Usage",
    ssViewTitle: "Screenshot-to-Screen View (0 Popups)",
    ssViewDesc: "Streams continuous Accessibility screenshots over WebRTC P2P without system consent popups!",
    ssViewStart: "▶ Screenshot View",
    ssFpsLabel: "Screenshot Rate (FPS)",
    ssQualityLabel: "Screenshot Quality",
    fallbackNo: "No",
    fallbackYes: "Yes (Use Backup #2)",
    backupAuthNeeded: "🔑 Backup #2 Sign-In",
    backupAuthReady: "✓ Backup #2 Ready",
    rtcDiagTitle: "🩺 WebRTC & Command Live Log",
    rtcDiagHint: "After testing WebRTC or Siren, tap \"Copy All Logs\" and paste the report.",
    copyRtcLog: "📋 Copy All Logs",
    clearRtcLog: "🗑️ Clear",
    turnSetupTitle: "🌐 TURN Relay Setup (Cross-Network WebRTC)",
    turnSetupDesc: "Save your Metered.ca TURN Username & Password once. It syncs privately to your Admin account so WebRTC works across different networks (Wi-Fi ↔ 4G).",
    turnSaveBtn: "✓ Save & Enable",
    turnResetBtn: "Reset",
    turnReady: "TURN ✓ Ready",
    turnNotSet: "TURN: Not Set",
    turnForceTcpLabel: "Force TCP/TLS Relay-Only (Keep OFF for normal use & same Wi-Fi; enable only if UDP is blocked)",
    fcmSetupTitle: "🔔 FCM Wake Push Setup (Free, No Card / Cloudflare Worker)",
    fcmSetupDesc: "Save your Cloudflare Worker URL once. It syncs privately to your Admin account and sends a High-Priority FCM wake push whenever you send a command to a sleeping v3.4+ phone.",
    fcmSaveBtn: "✓ Save & Enable",
    fcmTestBtn: "Test",
    fcmResetBtn: "Reset"
  }
};

// ---------------- STATE ----------------
const state = {
  lang: localStorage.getItem("shieldsync_web_lang") || "BN",
  user: null,
  devices: [],
  selectedDeviceId: localStorage.getItem("shieldsync_web_selected_dev") || null,
  activeTab: "CONTROLS",
  ttsLang: "AUTO",
  listenLiveAudio: false,
  audioCtx: null,
  nextAudioPlayTime: 0,
  lastAudioSeq: -1,
  dailyUsageList: [],
  selectedDateKey: null,
  preRecordedItems: [],
  auditLogs: [],
  recentCommands: [],
  pendingFlashlightMap: new Map(),
  flashlightOverrideMap: new Map(),
  pendingSirenMap: new Map(),
  sirenOverrideMap: new Map(),
  pairingCode: null,
  pairingTimerInterval: null,
  pairingEnsurePromise: null,
  appRelease: null,
  releaseHistory: [],
  pickedApk: null,
  githubRepoSaved: localStorage.getItem("shieldsync_gh_repo") || "",
  githubToken: localStorage.getItem("shieldsync_gh_token") || "",
  updSelectedDeviceIds: new Set(),
  unsubRelease: null,
  unsubReleaseHistory: null,
  unsubDevices: null,
  unsubDetail: [],
  unsubTabStream: [],
  loadedTabs: new Set(),
  quotaCooldownUntilMs: 0,
  googleIdToken: sessionStorage.getItem("atr_google_id_token") || "",
  backupUser: null,
  pingOfflineSet: new Set(),
  pingBaselines: null,
  onlineCheckInProgress: false,
  rtcPc: null,
  rtcDc: null,
  rtcSessionId: "",
  rtcDeviceId: "",
  rtcMode: "IDLE",
  rtcConnState: "IDLE",
  rtcUnsubSession: null,
  rtcTimeoutId: null,
  rtcDataTimeoutId: null,
  rtcDataFallbackFn: null,
  rtcAppliedCandidates: new Set(),
  rtcSentCandCount: 0,
  rtcPendingTransfers: new Map(),
  rtcConnectedOnce: false,
  rtcDiagLogs: [],
  rtcDiagStartMs: 0,
  rtcSsFrameCount: 0,
  useBackupLiveDeviceId: null,
  useBackupHighlightDeviceId: null,
  fallbackModalConfirmFn: null,
  ssFps: 0.8,
  ssQuality: 55,
  turnUsername: localStorage.getItem("shieldsync_turn_user") || "",
  turnCredential: localStorage.getItem("shieldsync_turn_cred") || "",
  turnForceTcp: localStorage.getItem("shieldsync_turn_relay_only") === "1",
  unsubTurnConfig: null,
  fcmWorkerUrl: localStorage.getItem("shieldsync_fcm_worker_url") || "",
  unsubPushConfig: null,
  captureInFlightUntilMs: 0
};

// ---------------- HELPERS ----------------
const $ = (id) => document.getElementById(id);
const setText = (id, val) => { const el = $(id); if (el) el.textContent = val; };
const setHtml = (id, val) => { const el = $(id); if (el) el.innerHTML = val; };
const setPlaceholder = (id, val) => { const el = $(id); if (el) el.placeholder = val; };
const on = (id, prop, fn) => { const el = $(id); if (el) el[prop] = fn; };

function showToast(msg) {
  setText("toast-message", msg);
  const banner = $("toast-banner");
  if (!banner) return;
  banner.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => banner.classList.add("hidden"), 4200);
}

// ---------------- DIAGNOSTIC LOGGER (WEBRTC + COMMANDS + SIREN + BACKUP #2) ----------------
function formatDiagTimestamp(nowMs) {
  const d = new Date(nowMs);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  const ms = String(d.getMilliseconds()).padStart(3, "0");
  const delta = state.rtcDiagStartMs > 0 ? `+${((nowMs - state.rtcDiagStartMs) / 1000).toFixed(2)}s` : "+0.00s";
  return `${hh}:${mm}:${ss}.${ms} ${delta}`;
}

function renderRtcDiagPanel() {
  const box = $("rtc-diag-log-box");
  const countEl = $("rtc-diag-count");
  if (countEl) countEl.textContent = `${state.rtcDiagLogs.length} lines`;
  if (!box) return;
  if (state.rtcDiagLogs.length === 0) {
    box.textContent = state.lang === "BN"
      ? "এখনো কোনো লগ নেই — WebRTC (ক্যামেরা/স্ক্রিন/স্ক্রিনশট) বা অ্যালার্ম বাটনে ক্লিক করুন..."
      : "Waiting for WebRTC / Command / Siren activity...";
  } else {
    box.textContent = state.rtcDiagLogs.join("\n");
    box.scrollTop = box.scrollHeight;
  }
}

function appendRtcDiag(tag, message, detail = null) {
  const now = Date.now();
  if (!state.rtcDiagStartMs) state.rtcDiagStartMs = now;
  let extra = "";
  if (detail !== null && detail !== undefined) {
    try {
      if (detail instanceof Error) {
        extra = ` | err=${detail.code ? `${detail.code}: ` : ""}${detail.message || detail}`;
      } else if (typeof detail === "string") {
        extra = ` | ${detail}`;
      } else {
        extra = ` | ${JSON.stringify(detail)}`;
      }
    } catch (_) {
      extra = ` | ${String(detail)}`;
    }
    if (extra.length > 700) extra = `${extra.slice(0, 700)}...`;
  }
  const line = `[${formatDiagTimestamp(now)}] [${tag}] ${message}${extra}`;
  state.rtcDiagLogs.push(line);
  if (state.rtcDiagLogs.length > 450) {
    state.rtcDiagLogs.splice(0, state.rtcDiagLogs.length - 450);
  }
  if (tag.includes("ERR") || tag.includes("FAIL") || tag.includes("TIMEOUT")) {
    console.warn(line);
  } else {
    console.info(line);
  }
  renderRtcDiagPanel();
}

function clearRtcDiag() {
  state.rtcDiagLogs = [];
  state.rtcDiagStartMs = 0;
  renderRtcDiagPanel();
  showToast(state.lang === "BN" ? "ডায়াগনস্টিক লগ ক্লিয়ার হয়েছে" : "Diagnostic log cleared");
}

function summarizeIceCandidate(candStr) {
  const s = String(candStr || "").trim();
  if (!s) return "empty";
  const parts = s.split(/\s+/);
  // Format: candidate:<foundation> <component> <protocol> <priority> <ip> <port> typ <type> ...
  const proto = parts[2] || "?";
  const ip = parts[4] || "?";
  const port = parts[5] || "?";
  const typIdx = parts.indexOf("typ");
  const typ = typIdx >= 0 && parts[typIdx + 1] ? parts[typIdx + 1] : "?";
  const isMdns = ip.endsWith(".local");
  let raddr = "";
  const rIdx = parts.indexOf("raddr");
  if (rIdx >= 0 && parts[rIdx + 1]) {
    raddr = ` raddr=${parts[rIdx + 1]}:${parts[rIdx + 3] || "?"}`;
  }
  return `${proto} typ=${typ} ${ip}:${port}${isMdns ? " [mDNS]" : ""}${raddr}`;
}

async function collectRtcStatsSummary(pc, sessionId, reason) {
  if (!pc) return;
  try {
    const stats = await pc.getStats();
    const localCands = new Map();
    const remoteCands = new Map();
    const pairs = [];
    const rtp = [];
    const dcs = [];
    stats.forEach((rep) => {
      if (rep.type === "local-candidate") {
        localCands.set(rep.id, `${rep.protocol || "?"}/${rep.candidateType || "?"} ${rep.address || rep.ip || "?"}:${rep.port || "?"}`);
      } else if (rep.type === "remote-candidate") {
        remoteCands.set(rep.id, `${rep.protocol || "?"}/${rep.candidateType || "?"} ${rep.address || rep.ip || "?"}:${rep.port || "?"}`);
      } else if (rep.type === "candidate-pair") {
        pairs.push(rep);
      } else if (rep.type === "inbound-rtp") {
        rtp.push(rep);
      } else if (rep.type === "data-channel") {
        dcs.push(rep);
      }
    });
    const pairRank = (p) => (p.nominated ? 4 : 0) + (p.selected ? 3 : 0) + (p.state === "succeeded" ? 2 : p.state === "in-progress" ? 1 : 0);
    const interestingPairs = pairs
      .filter((p) => p.nominated || p.selected || p.state === "succeeded" || p.state === "in-progress" || p.state === "failed")
      .sort((a, b) => pairRank(b) - pairRank(a));
    const pairSummary = interestingPairs.slice(0, 5).map((p) => {
      const lc = localCands.get(p.localCandidateId) || p.localCandidateId || "?";
      const rc = remoteCands.get(p.remoteCandidateId) || p.remoteCandidateId || "?";
      return `${p.state}${p.nominated ? "*" : ""}(${lc} -> ${rc}, tx=${p.bytesSent || 0}B, rx=${p.bytesReceived || 0}B)`;
    });
    const rtpSummary = rtp.map(
      (r) => `${r.kind}:rx=${r.bytesReceived || 0}B,pkts=${r.packetsReceived || 0},dec=${r.framesDecoded || 0},lost=${r.packetsLost || 0}`
    );
    const dcSummary = dcs.map(
      (d) => `${d.label}:${d.state}(rxMsg=${d.messagesReceived || 0},rx=${d.bytesReceived || 0}B)`
    );
    appendRtcDiag("RTC_STATS", `${reason} (${sessionId}) totalPairs=${pairs.length}`, {
      pairs: pairSummary,
      rtp: rtpSummary,
      dc: dcSummary
    });
  } catch (err) {
    appendRtcDiag("RTC_STATS_ERR", `getStats failed (${sessionId})`, err);
  }
}

function buildFullRtcDiagReport() {
  const dev = getSelectedDevice();
  const pc = state.rtcPc;
  const dc = state.rtcDc;
  const hbMs = dev ? getHeartbeatMs(dev) : 0;
  const hbAgeSec = hbMs > 0 ? Math.round((Date.now() - hbMs) / 1000) : null;
  const net = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const header = [
    "=== ATR STORE WEB ADMIN DIAGNOSTIC REPORT ===",
    `GeneratedAt: ${new Date().toISOString()} (${new Date().toLocaleString()})`,
    `Origin: ${window.location.href}`,
    `Online: ${navigator.onLine} | Net: ${net ? `${net.effectiveType || "?"} dl=${net.downlink || "?"}Mbps rtt=${net.rtt || "?"}ms` : "unknown"}`,
    `UserAgent: ${navigator.userAgent}`,
    `WebRTC API: RTCPeerConnection=${typeof RTCPeerConnection !== "undefined"} | MediaSource=${typeof MediaSource !== "undefined"}`,
    `AdminAuth: ${state.user ? `${state.user.email || state.user.uid} (${state.user.uid})` : "SIGNED_OUT"}`,
    `BackupAuth(#2): ${backupAuth.currentUser ? `${backupAuth.currentUser.email || backupAuth.currentUser.uid} (${backupAuth.currentUser.uid})` : "NOT_SIGNED_IN"}`,
    dev
      ? `SelectedDevice: id=${dev.id} name="${dev.deviceName || ""}" model="${dev.deviceModel || ""}" ver=v${dev.appVersionName || "?"}(${dev.appVersionCode || 0}) online=${dev.online} effectiveOnline=${isDeviceOnline(dev)} hbAgeSec=${hbAgeSec} paused=${!!dev.pausedByOwner} frozen=${!!dev.commandsFrozen} siren=${!!dev.sirenActive} flash=${!!dev.flashlightOn} screenOn=${dev.screenOn !== false} locked=${!!dev.deviceLocked} netType=${dev.networkType || "?"}`
      : "SelectedDevice: NONE",
    `CurrentRtcState: mode=${state.rtcMode} conn=${state.rtcConnState} session=${state.rtcSessionId || "none"} connectedOnce=${state.rtcConnectedOnce} sentCands=${state.rtcSentCandCount} remoteApplied=${state.rtcAppliedCandidates.size} backupLiveDev=${state.useBackupLiveDeviceId || "none"}`,
    `FcmWake: workerConfigured=${Boolean(state.fcmWorkerUrl)} devHasToken=${Boolean(dev?.fcmToken)} lastWakeAckAgeSec=${dev?.lastFcmWakeAtMs ? Math.round((Date.now() - Number(dev.lastFcmWakeAtMs)) / 1000) : "none"}`,
    pc
      ? `PeerConnection: sig=${pc.signalingState} iceGather=${pc.iceGatheringState} iceConn=${pc.iceConnectionState} conn=${pc.connectionState} dc=${dc ? `${dc.label}:${dc.readyState}` : "none"}`
      : "PeerConnection: NONE",
    `RecentCommands(${state.recentCommands.length}): ${
      state.recentCommands.slice(0, 8).map((c) => {
        const age = c.createdAt?.seconds ? `${Math.round(Date.now() / 1000 - c.createdAt.seconds)}s` : "?s";
        return `${c.type}[${c.status}](stream=${c.stream || "-"},txt=${(c.textValue || "").slice(0, 28)},age=${age},res=${(c.resultMessage || "").slice(0, 30)})`;
      }).join(" ; ") || "none"
    }`,
    "--- TIMELINE LOGS ---",
    state.rtcDiagLogs.length > 0 ? state.rtcDiagLogs.join("\n") : "(no events captured yet)"
  ];
  return header.join("\n");
}

async function copyFullRtcDiag() {
  const report = buildFullRtcDiagReport();
  let copied = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(report);
      copied = true;
    }
  } catch (_) {}
  if (!copied) {
    try {
      const ta = document.createElement("textarea");
      ta.value = report;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      copied = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (_) {}
  }
  if (copied) {
    showToast(
      state.lang === "BN"
        ? `✓ ডায়াগনস্টিক রিপোর্ট কপি হয়েছে (${state.rtcDiagLogs.length} লাইন)! এখানে পেস্ট করুন।`
        : `✓ Copied diagnostic report (${state.rtcDiagLogs.length} lines)!`
    );
  } else {
    showToast(
      state.lang === "BN"
        ? "কপি করতে পারেনি — লগ বক্স থেকে ম্যানুয়ালি কপি করুন।"
        : "Clipboard blocked — please copy from the log box manually."
    );
  }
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

function formatDateTime(ms) {
  const n = Number(ms) || 0;
  if (n <= 0) return state.lang === "BN" ? "এখনো সিঙ্ক হয়নি" : "Waiting for GPS fix";
  const d = new Date(n);
  const diffMin = Math.floor((Date.now() - n) / 60000);
  const rel = diffMin <= 0 ? (state.lang === "BN" ? "এইমাত্র" : "just now") : `${diffMin}m ago`;
  return `${d.toLocaleString()} (${rel})`;
}

function getHeartbeatMs(dev) {
  if (!dev) return 0;
  const hbSec = Number(dev.lastHeartbeatAt?.seconds || 0);
  const upSec = Number(dev.updatedAt?.seconds || 0);
  if (hbSec > 0) return hbSec * 1000;
  if (upSec > 0) return upSec * 1000;
  return 0;
}

function isInQuotaCooldown() {
  return Date.now() < (state.quotaCooldownUntilMs || 0);
}

function formatFirestoreError(err) {
  const code = String(err?.code || "").toLowerCase();
  const msg = String(err?.message || err || "");
  if (
    code.includes("resource-exhausted") ||
    msg.toLowerCase().includes("quota") ||
    msg.toLowerCase().includes("resource_exhausted")
  ) {
    state.quotaCooldownUntilMs = Math.max(state.quotaCooldownUntilMs || 0, Date.now() + 120000);
    return state.lang === "BN"
      ? "⚠️ আজকের Firebase ফ্রি কোটা শেষ হয়েছে। কোটা রিসেট না হওয়া পর্যন্ত নতুন কমান্ড বা সিঙ্ক হবে না।"
      : "⚠️ Daily Firebase free quota exceeded. Writes will resume after daily reset.";
  }
  return msg || "Operation failed";
}

function isDeviceOnline(dev) {
  if (!dev || dev.online !== true) return false;
  if (state.pingOfflineSet.has(dev.id)) return false;
  const mode = dev.autoSyncMode || "NEVER";
  if (mode !== "EVERY_10_MIN") return true;
  const hbMs = getHeartbeatMs(dev);
  if (hbMs <= 0) return false;
  return (Date.now() - hbMs) <= 1500000;
}

function formatLastSeen(ms) {
  const bn = state.lang === "BN";
  if (!ms || ms <= 0) return bn ? "অজানা" : "Unknown";
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return bn ? `${diffSec} সেকেন্ড আগে` : `${diffSec}s ago`;
  if (diffSec < 3600) return bn ? `${Math.floor(diffSec / 60)} মিনিট আগে` : `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return bn ? `${Math.floor(diffSec / 3600)} ঘণ্টা আগে` : `${Math.floor(diffSec / 3600)}h ago`;
  return bn ? `${Math.floor(diffSec / 86400)} দিন আগে` : `${Math.floor(diffSec / 86400)}d ago`;
}

function getScreenLockDisplay(dev) {
  const t = STRINGS[state.lang] || STRINGS.BN;
  const screenOn = dev?.screenOn !== false;
  const locked = !!dev?.deviceLocked;
  if (!screenOn) return { text: `🌙 ${t.screenLockedOff}`, badgeClass: "" };
  if (locked) return { text: `🔒 ${t.screenLockedOn}`, badgeClass: "badge-amber" };
  return { text: `🔓 ${t.screenUnlockedOn}`, badgeClass: "badge-emerald" };
}

function getUpdateStateText(dev) {
  const bn = state.lang === "BN";
  switch (dev?.updateState) {
    case "DOWNLOADING":
      return bn ? `ডাউনলোড হচ্ছে (${dev.updateProgressPct || 0}%)` : `Downloading (${dev.updateProgressPct || 0}%)`;
    case "DOWNLOADED":
      return bn ? "ডাউনলোড সম্পন্ন — ইনস্টলের জন্য প্রস্তুত" : "Downloaded — Ready to Install";
    case "INSTALL_PROMPT_SHOWN":
      return bn ? "ইনস্টল পপআপ পাঠানো হয়েছে (ইউজারের ট্যাপের অপেক্ষায়)" : "Install Popup Sent (Awaiting User Tap)";
    case "NEEDS_INSTALL_PERMISSION":
      return bn ? "'Install unknown apps' অনুমতি দরকার" : "Needs Unknown Apps Permission";
    case "UPDATED":
      return bn ? `আপডেটেড (v${dev.appVersionName || "--"})` : `Updated (v${dev.appVersionName || "--"})`;
    case "FAILED":
      return bn ? "ব্যর্থ হয়েছে" : "Failed";
    default:
      return bn ? "প্রস্তুত" : "Idle";
  }
}

function genId(prefix) {
  const arr = new Uint8Array(8);
  crypto.getRandomValues(arr);
  return `${prefix}_${Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function playLivePcm8Base64(b64, seq, sampleRate = 11025) {
  if (!state.listenLiveAudio || !b64 || seq <= state.lastAudioSeq) return;
  state.lastAudioSeq = seq;
  try {
    if (!state.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      state.audioCtx = new AC();
      state.nextAudioPlayTime = state.audioCtx.currentTime;
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume();
    }
    const bin = atob(b64);
    const len = bin.length;
    if (len === 0) return;
    const rate = Math.max(8000, Math.min(44100, Number(sampleRate) || 11025));
    const buffer = state.audioCtx.createBuffer(1, len, rate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      channel[i] = (bin.charCodeAt(i) - 128) / 128.0;
    }
    const src = state.audioCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(state.audioCtx.destination);
    const now = state.audioCtx.currentTime;
    if (state.nextAudioPlayTime < now || state.nextAudioPlayTime - now > 1.5) {
      state.nextAudioPlayTime = now + 0.04;
    }
    src.start(state.nextAudioPlayTime);
    state.nextAudioPlayTime += buffer.duration;
  } catch (_) {}
}

function checkLocalEnvironment() {
  const box = $("env-warning-box");
  const { protocol, hostname, port } = window.location;
  const bn = state.lang === "BN";

  if (protocol === "file:") {
    box.classList.remove("hidden");
    box.innerHTML = bn
      ? `⚠️ <strong>সতর্কতা:</strong> আপনি ফাইলটি সরাসরি <span class="code-chip">file://</span> দিয়ে খুলেছেন। লোকাল সার্ভার চালু করে <span class="code-chip">http://localhost:8080</span> ওপেন করুন।`
      : `⚠️ <strong>Notice:</strong> Opened via <span class="code-chip">file://</span>. Start a local HTTP server and open <span class="code-chip">http://localhost:8080</span>.`;
    return;
  }

  if (hostname === "127.0.0.1" || hostname === "0.0.0.0") {
    const fixedUrl = `${protocol}//localhost${port ? ":" + port : ""}${window.location.pathname}`;
    box.classList.remove("hidden");
    box.innerHTML = "";
    const msg = document.createElement("div");
    msg.innerHTML = bn
      ? `💡 <span class="code-chip">${hostname}</span> বদলে <span class="code-chip">localhost</span> ব্যবহার করুন:`
      : `💡 Switch to <span class="code-chip">localhost</span> for Google Sign-In:`;
    const switchBtn = document.createElement("button");
    switchBtn.type = "button";
    switchBtn.className = "btn-mini";
    switchBtn.style.marginTop = "8px";
    switchBtn.textContent = bn ? "localhost এ যান →" : "Switch to localhost →";
    switchBtn.onclick = () => { window.location.href = fixedUrl; };
    box.append(msg, switchBtn);
    return;
  }
  box.classList.add("hidden");
}

function applyTranslations() {
  try {
    const t = STRINGS[state.lang] || STRINGS.BN;
    document.documentElement.lang = state.lang === "BN" ? "bn" : "en";

    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.lang === state.lang);
    });

    setText("auth-tagline", t.tagline);
    setText("auth-title", t.authTitle);
    setText("auth-subtitle", t.authSubtitle);
    setText("btn-google-signin-text", t.signInGoogle);
    setText("btn-google-redirect-text", t.signInRedirect);
    setText("local-help-summary", t.localHelpSummary);
    setHtml("local-help-body", t.localHelpBody);

    setText("nav-admin-title", t.adminTitle);
    setText("nav-live-sync-label", t.liveSync);
    setText("btn-signout-text", t.signOut);
    setText("nav-pairing-label", t.navPairingLabel);
    setText("lbl-add-device", t.addDevice);
    setText("lbl-pairing-desc", t.pairingDesc);
    setText("btn-generate-code-text", t.generateCode);
    setText("pairing-code-timer", t.pairingBadgePerm);
    setText("lbl-my-devices", t.myDevices);
    setText("lbl-select-device-title", t.selectDeviceTitle);
    setText("lbl-select-device-desc", t.selectDeviceDesc);

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.textContent = t.tabs[btn.dataset.tab] || btn.dataset.tab;
    });

    setText("lbl-flashlight", t.flashlight);
    setText("lbl-lock", t.lockScreen);
    setText("lbl-siren", t.siren);
    setText("lbl-sync", t.syncNow);
    setText("lbl-connectivity-title", t.connectivityTitle);
    setText("lbl-wifi", t.wifi);
    setText("lbl-mobile-data", t.mobileData);
    setText("lbl-bluetooth", t.bluetooth);
    setText("lbl-connectivity-os-note", t.connectivityOsNote);
    setText("lbl-vol-media", t.volMedia);
    setText("lbl-vol-ring", t.volRing);
    setText("lbl-brightness", t.brightness);
    setText("lbl-tts-title", t.ttsTitle);
    setPlaceholder("input-tts", t.ttsHint);
    setText("btn-send-tts", t.sendSpeech);
    setText("lbl-lost-title", t.lostTitle);
    setPlaceholder("input-lost-msg", t.lostHint);
    setText("lbl-draw-title", t.drawTitle);
    setText("lbl-draw-hint", t.drawHint);
    setText("btn-highlight-shot-sync", t.highlightSync);
    setText("btn-clear-highlight", t.clearHighlight);

    setText("lbl-live-title", t.liveTitle);
    setText("lbl-mic-level", t.micLevel);
    setText("btn-toggle-live-audio", state.listenLiveAudio ? t.muteLiveAudio : t.listenLiveAudio);
    setText("btn-req-screen", t.reqScreen);
    setText("btn-stop-stream", t.stopStream);
    setText("btn-cam-back", t.camBack);
    setText("btn-cam-front", t.camFront);
    setText("lbl-stream-quality", t.streamQuality);
    setText("lbl-stat-battery", t.battery);
    setText("lbl-stat-ram", t.ram);
    setText("lbl-stat-storage", t.storage);
    setText("lbl-stat-location", t.location);

    setText("lbl-prerec-title", t.prerecTitle);
    setText("lbl-prerec-notice", t.prerecNotice);
    setText("lbl-storage-meter-1", t.storageMeter);
    setText("lbl-storage-meter-2", t.storageMeter);
    setText("btn-prerec-screenshot", t.takeScreenshot);
    setText("btn-prerec-cam-back", t.takeBackPhoto);
    setText("btn-prerec-cam-front", t.takeFrontPhoto);

    setText("lbl-loc-section-title", t.locSectionTitle);
    setText("lbl-loc-section-desc", t.locSectionDesc);
    setText("lbl-loc-updated-at", t.locUpdatedAt);
    setText("btn-refresh-location", t.refreshLocation);
    setText("btn-open-maps", t.openMaps);

    setText("lbl-live-speed", t.liveSpeed);
    setText("lbl-dl-speed", t.dlSpeed);
    setText("lbl-ul-speed", t.ulSpeed);
    setText("lbl-calendar-title", t.calendarTitle);
    setText("lbl-daily-data", t.dailyData);
    setText("lbl-total-screen-time", t.totalScreenTime);
    setText("lbl-wifi-dl", t.wifiDl);
    setText("lbl-wifi-ul", t.wifiUl);
    setText("lbl-mob-dl", t.mobDl);
    setText("lbl-mob-ul", t.mobUl);
    setText("lbl-total-today", t.totalToday);
    setText("lbl-retention-title", t.retentionTitle);
    setText("lbl-app-usage", t.appUsage);

    setText("lbl-uninstall-title", t.uninstallTitle);
    setText("lbl-uninstall-desc", t.uninstallDesc);
    setText("lbl-perm-health", t.permHealth);
    setText("btn-unlink-device", t.unlinkDevice);
    setText("lbl-cmd-control-title", t.cmdControlTitle);
    setText("btn-clear-stop-cmds", t.clearStopCmds);
    setText("btn-resume-cmds", t.resumeCmds);
    setText("lbl-recent-cmds", t.recentCmds);
    setText("lbl-cmds-autoclean-hint", t.cmdsAutoCleanHint);
    setText("lbl-audit-logs", t.auditLogs);
    setText("lbl-logs-keep10-hint", t.logsKeep10Hint);
    setText("btn-clear-cmds", t.clearAllLogs);
    setText("btn-clear-logs", t.clearAllLogs);
    setText("btn-refresh-prerec", t.refreshBtn);
    setText("btn-refresh-usage", t.refreshBtn);
    setText("btn-sync-14d-history", t.sync14dBtn);
    setText("btn-refresh-logs", t.refreshBtn);

    setText("btn-online-check-sync", state.onlineCheckInProgress ? t.onlineCheckRunning : t.onlineCheckSync);
    setText("lbl-autosync-title", t.autoSyncTitle);
    setText("lbl-autosync-desc", t.autoSyncDesc);
    setText("btn-autosync-never", t.autoSyncNever);
    setText("btn-autosync-10m", t.autoSync10m);
    setText("lbl-granular-sync-title", t.granularSyncTitle);
    setText("btn-gsync-flash", t.gsyncFlash);
    setText("btn-gsync-bat", t.gsyncBat);
    setText("btn-gsync-screen", t.gsyncScreen);
    setText("btn-gsync-loc", t.gsyncLoc);
    setText("btn-gsync-usage", t.gsyncUsage);
    setText("lbl-ssview-title", t.ssViewTitle);
    setText("lbl-ssview-desc", t.ssViewDesc);
    setText("btn-screenshot-view", t.ssViewStart);
    setText("lbl-ss-fps", t.ssFpsLabel);
    setText("lbl-ss-quality", t.ssQualityLabel);
    setText("btn-fallback-no", t.fallbackNo);
    setText("btn-fallback-yes", t.fallbackYes);
    setText("lbl-rtc-diag-title", t.rtcDiagTitle);
    setText("lbl-rtc-diag-hint", t.rtcDiagHint);
    setText("btn-copy-rtc-log", t.copyRtcLog);
    setText("btn-clear-rtc-log", t.clearRtcLog);
    setText("lbl-turn-setup-title", t.turnSetupTitle);
    setText("lbl-turn-setup-desc", t.turnSetupDesc);
    setText("btn-save-turn-config", t.turnSaveBtn);
    setText("btn-clear-turn-config", t.turnResetBtn);
    setText("lbl-turn-force-tcp", t.turnForceTcpLabel);
    setText("lbl-fcm-setup-title", t.fcmSetupTitle);
    setText("lbl-fcm-setup-desc", t.fcmSetupDesc);
    setText("btn-save-fcm-config", t.fcmSaveBtn);
    setText("btn-test-fcm-config", t.fcmTestBtn);
    setText("btn-clear-fcm-config", t.fcmResetBtn);
    renderRtcDiagPanel();
    updateBackupAuthButton();
    updateTurnConfigUi();
    updateFcmConfigUi();

    setText("lbl-global-updater-title", t.updaterTitle);
    setText("lbl-global-updater-sub", t.updaterSub);
    setText("lbl-upd-latest-badge", t.updaterLatestBadge);
    setText("btn-upd-pick-apk", t.updaterPickApk);
    setText("lbl-upd-gh-setup-title", t.updaterGhSetupTitle);
    setText("lbl-upd-repo", t.updaterRepo);
    setText("lbl-upd-gh-token", t.updaterGhToken);
    setText("btn-upd-save-gh-token", t.updaterSaveGhToken);
    setText("btn-upd-create-token", t.updaterCreateToken);
    setText("lbl-upd-gh-hint", t.updaterGhHint);
    setText("lbl-upd-manual-summary", t.updaterManualSummary);
    setText("btn-upd-fetch-github", t.updaterFetchGh);
    setText("btn-upd-open-github", t.updaterOpenGh);
    setText("lbl-upd-ver-name", t.updaterVerName);
    setText("lbl-upd-ver-code", t.updaterVerCode);
    setText("lbl-upd-apk-url", t.updaterApkUrl);
    setText("lbl-upd-notes", t.updaterNotes);
    setText("btn-upd-save-release", t.updaterSave);
    setText("lbl-upd-history-title", t.updaterHistoryTitle);
    setText("lbl-upd-select-devices", t.updaterSelectDevices);
    setText("btn-upd-select-all", t.updaterSelectAll);
    setText("btn-upd-select-outdated", t.updaterSelectOutdated);
    setText("lbl-upd-auto-prompt", t.updaterAutoPrompt);
    setText("btn-upd-batch-download", t.updaterBatchDl);
    setText("btn-upd-batch-install", t.updaterBatchInst);

    setText("lbl-det-screen-title", t.detScreenTitle);
    setText("lbl-det-upd-title", t.detUpdTitle);
    setText("lbl-det-installed-ver", t.detInstalledVer);
    setText("lbl-det-target-ver", t.detTargetVer);
    setText("lbl-det-auto-prompt", t.detAutoPrompt);
    setText("btn-det-download-update", t.detDlBtn);
    setText("btn-det-install-prompt", t.detInstBtn);

    checkLocalEnvironment();
    renderDevicesList();
    renderGlobalUpdaterSection();
    renderSelectedDeviceDetails();
    renderDailyUsage();
    renderPreRecordedList();
  } catch (err) {
    console.error("applyTranslations error:", err);
  }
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
      ? `<strong>ডোমেইন অনুমোদিত নয় (${host}):</strong> Firebase Console → Authentication → Settings → Authorized domains-এ <span class="code-chip">${host}</span> যোগ করুন।`
      : `<strong>Unauthorized Domain (${host}):</strong> Add <span class="code-chip">${host}</span> in Firebase Console → Authentication → Authorized domains.`;
  } else if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request" || code === "auth/internal-error") {
    $("btn-google-redirect").classList.remove("hidden");
    box.textContent = bn ? "পপ-আপ ব্লক হয়েছে। নিচের Redirect বাটন ব্যবহার করুন।" : "Popup blocked. Use Redirect Sign-In below.";
  } else {
    box.textContent = err?.message || String(err);
  }
}

async function syncBackupSignInWithToken(idToken) {
  if (!idToken || backupAuth.currentUser) return Boolean(backupAuth.currentUser);
  try {
    await setPersistence(backupAuth, browserLocalPersistence);
    const cred = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(backupAuth, cred);
    return true;
  } catch (_) {
    return false;
  }
}

async function ensureBackupSignedInInteractive() {
  if (backupAuth.currentUser) return true;
  if (state.googleIdToken) {
    const ok = await syncBackupSignInWithToken(state.googleIdToken);
    if (ok) return true;
  }
  try {
    await setPersistence(backupAuth, browserLocalPersistence);
    await signInWithPopup(backupAuth, backupGoogleProvider);
    return Boolean(backupAuth.currentUser);
  } catch (err) {
    showToast(`Backup #2 login failed: ${err?.message || err}`);
    return false;
  }
}

function updateBackupAuthButton() {
  const btn = $("btn-backup-auth");
  if (!btn) return;
  if (!state.user) {
    btn.classList.add("hidden");
    return;
  }
  btn.classList.remove("hidden");
  const t = STRINGS[state.lang] || STRINGS.BN;
  if (state.backupUser) {
    btn.textContent = t.backupAuthReady;
    btn.className = "btn-mini";
    btn.style.borderColor = "rgba(52, 211, 153, 0.55)";
    btn.style.color = "#6ee7b7";
  } else {
    btn.textContent = t.backupAuthNeeded;
    btn.className = "btn-mini";
    btn.style.borderColor = "rgba(251, 191, 36, 0.65)";
    btn.style.color = "#fcd34d";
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
      const res = await signInWithPopup(auth, googleProvider);
      const cred = GoogleAuthProvider.credentialFromResult(res);
      if (cred?.idToken) {
        state.googleIdToken = cred.idToken;
        sessionStorage.setItem("atr_google_id_token", cred.idToken);
        syncBackupSignInWithToken(cred.idToken);
      }
    }
  } catch (err) {
    showAuthError(err);
  } finally {
    btn.disabled = false;
  }
}

// ---------------- FIRESTORE SUBSCRIPTIONS & LAZY LOADERS ----------------
function clearTabStreamListeners() {
  state.unsubTabStream.forEach((fn) => { try { fn(); } catch (_) {} });
  state.unsubTabStream = [];
}

function clearDetailListeners() {
  clearTabStreamListeners();
  state.unsubDetail.forEach((fn) => { try { fn(); } catch (_) {} });
  state.unsubDetail = [];
}

function clearAllListeners() {
  stopWebRtcSession(true);
  if (state.unsubDevices) {
    try { state.unsubDevices(); } catch (_) {}
    state.unsubDevices = null;
  }
  if (state.unsubRelease) {
    try { state.unsubRelease(); } catch (_) {}
    state.unsubRelease = null;
  }
  if (state.unsubReleaseHistory) {
    try { state.unsubReleaseHistory(); } catch (_) {}
    state.unsubReleaseHistory = null;
  }
  if (state.unsubTurnConfig) {
    try { state.unsubTurnConfig(); } catch (_) {}
    state.unsubTurnConfig = null;
  }
  if (state.unsubPushConfig) {
    try { state.unsubPushConfig(); } catch (_) {}
    state.unsubPushConfig = null;
  }
  clearAllPendingFlashlights();
  clearAllPendingSirens();
  state.recentCommands = [];
  state.auditLogs = [];
  state.loadedTabs.clear();
  clearDetailListeners();
}

function updateTurnConfigUi() {
  const hasTurn = Boolean(state.turnUsername && state.turnCredential);
  const t = STRINGS[state.lang] || STRINGS.BN;
  const pill = $("turn-status-pill");
  const badge = $("badge-turn-state");
  if (pill) {
    pill.textContent = hasTurn ? t.turnReady : t.turnNotSet;
    pill.className = `pill-badge mono ${hasTurn ? "badge-emerald" : "badge-amber"}`;
  }
  if (badge) {
    badge.textContent = hasTurn ? "ACTIVE" : "Not Set";
    badge.className = `pill-badge mono ${hasTurn ? "badge-emerald" : "badge-amber"}`;
  }
  if ($("input-turn-username") && document.activeElement !== $("input-turn-username")) {
    $("input-turn-username").value = state.turnUsername || "";
  }
  if ($("input-turn-password") && document.activeElement !== $("input-turn-password")) {
    $("input-turn-password").value = state.turnCredential || "";
  }
  if ($("chk-turn-force-tcp")) {
    $("chk-turn-force-tcp").checked = Boolean(state.turnForceTcp);
  }
}

function subscribeTurnConfig(user) {
  if (state.unsubTurnConfig) {
    try { state.unsubTurnConfig(); } catch (_) {}
    state.unsubTurnConfig = null;
  }
  if (!user) return;
  updateTurnConfigUi();
  state.unsubTurnConfig = onSnapshot(
    doc(db, "turn_configs", user.uid),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() || {};
        const u = String(data.username || "").trim();
        const c = String(data.credential || "").trim();
        state.turnUsername = u;
        state.turnCredential = c;
        if (u) localStorage.setItem("shieldsync_turn_user", u);
        else localStorage.removeItem("shieldsync_turn_user");
        if (c) localStorage.setItem("shieldsync_turn_cred", c);
        else localStorage.removeItem("shieldsync_turn_cred");
      }
      updateTurnConfigUi();
    },
    () => {
      updateTurnConfigUi();
    }
  );
}

async function saveTurnConfig() {
  const u = ($("input-turn-username")?.value || "").trim();
  const c = ($("input-turn-password")?.value || "").trim();
  const forceTcp = $("chk-turn-force-tcp") ? Boolean($("chk-turn-force-tcp").checked) : state.turnForceTcp;
  if (!u || !c) {
    showToast(state.lang === "BN" ? "TURN Username ও Password দুটোই দিন" : "Enter both TURN Username and Password");
    return;
  }
  state.turnUsername = u;
  state.turnCredential = c;
  state.turnForceTcp = forceTcp;
  localStorage.setItem("shieldsync_turn_user", u);
  localStorage.setItem("shieldsync_turn_cred", c);
  localStorage.setItem("shieldsync_turn_relay_only", forceTcp ? "1" : "0");
  updateTurnConfigUi();
  if ($("turn-setup-accordion")) $("turn-setup-accordion").open = false;

  if (state.user) {
    try {
      await setDoc(doc(db, "turn_configs", state.user.uid), {
        adminUid: state.user.uid,
        username: u,
        credential: c,
        updatedAt: serverTimestamp()
      });
      showToast(state.lang === "BN" ? "✓ TURN সেটিংস সেভ ও অ্যাকাউন্টে সিঙ্ক হয়েছে!" : "✓ TURN config saved & synced to your account!");
    } catch (err) {
      showToast(state.lang === "BN" ? "✓ ব্রাউজারে TURN সেভ হয়েছে (সিঙ্ক হয়নি: " + formatFirestoreError(err) + ")" : "Saved locally: " + formatFirestoreError(err));
    }
  }
}

async function clearTurnConfig() {
  state.turnUsername = "";
  state.turnCredential = "";
  localStorage.removeItem("shieldsync_turn_user");
  localStorage.removeItem("shieldsync_turn_cred");
  if ($("input-turn-username")) $("input-turn-username").value = "";
  if ($("input-turn-password")) $("input-turn-password").value = "";
  updateTurnConfigUi();
  if (state.user) {
    await deleteDoc(doc(db, "turn_configs", state.user.uid)).catch(() => {});
  }
  showToast(state.lang === "BN" ? "TURN সেটিংস রিসেট হয়েছে" : "TURN settings cleared");
}

function normalizeValidWorkerUrl(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (trimmed.length > 300) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (!parsed.hostname || parsed.username || parsed.password) return null;
    return `${parsed.protocol}//${parsed.host}${parsed.pathname === "/" ? "" : parsed.pathname}`.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function updateFcmConfigUi() {
  const hasWorker = Boolean(normalizeValidWorkerUrl(state.fcmWorkerUrl));
  const badge = $("badge-fcm-state");
  if (badge) {
    badge.textContent = hasWorker ? "ACTIVE" : "Not Set";
    badge.className = `pill-badge mono ${hasWorker ? "badge-emerald" : "badge-amber"}`;
  }
  const input = $("input-fcm-worker-url");
  if (input && document.activeElement !== input) {
    input.value = state.fcmWorkerUrl || "";
  }
}

function subscribePushConfig(user) {
  if (state.unsubPushConfig) {
    try { state.unsubPushConfig(); } catch (_) {}
    state.unsubPushConfig = null;
  }
  if (!user) return;
  updateFcmConfigUi();
  state.unsubPushConfig = onSnapshot(
    doc(db, "push_configs", user.uid),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() || {};
        const valid = normalizeValidWorkerUrl(data.workerUrl || "");
        state.fcmWorkerUrl = valid || "";
        if (state.fcmWorkerUrl) localStorage.setItem("shieldsync_fcm_worker_url", state.fcmWorkerUrl);
        else localStorage.removeItem("shieldsync_fcm_worker_url");
      }
      updateFcmConfigUi();
    },
    () => {
      updateFcmConfigUi();
    }
  );
}

async function saveFcmConfig() {
  const raw = ($("input-fcm-worker-url")?.value || "").trim();
  const normalized = normalizeValidWorkerUrl(raw);
  if (!normalized) {
    showToast(
      state.lang === "BN"
        ? "সঠিক HTTPS Worker URL দিন (যেমন: https://atr-wake-push.xxx.workers.dev)"
        : "Enter a valid HTTPS Worker URL (e.g. https://atr-wake-push.xxx.workers.dev)"
    );
    return;
  }
  state.fcmWorkerUrl = normalized;
  localStorage.setItem("shieldsync_fcm_worker_url", normalized);
  updateFcmConfigUi();
  if ($("fcm-setup-accordion")) $("fcm-setup-accordion").open = false;

  if (state.user) {
    try {
      await setDoc(doc(db, "push_configs", state.user.uid), {
        adminUid: state.user.uid,
        workerUrl: normalized,
        updatedAt: serverTimestamp()
      });
      showToast(state.lang === "BN" ? "✓ FCM Wake Push চালু ও অ্যাকাউন্টে সিঙ্ক হয়েছে!" : "✓ FCM Wake Push saved & synced!");
    } catch (err) {
      showToast(state.lang === "BN" ? "✓ ব্রাউজারে সেভ হয়েছে (সিঙ্ক হয়নি: " + formatFirestoreError(err) + ")" : "Saved locally: " + formatFirestoreError(err));
    }
  }
}

async function clearFcmConfig() {
  state.fcmWorkerUrl = "";
  localStorage.removeItem("shieldsync_fcm_worker_url");
  if ($("input-fcm-worker-url")) $("input-fcm-worker-url").value = "";
  updateFcmConfigUi();
  if (state.user) {
    await deleteDoc(doc(db, "push_configs", state.user.uid)).catch(() => {});
  }
  showToast(state.lang === "BN" ? "FCM Wake Push রিসেট হয়েছে" : "FCM Wake Push settings cleared");
}

async function testFcmWorkerHealth() {
  const candidate = normalizeValidWorkerUrl($("input-fcm-worker-url")?.value || state.fcmWorkerUrl);
  if (!candidate) {
    showToast(state.lang === "BN" ? "আগে সঠিক Worker URL দিন" : "Enter a valid Worker URL first");
    return;
  }
  const btn = $("btn-test-fcm-config");
  if (btn) btn.disabled = true;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${candidate}/health`, { method: "GET", signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok) {
      if (data.configured) {
        showToast(state.lang === "BN" ? "✓ Worker অনলাইন ও Firebase Secret সেট আছে!" : "✓ Worker online & Firebase Secret configured!");
      } else {
        showToast(state.lang === "BN" ? "⚠️ Worker চালু আছে, কিন্তু FIREBASE_SERVICE_ACCOUNT Secret যোগ করা হয়নি" : "⚠️ Worker reachable, but FIREBASE_SERVICE_ACCOUNT secret is missing");
      }
    } else {
      showToast(state.lang === "BN" ? `⚠️ Worker রেসপন্স পাওয়া যায়নি (HTTP ${res.status})` : `⚠️ Worker health check failed (HTTP ${res.status})`);
    }
  } catch (err) {
    showToast(state.lang === "BN" ? "⚠️ Worker-এ সংযোগ হয়নি (URL বা CORS চেক করুন)" : "⚠️ Could not reach Worker (check URL/CORS)");
  } finally {
    clearTimeout(timer);
    if (btn) btn.disabled = false;
  }
}

async function triggerFcmWakePush(dev, cmdId, cmdType) {
  const workerUrl = normalizeValidWorkerUrl(state.fcmWorkerUrl);
  if (!workerUrl || !dev || !state.user || !cmdId) return;
  if (dev.pausedByOwner || dev.commandsFrozen) return;
  if (!dev.fcmToken) {
    appendRtcDiag("FCM_WAKE_SKIP", `${cmdType} skipped: device has no fcmToken yet (update receiver to v3.4+)`);
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const idToken = await state.user.getIdToken();
    const res = await fetch(workerUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        deviceId: dev.id,
        commandId: cmdId,
        cmdType: String(cmdType || "WAKE_CMD").toUpperCase()
      }),
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.sent) {
      appendRtcDiag("FCM_WAKE_OK", `High-priority push sent for ${cmdType} (${cmdId})`);
    } else {
      appendRtcDiag("FCM_WAKE_INFO", `Push not sent for ${cmdType}: ${data?.reason || data?.error || `HTTP_${res.status}`}`);
    }
  } catch (err) {
    appendRtcDiag("FCM_WAKE_ERR", `Wake push failed for ${cmdType}: ${err?.name === "AbortError" ? "timeout" : (err?.message || "network")}`);
  } finally {
    clearTimeout(timer);
  }
}

function buildIceServers() {
  const u = (state.turnUsername || "").trim();
  const c = (state.turnCredential || "").trim();
  if (u && c && state.turnForceTcp) {
    // Optional strict TCP/TLS Relay-Only mode (opt-in only; breaks LAN direct if TURN rejects allocate)
    return [
      {
        urls: [
          "turns:global.relay.metered.ca:443?transport=tcp",
          "turn:global.relay.metered.ca:80?transport=tcp"
        ],
        username: u,
        credential: c
      }
    ];
  }
  const servers = [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun.relay.metered.ca:80"
      ]
    }
  ];
  if (u && c) {
    servers.push(
      {
        urls: [
          "turns:global.relay.metered.ca:443?transport=tcp",
          "turn:global.relay.metered.ca:80?transport=tcp",
          "turn:global.relay.metered.ca:80",
          "turn:global.relay.metered.ca:443"
        ],
        username: u,
        credential: c
      }
    );
  }
  return servers;
}

async function loadReleaseHistoryOnce(uid) {
  if (!uid) return;
  try {
    const snap = await getDocs(collection(db, "app_releases", uid, "versions"));
    state.releaseHistory = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const codeDiff = (Number(b.versionCode) || 0) - (Number(a.versionCode) || 0);
        if (codeDiff !== 0) return codeDiff;
        return (b.updatedAt?.seconds || b.createdAt?.seconds || 0) - (a.updatedAt?.seconds || a.createdAt?.seconds || 0);
      });
    renderGlobalUpdaterSection();
  } catch (_) {
    state.releaseHistory = [];
  }
}

function subscribeAppRelease(user) {
  if (state.unsubRelease) {
    try { state.unsubRelease(); } catch (_) {}
    state.unsubRelease = null;
  }
  if (state.unsubReleaseHistory) {
    try { state.unsubReleaseHistory(); } catch (_) {}
    state.unsubReleaseHistory = null;
  }
  if (state.githubRepoSaved && !$("input-upd-repo").value) {
    $("input-upd-repo").value = state.githubRepoSaved;
  }
  if (state.githubToken && !$("input-upd-gh-token").value) {
    $("input-upd-gh-token").value = state.githubToken;
  }

  state.unsubRelease = onSnapshot(doc(db, "app_releases", user.uid), (snap) => {
    state.appRelease = snap.exists() ? snap.data() : null;
    if (state.appRelease) {
      if (document.activeElement !== $("input-upd-repo") && state.appRelease.githubRepo && !$("input-upd-repo").value) {
        $("input-upd-repo").value = state.appRelease.githubRepo;
      }
      if (!state.pickedApk && document.activeElement !== $("input-upd-apk-url") && state.appRelease.apkUrl) {
        $("input-upd-apk-url").value = state.appRelease.apkUrl;
      }
    }
    renderGlobalUpdaterSection();
    renderSelectedDeviceDetails();
  });
}

function subscribeAdminDevices(user) {
  clearAllListeners();
  subscribeAppRelease(user);
  const q = query(collection(db, "devices"), where("authorizedAdminUid", "==", user.uid));
  state.unsubDevices = onSnapshot(
    q,
    (snap) => {
      state.devices = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (isDeviceOnline(b) ? 1 : 0) - (isDeviceOnline(a) ? 1 : 0));

      if (state.pingOfflineSet.size > 0 && state.pingBaselines) {
        for (const dev of state.devices) {
          const base = state.pingBaselines.get(dev.id) ?? 0;
          if (state.pingOfflineSet.has(dev.id) && dev.online === true && getHeartbeatMs(dev) > base) {
            state.pingOfflineSet.delete(dev.id);
          }
        }
      }

      reconcileFlashlightConfirmation();
      reconcileSirenConfirmation();
      $("device-count-badge").textContent = String(state.devices.length);

      if (state.selectedDeviceId && !state.devices.some((d) => d.id === state.selectedDeviceId)) {
        state.selectedDeviceId = null;
        localStorage.removeItem("shieldsync_web_selected_dev");
        clearDetailListeners();
      }
      renderDevicesList();
      renderGlobalUpdaterSection();
      renderSelectedDeviceDetails();
    },
    (err) => showToast(`Devices sync error: ${formatFirestoreError(err)}`)
  );
}

function selectDevice(deviceId) {
  if (state.selectedDeviceId !== deviceId) {
    stopWebRtcSession(true);
    state.useBackupLiveDeviceId = null;
    state.useBackupHighlightDeviceId = null;
    hideBackupFallbackModal();
  }
  state.selectedDeviceId = deviceId;
  state.dailyUsageList = [];
  state.selectedDateKey = null;
  state.preRecordedItems = [];
  state.auditLogs = [];
  state.recentCommands = [];
  state.loadedTabs.clear();
  if (deviceId) {
    const devObj = state.devices.find((d) => d.id === deviceId);
    appendRtcDiag(
      "DEVICE",
      `Selected ${deviceId} (${devObj?.deviceName || "?"}) v${devObj?.appVersionName || "?"}(${devObj?.appVersionCode || 0})`,
      {
        online: devObj?.online,
        effectiveOnline: isDeviceOnline(devObj),
        frozen: !!devObj?.commandsFrozen,
        sirenActive: !!devObj?.sirenActive
      }
    );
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

async function loadPreRecordedOnce(deviceId) {
  if (!state.user || !deviceId) return;
  const localRtcItems = state.preRecordedItems.filter((it) => String(it.id || "").startsWith("rtc_"));
  let backupItems = [];
  try {
    if (!backupAuth.currentUser && state.googleIdToken) {
      await syncBackupSignInWithToken(state.googleIdToken);
    }
    const bUser = backupAuth.currentUser;
    if (bUser?.email) {
      const snap = await getDocs(
        query(collection(backupDb, "backup_devices", deviceId, "pre_recorded"), where("adminEmail", "==", bUser.email))
      );
      const now = Date.now();
      backupItems = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((it) => {
          if (it.expiresAtMs && it.expiresAtMs <= now) {
            deleteDoc(doc(backupDb, "backup_devices", deviceId, "pre_recorded", it.id)).catch(() => {});
            return false;
          }
          return true;
        })
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    }
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
  const merged = [...localRtcItems, ...backupItems].sort((a, b) => {
    const aMs = (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : a.createdLocalMs || 0);
    const bMs = (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : b.createdLocalMs || 0);
    return bMs - aMs;
  });
  state.preRecordedItems = merged;
  state.loadedTabs.add("PRE_RECORDED");
  renderPreRecordedList();
}

async function loadDailyUsageOnce(deviceId) {
  if (!state.user || !deviceId) return;
  try {
    const snap = await getDocs(
      query(collection(db, "devices", deviceId, "daily_usage"), where("adminUid", "==", state.user.uid))
    );
    state.dailyUsageList = snap.docs
      .map((d) => d.data())
      .sort((a, b) => (b.dateKey || "").localeCompare(a.dateKey || ""));
    if (!state.selectedDateKey || !state.dailyUsageList.some((x) => x.dateKey === state.selectedDateKey)) {
      state.selectedDateKey = state.dailyUsageList[0]?.dateKey || new Date().toISOString().slice(0, 10);
    }
    state.loadedTabs.add("ANALYTICS");
    renderDailyUsage();
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
}

async function loadAuditLogsOnce(deviceId) {
  if (!state.user || !deviceId) return;
  try {
    const snap = await getDocs(
      query(collection(db, "devices", deviceId, "audit_logs"), where("adminUid", "==", state.user.uid))
    );
    const sorted = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) - (a.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER));
    if (sorted.length > 15 && !isInQuotaCooldown()) {
      trimSubCollectionTo10(deviceId, "audit_logs");
    }
    state.auditLogs = sorted.slice(0, 10);
    state.loadedTabs.add("HEALTH_LOGS");
    renderAuditLogs(state.auditLogs);
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
}

function syncActiveTabResources(deviceId) {
  clearTabStreamListeners();
  if (!state.user || !deviceId) return;

  if (state.activeTab === "LIVE_VIEW") {
    if (state.useBackupLiveDeviceId === deviceId && backupAuth.currentUser) {
      let backupFrameCount = 0;
      appendRtcDiag("BACKUP_LIVE", `Subscribing Backup #2 live_stream/latest for ${deviceId}`);
      const u1 = onSnapshot(
        doc(backupDb, "backup_devices", deviceId, "live_stream", "latest"),
        (snap) => {
          const frame = snap.exists() ? snap.data() : null;
          backupFrameCount++;
          if (backupFrameCount <= 3 || backupFrameCount % 20 === 0) {
            appendRtcDiag("BACKUP_FRAME", `Backup snapshot #${backupFrameCount} exists=${snap.exists()}`, frame ? {
              active: frame.active,
              src: frame.sourceType,
              seq: frame.frameSeq,
              hasImg: !!frame.frameBase64,
              audSeq: frame.audioSeq
            } : "null");
          }
          renderLiveStream(frame);
          if (frame?.active && frame.audioBase64) {
            playLivePcm8Base64(frame.audioBase64, frame.audioSeq, frame.audioSampleRate);
          }
        },
        (err) => {
          appendRtcDiag("BACKUP_LIVE_ERR", `Backup #2 live listener failed for ${deviceId}`, err);
          showToast(`Backup #2 stream error: ${err?.message || err}`);
        }
      );
      state.unsubTabStream.push(u1);
    } else {
      if (state.useBackupLiveDeviceId === deviceId && !backupAuth.currentUser) {
        appendRtcDiag("BACKUP_LIVE_ERR", "useBackupLiveDeviceId set but backupAuth.currentUser is null!");
      }
      renderLiveStream(null);
    }
  } else if (state.activeTab === "CONTROLS") {
    if (state.useBackupHighlightDeviceId === deviceId && backupAuth.currentUser) {
      const u1b = onSnapshot(
        doc(backupDb, "backup_devices", deviceId, "live_stream", "highlight_shot"),
        (snap) => {
          const hs = snap.exists() ? snap.data() : null;
          const bgImg = $("highlight-bg-img");
          const valid = hs && hs.frameBase64 && (!hs.expiresAtMs || hs.expiresAtMs > Date.now());
          if (valid) {
            bgImg.src = `data:image/jpeg;base64,${hs.frameBase64}`;
            bgImg.classList.remove("hidden");
          } else {
            bgImg.classList.add("hidden");
            bgImg.removeAttribute("src");
          }
        },
        (err) => appendRtcDiag("BACKUP_HL_ERR", "Backup highlight listener failed", err)
      );
      state.unsubTabStream.push(u1b);
    }
  } else if (state.activeTab === "PRE_RECORDED" && !state.loadedTabs.has("PRE_RECORDED")) {
    loadPreRecordedOnce(deviceId);
  } else if (state.activeTab === "ANALYTICS" && !state.loadedTabs.has("ANALYTICS")) {
    loadDailyUsageOnce(deviceId);
  } else if (state.activeTab === "HEALTH_LOGS" && !state.loadedTabs.has("HEALTH_LOGS")) {
    loadAuditLogsOnce(deviceId);
  }
}

function subscribeSelectedDeviceStreams(deviceId) {
  clearDetailListeners();
  if (!state.user || !deviceId) return;
  const uid = state.user.uid;
  const prevStatusById = new Map();
  let firstCmdSnapshot = true;

  // Keep only Pending Commands Queue live-subscribed; all other tabs load lazily via syncActiveTabResources()
  const u5 = onSnapshot(
    query(collection(db, "devices", deviceId, "commands"), where("adminUid", "==", uid)),
    (snap) => {
      const sorted = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) - (a.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER));

      const nextMap = new Map();
      for (const c of sorted) {
        nextMap.set(c.id, c);
        const prev = prevStatusById.get(c.id);
        if (!firstCmdSnapshot) {
          if (!prev) {
            appendRtcDiag("CMD_QUEUE", `Observed ${c.type} (${c.id}) status=${c.status || "PENDING"}`, {
              stream: c.stream,
              txt: c.textValue || ""
            });
          } else if (prev.status !== c.status || prev.resultMessage !== c.resultMessage) {
            appendRtcDiag("CMD_STATUS", `${c.type} (${c.id}): ${prev.status} -> ${c.status}`, c.resultMessage || "");
          }
        }
      }
      if (!firstCmdSnapshot) {
        for (const [oldId, oldCmd] of prevStatusById.entries()) {
          if (!nextMap.has(oldId)) {
            appendRtcDiag("CMD_REMOVED", `${oldCmd.type} (${oldId}) removed/auto-cleaned (last=${oldCmd.status})`);
          }
        }
      } else {
        firstCmdSnapshot = false;
        if (sorted.length > 0) {
          appendRtcDiag("CMD_INIT", `Initial command queue count=${sorted.length}`, sorted.slice(0, 4).map((x) => `${x.type}:${x.status}`));
        }
      }
      prevStatusById.clear();
      nextMap.forEach((v, k) => prevStatusById.set(k, { status: v.status, resultMessage: v.resultMessage, type: v.type }));

      state.recentCommands = sorted;
      reconcileFlashlightConfirmation();
      reconcileSirenConfirmation();
      renderRecentCommands(sorted.slice(0, 10));
      renderSelectedDeviceDetails();
    },
    (err) => {
      appendRtcDiag("CMD_STREAM_ERR", `Commands listener error for ${deviceId}`, err);
    }
  );

  state.unsubDetail = [u5];
  syncActiveTabResources(deviceId);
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
    const onlineNow = isDeviceOnline(dev);
    const missingTotal = (dev.missingPermissions?.length || 0) + (dev.stalePermissions?.length || 0);
    let glowClass = "";
    if (!onlineNow) glowClass = "offline-red";
    else if (dev.lostModeActive) glowClass = "glow-coral";
    else if (missingTotal > 0) glowClass = "glow-amber";
    else glowClass = "glow-cyan";

    card.className = `glass-card device-card ${glowClass} ${state.selectedDeviceId === dev.id ? "selected" : ""}`;
    card.onclick = () => selectDevice(dev.id);

    const topRow = document.createElement("div");
    topRow.className = "row-between";

    const titleWrap = document.createElement("div");
    titleWrap.className = "row-gap";
    const dot = document.createElement("span");
    dot.className = "dot-online";
    dot.style.background = onlineNow ? "var(--emerald)" : "var(--coral)";
    dot.style.boxShadow = onlineNow ? "0 0 10px var(--emerald)" : "0 0 10px var(--coral)";

    const nameBlock = document.createElement("div");
    const nameEl = document.createElement("div");
    nameEl.className = "device-title";
    nameEl.textContent = dev.deviceName || "Android Device";
    const metaEl = document.createElement("div");
    metaEl.className = "device-meta";
    metaEl.textContent = `${dev.deviceModel || "Android"} • ${dev.ownerEmail || ""}`;
    const seenEl = document.createElement("div");
    seenEl.className = "device-meta mono";
    seenEl.style.color = onlineNow ? "var(--emerald)" : "#fda4af";
    seenEl.textContent = `${onlineNow ? t.online : t.offline} • ${t.lastSeen} ${formatLastSeen(getHeartbeatMs(dev))}`;
    nameBlock.append(nameEl, metaEl, seenEl);
    titleWrap.append(dot, nameBlock);

    const arrow = document.createElement("span");
    arrow.className = onlineNow ? "accent-cyan" : "accent-coral";
    arrow.textContent = "→";
    topRow.append(titleWrap, arrow);

    const badges = document.createElement("div");
    badges.className = "badges-row";
    const statusPill = document.createElement("span");
    statusPill.className = `pill-badge ${onlineNow ? "badge-emerald" : "badge-coral"}`;
    statusPill.textContent = onlineNow ? t.online : t.offline;

    const bat = document.createElement("span");
    bat.className = `pill-badge ${(dev.batteryLevel || 0) <= 20 ? "badge-coral" : "badge-emerald"}`;
    bat.textContent = `${dev.batteryCharging ? "⚡" : "🔋"} ${dev.batteryLevel ?? 0}%`;

    const spd = document.createElement("span");
    spd.className = "pill-badge badge-cyan mono";
    spd.textContent = `↓ ${formatSpeed(dev.rxSpeedBps)}`;

    const scrInfo = getScreenLockDisplay(dev);
    const scrPill = document.createElement("span");
    scrPill.className = `pill-badge ${scrInfo.badgeClass}`;
    scrPill.textContent = scrInfo.text;

    const verPill = document.createElement("span");
    verPill.className = "pill-badge badge-cyan mono";
    verPill.textContent = dev.appVersionName ? `v${dev.appVersionName}` : "Legacy";

    const health = document.createElement("span");
    health.className = `pill-badge ${missingTotal > 0 ? "badge-amber" : "badge-emerald"}`;
    health.textContent = missingTotal > 0 ? `⚠ ${missingTotal}` : `✓ ${t.healthy}`;

    badges.append(statusPill, bat, spd, scrPill, verPill, health);
    if (dev.commandsFrozen) {
      const frz = document.createElement("span");
      frz.className = "pill-badge badge-coral";
      frz.textContent = `🛑 ${t.cmdsFrozenBanner}`;
      badges.appendChild(frz);
    }
    card.append(topRow, badges);
    container.appendChild(card);
  }
}

function getSelectedDevice() {
  return state.devices.find((d) => d.id === state.selectedDeviceId) || null;
}

function getPreviousLatestRelease() {
  if (state.releaseHistory.length > 0) return state.releaseHistory[0];
  if (state.appRelease && state.appRelease.versionName) return state.appRelease;
  return null;
}

function compareVersionStrings(a, b) {
  const pa = String(a || "").trim().replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "").trim().replace(/^v/i, "").split(/[^0-9]+/).filter(Boolean).map((n) => parseInt(n, 10) || 0);
  if (pa.length === 0 || pb.length === 0) {
    return String(a || "").localeCompare(String(b || ""), undefined, { numeric: true, sensitivity: "base" });
  }
  const maxLen = Math.max(pa.length, pb.length);
  for (let i = 0; i < maxLen; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function buildNextVersionSuggestions(prevVerName) {
  const cleaned = String(prevVerName || "").trim().replace(/^v/i, "");
  const parts = cleaned.split(".").map((n) => parseInt(n, 10)).filter((n) => !Number.isNaN(n));
  if (parts.length === 0) return ["2.5", "2.6", "3.0", "6.0"];
  const major = parts[0];
  const minor = parts[1] ?? 0;
  const out = [];
  if (parts.length >= 2) {
    out.push(`${major}.${minor + 1}`);
    out.push(`${major}.${minor + 2}`);
    out.push(`${major + 1}.0`);
    out.push(`${major + 2}.0`);
  } else {
    out.push(`${major}.1`);
    out.push(`${major + 1}`);
    out.push(`${major + 2}`);
  }
  return [...new Set(out)];
}

function validateStagingVersion() {
  const errBox = $("upd-ver-error-box");
  const saveBtn = $("btn-upd-save-release");
  const verName = ($("input-upd-ver-name")?.value || "").trim().replace(/^v/i, "");
  const verCode = Math.round(Number($("input-upd-ver-code")?.value || 0));
  const prev = getPreviousLatestRelease();

  let errMsg = "";
  if (!verName) {
    errMsg = state.lang === "BN" ? "নতুন ভার্সনের নাম লিখুন (যেমন: 2.5)।" : "Enter a new version name (e.g. 2.5).";
  } else if (prev && compareVersionStrings(verName, prev.versionName) <= 0) {
    const sug = buildNextVersionSuggestions(prev.versionName)[0] || "next";
    errMsg = state.lang === "BN"
      ? `⛔ আগের ভার্সন v${prev.versionName} বা তার নিচের কোনো ভার্সন দেওয়া যাবে না। এর পরের ভার্সন (যেমন: ${sug}) লিখুন।`
      : `⛔ Cannot select v${prev.versionName} or older. Enter a higher version (e.g. ${sug}).`;
  } else if (prev && prev.versionCode && verCode <= Number(prev.versionCode)) {
    errMsg = state.lang === "BN"
      ? `⛔ ভার্সন কোড আগের কোড (${prev.versionCode}) থেকে বড় হতে হবে (যেমন: ${Number(prev.versionCode) + 1})।`
      : `⛔ Version code must be greater than previous (${prev.versionCode}).`;
  }

  if (errBox) {
    if (errMsg && (state.pickedApk || $("upd-staging-box") && !$("upd-staging-box").classList.contains("hidden"))) {
      errBox.textContent = errMsg;
      errBox.classList.remove("hidden");
    } else {
      errBox.classList.add("hidden");
    }
  }
  if (saveBtn) {
    saveBtn.disabled = !!errMsg;
  }
  return !errMsg;
}

function renderGlobalUpdaterSection() {
  const rel = state.appRelease;
  const prevLatest = getPreviousLatestRelease();
  const isBn = state.lang === "BN";

  const summaryBadge = $("badge-release-summary");
  if (summaryBadge) {
    summaryBadge.textContent = rel?.versionName
      ? `Latest: v${rel.versionName} (${rel.versionCode || "--"})`
      : "No Release";
  }
  const updaterDot = $("dot-updater-badge");
  if (updaterDot) {
    updaterDot.classList.toggle("hidden", !rel?.versionName);
  }

  const latestCard = $("upd-latest-card");
  if (latestCard) {
    if (rel && rel.versionName) {
      latestCard.classList.remove("hidden");
      $("val-upd-latest-title").textContent = `Atr store v${rel.versionName} (Code ${rel.versionCode || "--"})`;
      $("val-upd-latest-size").textContent = rel.fileSizeBytes ? formatBytes(rel.fileSizeBytes) : "APK Ready";
      $("val-upd-latest-notes").textContent = rel.releaseNotes || (isBn ? "আপডেটের জন্য প্রস্তুত" : "Ready to install on devices");
    } else {
      latestCard.classList.add("hidden");
    }
  }

  const ghLink = $("btn-upd-open-github");
  if (ghLink) {
    const norm = normalizeGithubRepo($("input-upd-repo")?.value || state.githubRepoSaved || rel?.githubRepo || "");
    ghLink.href = norm.includes("/") ? `https://github.com/${norm}/releases/new` : "https://github.com";
  }

  const ghBadge = $("badge-upd-gh-status");
  if (ghBadge) {
    const repoOk = normalizeGithubRepo($("input-upd-repo")?.value || state.githubRepoSaved || "").includes("/");
    const tokOk = !!(state.githubToken || $("input-upd-gh-token")?.value || "").trim();
    if (repoOk && tokOk) {
      ghBadge.className = "pill-badge badge-emerald";
      ghBadge.textContent = isBn ? "✓ রেডি" : "✓ Ready";
    } else {
      ghBadge.className = "pill-badge badge-amber";
      ghBadge.textContent = isBn ? "সেটআপ বাকি" : "Setup Needed";
    }
  }

  // Staging guard banner & suggestion chips
  const guardBox = $("upd-prev-guard-box");
  const chipsRow = $("upd-ver-suggestions");
  if (guardBox && chipsRow) {
    if (prevLatest) {
      const suggestions = buildNextVersionSuggestions(prevLatest.versionName);
      guardBox.classList.remove("hidden");
      guardBox.textContent = isBn
        ? `📌 আগের সর্বশেষ ভার্সন: v${prevLatest.versionName} (Code ${prevLatest.versionCode}) — এর পরের ভার্সন (${suggestions.slice(0, 3).join(", ")}) লিখুন:`
        : `📌 Previous latest: v${prevLatest.versionName} (Code ${prevLatest.versionCode}) — choose a newer version (${suggestions.slice(0, 3).join(", ")}):`;
      chipsRow.classList.remove("hidden");
      chipsRow.innerHTML = "";
      const currentInputVer = ($("input-upd-ver-name")?.value || "").trim();
      for (const sug of suggestions) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `ver-chip-btn ${currentInputVer === sug ? "active" : ""}`;
        chip.textContent = `v${sug}`;
        chip.onclick = () => {
          $("input-upd-ver-name").value = sug;
          const nextCode = Math.max(Number(prevLatest.versionCode || 0) + 1, Number($("input-upd-ver-code").value || 0));
          $("input-upd-ver-code").value = String(nextCode);
          renderGlobalUpdaterSection();
        };
        chipsRow.appendChild(chip);
      }
    } else {
      guardBox.classList.add("hidden");
      chipsRow.classList.add("hidden");
    }
  }
  validateStagingVersion();

  // Render Version History list (Keep or Delete)
  const histBadge = $("badge-upd-history-count");
  const histList = $("upd-versions-history-list");
  if (histBadge) histBadge.textContent = String(state.releaseHistory.length);
  if (histList) {
    histList.innerHTML = "";
    if (state.releaseHistory.length === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "device-meta";
      emptyEl.textContent = isBn
        ? "এখনো কোনো ভার্সন সংরক্ষিত নেই। উপরে 'আপডেটেড ভার্সন আপলোড' চাপুন।"
        : "No saved versions yet. Tap 'Upload Updated Version' above.";
      histList.appendChild(emptyEl);
    } else {
      for (let idx = 0; idx < state.releaseHistory.length; idx++) {
        const ver = state.releaseHistory[idx];
        const isActive = rel && Number(rel.versionCode) === Number(ver.versionCode) && rel.apkUrl === ver.apkUrl;
        const item = document.createElement("div");
        item.className = `upd-history-item ${isActive ? "active-ver" : ""}`;

        const top = document.createElement("div");
        top.className = "row-between wrap-gap";
        const left = document.createElement("div");
        left.className = "row-gap";
        const title = document.createElement("strong");
        title.className = "mono";
        title.style.fontSize = "0.86rem";
        title.textContent = `v${ver.versionName} (Code ${ver.versionCode})`;
        left.appendChild(title);
        if (idx === 0) {
          const badge = document.createElement("span");
          badge.className = "pill-badge badge-emerald";
          badge.style.padding = "2px 8px";
          badge.style.fontSize = "0.7rem";
          badge.textContent = "Latest";
          left.appendChild(badge);
        } else if (isActive) {
          const badge = document.createElement("span");
          badge.className = "pill-badge badge-cyan";
          badge.style.padding = "2px 8px";
          badge.style.fontSize = "0.7rem";
          badge.textContent = isBn ? "সিলেক্টেড" : "Active";
          left.appendChild(badge);
        }

        const actions = document.createElement("div");
        actions.className = "row-gap";
        if (!isActive) {
          const selBtn = document.createElement("button");
          selBtn.type = "button";
          selBtn.className = "btn-mini";
          selBtn.textContent = isBn ? "সিলেক্ট" : "Use";
          selBtn.onclick = () => activateHistoryVersion(ver);
          actions.appendChild(selBtn);
        }
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-mini btn-mini-danger";
        delBtn.textContent = isBn ? "🗑 ডিলিট" : "🗑 Delete";
        delBtn.onclick = () => deleteHistoryVersion(ver);
        actions.appendChild(delBtn);

        top.append(left, actions);
        item.appendChild(top);

        const meta = document.createElement("div");
        meta.className = "device-meta";
        const sizeTxt = ver.fileSizeBytes ? formatBytes(ver.fileSizeBytes) : "";
        const fname = ver.fileName ? `${ver.fileName}` : "";
        meta.textContent = [fname, sizeTxt, ver.releaseNotes].filter(Boolean).join(" • ") || "APK";
        item.appendChild(meta);

        histList.appendChild(item);
      }
    }
  }

  const list = $("upd-batch-devices-list");
  if (!list) return;
  list.innerHTML = "";
  for (const dev of state.devices) {
    const checked = state.updSelectedDeviceIds.has(dev.id);
    const onlineNow = isDeviceOnline(dev);
    const row = document.createElement("label");
    row.className = `upd-device-row ${checked ? "checked" : ""}`;

    const top = document.createElement("div");
    top.className = "upd-device-row-top";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = checked;
    cb.onchange = () => {
      if (cb.checked) state.updSelectedDeviceIds.add(dev.id);
      else state.updSelectedDeviceIds.delete(dev.id);
      renderGlobalUpdaterSection();
    };

    const dot = document.createElement("span");
    dot.className = "dot-online";
    dot.style.width = "8px";
    dot.style.height = "8px";
    dot.style.background = onlineNow ? "var(--emerald)" : "var(--text-muted)";
    dot.style.boxShadow = onlineNow ? "0 0 8px var(--emerald)" : "none";

    const info = document.createElement("div");
    info.style.flex = "1";
    const nameEl = document.createElement("div");
    nameEl.style.fontWeight = "600";
    nameEl.style.fontSize = "0.88rem";
    nameEl.textContent = `${dev.deviceName || "Android"} (${dev.appVersionName ? `v${dev.appVersionName}` : "Legacy"})`;
    const subEl = document.createElement("div");
    subEl.className = "device-meta";
    subEl.textContent = getUpdateStateText(dev);
    info.append(nameEl, subEl);

    top.append(cb, dot, info);
    row.appendChild(top);

    if (dev.updateState === "DOWNLOADING") {
      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      fill.style.width = `${Math.max(0, Math.min(100, dev.updateProgressPct || 0))}%`;
      track.appendChild(fill);
      row.appendChild(track);
    }
    list.appendChild(row);
  }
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

  const onlineNow = isDeviceOnline(dev);
  $("det-device-name").textContent = dev.deviceName || "Android Device";
  $("det-device-meta").textContent = `${dev.deviceModel || ""} • ${dev.androidVersion || ""} • ${dev.ownerEmail || ""}`;
  $("det-last-seen").textContent = `${t.lastSeen} ${formatLastSeen(getHeartbeatMs(dev))}`;
  $("det-last-seen").style.color = onlineNow ? "var(--text-secondary)" : "#fda4af";

  const hdrCard = $("det-header-card");
  if (hdrCard) {
    hdrCard.classList.toggle("offline-red", !onlineNow);
  }
  const offBanner = $("det-offline-banner");
  if (offBanner) {
    offBanner.textContent = t.offlineWarningBanner;
    offBanner.classList.toggle("hidden", onlineNow);
  }

  const badge = $("det-status-badge");
  if (dev.pausedByOwner) {
    badge.className = "pill-badge badge-amber";
    badge.textContent = t.paused;
  } else if (onlineNow) {
    badge.className = "pill-badge badge-emerald";
    badge.textContent = t.online;
  } else {
    badge.className = "pill-badge badge-coral";
    badge.textContent = t.offline;
  }

  const flashUi = getEffectiveFlashlightUi(dev);
  const flashBtn = $("act-flashlight");
  flashBtn.classList.toggle("active", !flashUi.pending && !flashUi.checking && flashUi.on);
  flashBtn.classList.toggle("pending-on", flashUi.pending && flashUi.pendingTarget === true);
  flashBtn.classList.toggle("pending-off", flashUi.pending && flashUi.pendingTarget === false);
  flashBtn.classList.toggle("checking", flashUi.checking);
  flashBtn.disabled = flashUi.checking || flashUi.pending;
  if (flashUi.checking) {
    $("val-flashlight").textContent = t.statusChecking;
  } else if (flashUi.pending) {
    $("val-flashlight").textContent = flashUi.pendingTarget ? t.statusPendingOn : t.statusPendingOff;
  } else {
    $("val-flashlight").textContent = flashUi.on ? t.statusOn : t.statusOff;
  }
  const sirenUi = getEffectiveSirenUi(dev);
  const sirenBtn = $("act-siren");
  sirenBtn.classList.toggle("active-danger", !sirenUi.pending && !sirenUi.checking && !sirenUi.cancelling && sirenUi.active);
  sirenBtn.classList.toggle("pending-on", sirenUi.pending && sirenUi.pendingTarget === true);
  sirenBtn.classList.toggle("pending-off", sirenUi.pending && sirenUi.pendingTarget === false);
  sirenBtn.classList.toggle("checking", sirenUi.checking || sirenUi.cancelling);
  sirenBtn.disabled = sirenUi.checking || sirenUi.cancelling;
  if (sirenUi.cancelling) {
    $("val-siren").textContent = t.statusCancelling;
  } else if (sirenUi.checking) {
    $("val-siren").textContent = t.statusChecking;
  } else if (sirenUi.pending) {
    $("val-siren").textContent = sirenUi.pendingTarget ? t.statusPendingCancelOn : t.statusPendingCancelOff;
  } else {
    $("val-siren").textContent = sirenUi.active ? t.statusStillPlaying : t.statusOff;
  }

  const wifiOn = !!dev.wifiEnabled;
  const mobOn = !!dev.mobileDataEnabled;
  const btOn = !!dev.bluetoothEnabled;
  $("val-network-type").textContent = dev.networkType || "UNKNOWN";

  $("det-pill-wifi").className = `pill-badge mono ${wifiOn ? "badge-emerald" : ""}`;
  $("det-pill-wifi").textContent = `${t.wifi}: ${wifiOn ? "ON" : "OFF"}`;
  $("det-pill-mobdata").className = `pill-badge mono ${mobOn ? "badge-cyan" : ""}`;
  $("det-pill-mobdata").textContent = `${t.mobileData}: ${mobOn ? "ON" : "OFF"}`;
  $("det-pill-bt").className = `pill-badge mono ${btOn ? "badge-cyan" : ""}`;
  $("det-pill-bt").textContent = `BT: ${btOn ? "ON" : "OFF"}`;

  const scrInfo = getScreenLockDisplay(dev);
  $("det-pill-screen").className = `pill-badge ${scrInfo.badgeClass}`;
  $("det-pill-screen").textContent = scrInfo.text;
  $("det-pill-version").className = "pill-badge badge-cyan mono";
  $("det-pill-version").textContent = dev.appVersionName ? `v${dev.appVersionName} (${dev.appVersionCode || 0})` : "Legacy";

  const isFrozen = !!dev.commandsFrozen;
  const frozenPill = $("det-pill-frozen");
  if (frozenPill) {
    frozenPill.textContent = `🛑 ${t.cmdsFrozenBanner}`;
    frozenPill.classList.toggle("hidden", !isFrozen);
  }
  const cmdCard = $("cmd-control-card");
  if (cmdCard) {
    cmdCard.className = `glass-card stack-xs ${isFrozen ? "glow-coral" : "glow-cyan"}`;
  }
  const cmdStateBadge = $("badge-cmds-state");
  if (cmdStateBadge) {
    cmdStateBadge.className = `pill-badge ${isFrozen ? "badge-coral" : "badge-emerald"}`;
    cmdStateBadge.textContent = isFrozen ? t.cmdsFrozenBanner : t.statusOn;
  }
  const cmdDesc = $("lbl-cmd-control-desc");
  if (cmdDesc) {
    cmdDesc.textContent = isFrozen ? t.cmdsFrozenDesc : t.cmdsActiveDesc;
  }
  const resumeBtn = $("btn-resume-cmds");
  if (resumeBtn) {
    resumeBtn.classList.toggle("hidden", !isFrozen);
  }
  const stopBtnLogs = $("btn-clear-stop-cmds-logs");
  if (stopBtnLogs) {
    stopBtnLogs.textContent = isFrozen ? t.resumeCmds : t.clearStopCmds;
    stopBtnLogs.className = `btn-mini ${isFrozen ? "btn-mini-emerald" : "btn-mini-danger"}`;
  }

  // Per-Device Auto-Sync Mode
  const autoSync = dev.autoSyncMode === "EVERY_10_MIN" ? "EVERY_10_MIN" : "NEVER";
  const autoBadge = $("badge-autosync-mode");
  if (autoBadge) {
    autoBadge.textContent = autoSync === "EVERY_10_MIN" ? "10 MIN" : "NEVER (0 Quota)";
    autoBadge.className = `pill-badge mono ${autoSync === "EVERY_10_MIN" ? "badge-amber" : "badge-emerald"}`;
  }
  document.querySelectorAll(".autosync-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.autosync === autoSync);
  });

  // App Update Tab (TAB 7)
  $("val-det-upd-lastseen").textContent = `${t.lastSeen} ${formatLastSeen(getHeartbeatMs(dev))}`;
  $("val-det-screen-badge").className = `pill-badge ${scrInfo.badgeClass}`;
  $("val-det-screen-badge").textContent = scrInfo.text;
  $("val-det-installed-ver").textContent = dev.appVersionName
    ? `v${dev.appVersionName} (Build ${dev.appVersionCode || 0})`
    : "Legacy (Pre-OTA)";
  $("val-det-target-ver").textContent = state.appRelease?.apkUrl
    ? `v${state.appRelease.versionName} (Build ${state.appRelease.versionCode})`
    : "Not Configured";

  const stBadge = $("val-det-upd-state");
  stBadge.textContent = getUpdateStateText(dev);
  stBadge.className = `pill-badge ${
    dev.updateState === "FAILED" ? "badge-coral"
      : dev.updateState === "NEEDS_INSTALL_PERMISSION" ? "badge-amber"
      : (dev.updateState === "UPDATED" || dev.updateState === "DOWNLOADED" || dev.updateState === "INSTALL_PROMPT_SHOWN") ? "badge-emerald"
      : "badge-cyan"
  }`;

  const pctUpd = Math.max(0, Math.min(100, Number(dev.updateProgressPct || 0)));
  $("bar-det-upd-progress").style.width = `${pctUpd}%`;
  $("val-det-upd-bytes").textContent = `${formatBytes(dev.updateDownloadedBytes)} / ${formatBytes(dev.updateTotalBytes)} (${pctUpd}%)`;
  $("val-det-upd-speed").textContent = dev.updateState === "DOWNLOADING"
    ? `${formatSpeed(dev.updateSpeedBps)} • ${dev.updateEtaSec || 0}s`
    : `${pctUpd}%`;
  const updErrEl = $("val-det-upd-error");
  if (dev.updateError) {
    updErrEl.classList.remove("hidden");
    updErrEl.textContent = dev.updateError;
  } else {
    updErrEl.classList.add("hidden");
  }

  $("act-wifi").classList.toggle("active-emerald", wifiOn);
  $("val-wifi").textContent = wifiOn ? t.statusOn : t.statusOff;
  $("act-mobile-data").classList.toggle("active-cyan", mobOn);
  $("val-mobile-data").textContent = mobOn ? t.statusOn : t.statusOff;
  $("act-bluetooth").classList.toggle("active-cyan", btOn);
  $("val-bluetooth").textContent = btOn ? t.statusOn : t.statusOff;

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

  // Audio Recording state sync on both buttons
  const recActive = !!dev.audioRecordingActive;
  const liveRecBtn = $("btn-live-record-clip");
  liveRecBtn.textContent = recActive ? t.stopAudioRecord : t.recordFromLive;
  liveRecBtn.className = `btn flex-1 ${recActive ? "btn-danger" : "btn-emerald"}`;

  const preRecBtn = $("btn-prerec-audio");
  preRecBtn.textContent = recActive ? t.stopAudioRecord : t.startAudioRec;
  preRecBtn.className = `btn ${recActive ? "btn-danger" : "btn-emerald"}`;

  // Stream Quality Controls
  const prof = dev.streamProfile || "SMOOTH";
  $("val-stream-profile-badge").textContent = prof;
  document.querySelectorAll(".profile-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.profile === prof);
  });
  if (document.activeElement !== $("slider-stream-quality")) {
    const q = dev.streamQualityPct ?? 35;
    $("slider-stream-quality").value = q;
    $("val-stream-quality").textContent = `${q}%`;
  }
  if (document.activeElement !== $("slider-stream-fps")) {
    const f = dev.streamFps ?? 1.0;
    $("slider-stream-fps").value = f;
    $("val-stream-fps").textContent = `${Number(f).toFixed(1)} fps`;
  }
  if (document.activeElement !== $("slider-stream-bitrate")) {
    const kb = dev.streamBitrateKbps ?? 250;
    $("slider-stream-bitrate").value = kb;
    $("val-stream-bitrate").textContent = `${kb} kbps`;
  }

  // Hardware stats
  $("val-stat-battery").textContent = `${dev.batteryLevel ?? 0}% (${Number(dev.batteryTempC || 0).toFixed(1)}°C)`;
  $("val-stat-ram").textContent = `${dev.ramUsedMb ?? 0}/${dev.ramTotalMb ?? 0} MB`;
  $("val-stat-storage").textContent = `${formatBytes(dev.storageUsedBytes)} / ${formatBytes(dev.storageTotalBytes)}`;

  // Cloud Storage Meter
  const est = Number(dev.storageEstimatedBytes || 0);
  const pct = Math.max(1, Math.min(100, (est / SPARK_FREE_STORAGE_BYTES) * 100));
  const labelText = `${formatBytes(est)} / 1.00 GB`;
  $("val-storage-meter-1").textContent = labelText;
  $("val-storage-meter-2").textContent = labelText;
  $("bar-storage-meter-1").style.width = `${pct}%`;
  $("bar-storage-meter-2").style.width = `${pct}%`;

  // Location Tab & Quick Card (Preserved Offline!)
  const lat = Number(dev.latitude || 0);
  const lon = Number(dev.longitude || 0);
  const hasLoc = lat !== 0 || lon !== 0;

  const locEl = $("val-stat-location");
  locEl.innerHTML = "";
  if (!hasLoc) {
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

  const locBadge = $("val-loc-online-badge");
  locBadge.className = `pill-badge ${onlineNow ? "badge-emerald" : "badge-coral"}`;
  locBadge.textContent = onlineNow ? t.online : t.offline;
  $("val-loc-coords").textContent = hasLoc ? `${lat.toFixed(5)}, ${lon.toFixed(5)}` : "Unavailable";
  $("val-loc-acc").textContent = dev.locationAccuracyM > 0 ? `±${Math.round(dev.locationAccuracyM)} m` : "--";
  $("val-loc-updated-at").textContent = formatDateTime(dev.locationUpdatedAtMs);

  const mapFrame = $("location-map-frame");
  const mapsLink = $("btn-open-maps");
  if (hasLoc) {
    const delta = 0.008;
    const bbox = `${lon - delta},${lat - delta},${lon + delta},${lat + delta}`;
    const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
    if (mapFrame.dataset.coordKey !== `${lat.toFixed(4)},${lon.toFixed(4)}`) {
      mapFrame.src = mapSrc;
      mapFrame.dataset.coordKey = `${lat.toFixed(4)},${lon.toFixed(4)}`;
    }
    mapFrame.classList.remove("hidden");
    mapsLink.href = `https://maps.google.com/?q=${lat},${lon}`;
    mapsLink.classList.remove("hidden");
  } else {
    mapFrame.classList.add("hidden");
    mapsLink.classList.add("hidden");
  }

  $("val-dl-speed").textContent = formatSpeed(dev.rxSpeedBps);
  $("val-ul-speed").textContent = formatSpeed(dev.txSpeedBps);

  // Retention
  const retDays = Number(dev.retentionDays || 30);
  $("val-retention-days").textContent = `${retDays} ${t.daysUnit}`;
  document.querySelectorAll(".ret-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.days) === retDays);
  });

  // Uninstall Protection
  $("toggle-uninstall-block").checked = !!dev.uninstallBlockEnabled;
  $("uninstall-block-card").className = `glass-card stack-xs ${dev.uninstallBlockEnabled ? "glow-emerald" : "glow-amber"}`;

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
  const t = STRINGS[state.lang] || STRINGS.BN;
  const img = $("live-frame-img");
  const vid = $("live-webrtc-video");
  const idle = $("live-idle-text");
  const badge = $("live-source-badge");
  const audioBtn = $("btn-audio-only-live");

  const hasRtcVideo = Boolean(vid && vid.srcObject && vid.srcObject.getVideoTracks().length > 0 && state.rtcConnState === "CONNECTED");
  const rtcAudioOnly = state.rtcMode === "AUDIO_ONLY" && (state.rtcConnState === "CONNECTING" || state.rtcConnState === "CONNECTED");
  const audioOnlyActive = rtcAudioOnly || !!(frame?.active && frame?.sourceType === "AUDIO_ONLY");
  audioBtn.textContent = audioOnlyActive ? t.audioLiveStop : t.audioLiveStart;
  audioBtn.className = `btn flex-1 ${audioOnlyActive ? "btn-danger" : "btn-outline"}`;

  updateRtcStatusPill();

  if (hasRtcVideo) {
    vid.classList.remove("hidden");
    img.classList.add("hidden");
    idle.classList.add("hidden");
    badge.textContent = `${state.rtcMode} (P2P)`;
    return;
  }
  if (vid) vid.classList.add("hidden");

  if (state.rtcMode === "SCREENSHOT_VIEW" && state.rtcConnState === "CONNECTED" && !img.classList.contains("hidden")) {
    badge.textContent = "SCREENSHOT_VIEW (P2P)";
    idle.classList.add("hidden");
    return;
  }

  if (rtcAudioOnly) {
    badge.textContent = state.rtcConnState === "CONNECTED" ? "AUDIO_ONLY (P2P)" : "CONNECTING (P2P)...";
    img.classList.add("hidden");
    idle.classList.remove("hidden");
    idle.textContent = state.rtcConnState === "CONNECTED"
      ? "🎙️ WebRTC P2P Audio Active (0 Firebase Quota)"
      : "⏳ Connecting WebRTC P2P Audio...";
    return;
  }

  if (state.rtcConnState === "CONNECTING" && state.rtcMode !== "IDLE") {
    badge.textContent = `${state.rtcMode} (P2P)...`;
    img.classList.add("hidden");
    idle.classList.remove("hidden");
    idle.textContent = `⏳ Connecting WebRTC P2P (${state.rtcMode})...`;
    return;
  }

  if (!frame) {
    badge.textContent = "IDLE";
    img.classList.add("hidden");
    idle.classList.remove("hidden");
    idle.textContent = "Stream Idle";
    $("val-mic-db").textContent = "0.0 dB";
    $("bar-mic-db").style.width = "0%";
    return;
  }

  badge.textContent = `${frame.sourceType || "IDLE"} (Backup #2)`;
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
    idle.textContent = frame.active
      ? (frame.sourceType === "AUDIO_ONLY" ? "🎙️ Backup Audio Stream Active (Click Listen Live Audio above)" : `Waiting for frame (${frame.sourceType})...`)
      : "Stream Idle";
  }
}

function renderPreRecordedList() {
  const list = $("prerec-list");
  if (!list) return;
  const t = STRINGS[state.lang] || STRINGS.BN;
  const dev = getSelectedDevice();
  const now = Date.now();
  list.innerHTML = "";

  const validItems = state.preRecordedItems.filter((it) => !it.expiresAtMs || it.expiresAtMs > now);
  if (validItems.length === 0) {
    const c = document.createElement("div");
    c.className = "glass-card";
    const p = document.createElement("p");
    p.className = "card-desc";
    p.textContent = t.noPrerec;
    c.appendChild(p);
    list.appendChild(c);
    return;
  }

  for (const item of validItems) {
    const card = document.createElement("div");
    card.className = "glass-card stack-gap";

    const remSec = Math.max(0, Math.floor(((item.expiresAtMs || now) - now) / 1000));
    const mm = String(Math.floor(remSec / 60)).padStart(2, "0");
    const ss = String(remSec % 60).padStart(2, "0");

    const top = document.createElement("div");
    top.className = "row-between";
    const titleWrap = document.createElement("div");
    titleWrap.className = "row-gap";
    const title = document.createElement("strong");
    title.className = "accent-cyan mono";
    title.textContent = item.mediaType || "MEDIA";
    const srcPill = document.createElement("span");
    srcPill.className = `pill-badge mono ${String(item.id || "").startsWith("rtc_") ? "badge-emerald" : "badge-amber"}`;
    srcPill.textContent = String(item.id || "").startsWith("rtc_") ? "WebRTC P2P" : "Backup #2";
    titleWrap.append(title, srcPill);
    const timer = document.createElement("span");
    timer.className = `pill-badge mono ${remSec < 120 ? "badge-coral" : "badge-amber"}`;
    timer.textContent = `⏳ ${mm}:${ss}`;
    top.append(titleWrap, timer);

    const meta = document.createElement("div");
    meta.className = "device-meta mono";
    meta.textContent = `${formatBytes(item.sizeBytes)}${item.durationMs > 0 ? ` • ${Math.round(item.durationMs / 1000)}s` : ""}`;

    card.append(top, meta);

    const mime = item.mimeType || (item.mediaType === "AUDIO" ? "audio/mp4" : "image/jpeg");
    const dataUri = `data:${mime};base64,${item.dataBase64 || ""}`;

    if (item.mediaType === "AUDIO") {
      const audioEl = document.createElement("audio");
      audioEl.controls = true;
      audioEl.className = "prerec-audio-player";
      audioEl.src = dataUri;
      card.appendChild(audioEl);
    } else if (item.dataBase64) {
      const img = document.createElement("img");
      img.className = "prerec-preview-img";
      img.src = dataUri;
      img.alt = item.mediaType;
      card.appendChild(img);
    }

    const actions = document.createElement("div");
    actions.className = "row-gap wrap-gap";
    const ext = item.mediaType === "AUDIO" ? "m4a" : "jpg";
    const dl = document.createElement("a");
    dl.className = "btn btn-outline flex-1";
    dl.href = dataUri;
    dl.download = `ShieldSync_${item.mediaType}_${item.id.slice(-6)}.${ext}`;
    dl.textContent = t.download;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-danger-outline";
    del.textContent = t.deleteBtn;
    del.onclick = () => {
      if (!dev) return;
      if (String(item.id || "").startsWith("rtc_")) {
        state.preRecordedItems = state.preRecordedItems.filter((it) => it.id !== item.id);
        renderPreRecordedList();
        return;
      }
      const targetRef = String(item.id || "").startsWith("brec_")
        ? doc(backupDb, "backup_devices", dev.id, "pre_recorded", item.id)
        : doc(db, "devices", dev.id, "pre_recorded", item.id);
      deleteDoc(targetRef)
        .then(() => {
          state.preRecordedItems = state.preRecordedItems.filter((it) => it.id !== item.id);
          renderPreRecordedList();
        })
        .catch((e) => showToast(e.message));
    };

    actions.append(dl, del);
    card.appendChild(actions);
    list.appendChild(card);
  }
}

function renderDailyUsage() {
  const t = STRINGS[state.lang] || STRINGS.BN;
  const chipsRow = $("analytics-day-chips");
  const datePicker = $("analytics-date-picker");

  chipsRow.innerHTML = "";
  for (const d of state.dailyUsageList) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `day-chip mono ${d.dateKey === state.selectedDateKey ? "active" : ""}`;
    btn.textContent = d.dateKey;
    btn.onclick = () => {
      state.selectedDateKey = d.dateKey;
      renderDailyUsage();
    };
    chipsRow.appendChild(btn);
  }

  if (state.selectedDateKey && document.activeElement !== datePicker) {
    datePicker.value = state.selectedDateKey;
  }

  const summary = state.dailyUsageList.find((x) => x.dateKey === state.selectedDateKey) || null;
  const apps = summary?.topApps || [];
  const computedScreenMs = Number(summary?.totalScreenTimeMs || 0) ||
    apps.reduce((acc, a) => acc + Number(a.foregroundMs || 0), 0);

  $("val-total-screen-time").textContent = `${formatDurationMs(computedScreenMs)} (${summary?.dateKey || state.selectedDateKey || "--"})`;
  $("val-wifi-dl").textContent = formatBytes(summary?.wifiRxBytes || 0);
  $("val-wifi-ul").textContent = formatBytes(summary?.wifiTxBytes || 0);
  $("val-mob-dl").textContent = formatBytes(summary?.mobileRxBytes || 0);
  $("val-mob-ul").textContent = formatBytes(summary?.mobileTxBytes || 0);
  $("val-total-today").textContent = formatBytes(summary?.totalBytes || 0);

  const list = $("top-apps-list");
  list.innerHTML = "";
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
  const dev = getSelectedDevice();
  const list = $("commands-list");
  const clearBtn = $("btn-clear-cmds");
  if (clearBtn) clearBtn.classList.toggle("hidden", cmds.length === 0);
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

    const right = document.createElement("div");
    right.className = "row-gap";
    const st = document.createElement("span");
    const ok = cmd.status === "EXECUTED";
    st.className = `pill-badge ${ok ? "badge-emerald" : cmd.status === "PENDING" ? "badge-amber" : "badge-coral"}`;
    st.textContent = cmd.status;
    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-del-btn";
    del.title = "Delete";
    del.textContent = "🗑";
    del.onclick = () => {
      if (dev) deleteDoc(doc(db, "devices", dev.id, "commands", cmd.id)).catch((e) => showToast(e.message));
    };
    right.append(st, del);

    row.append(title, right);
    const msg = document.createElement("div");
    msg.className = "card-desc";
    msg.textContent = cmd.resultMessage || (cmd.status === "PENDING" ? "Waiting for Receiver..." : "");
    card.append(row, msg);
    list.appendChild(card);
  }
}

function renderAuditLogs(logs) {
  const dev = getSelectedDevice();
  const t = STRINGS[state.lang] || STRINGS.BN;
  const list = $("audit-logs-list");
  const clearBtn = $("btn-clear-logs");
  if (clearBtn) clearBtn.classList.toggle("hidden", logs.length === 0);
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

    const right = document.createElement("div");
    right.className = "row-gap";
    const status = document.createElement("span");
    status.className = `pill-badge ${log.status === "BLOCKED" ? "badge-amber" : "badge-emerald"}`;
    status.textContent = log.status || "OK";
    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-del-btn";
    del.title = "Delete";
    del.textContent = "🗑";
    del.onclick = () => {
      if (!dev) return;
      deleteDoc(doc(db, "devices", dev.id, "audit_logs", log.id))
        .then(() => {
          state.auditLogs = state.auditLogs.filter((l) => l.id !== log.id);
          renderAuditLogs(state.auditLogs);
        })
        .catch((e) => showToast(e.message));
    };
    right.append(status, del);

    row.append(action, right);
    const detail = document.createElement("div");
    detail.className = "card-desc";
    detail.textContent = log.detail || "";
    card.append(row, detail);
    list.appendChild(card);
  }
}

// ---------------- FIRESTORE ACTIONS ----------------
function displayPairingCode(code) {
  if (!code) return;
  const t = STRINGS[state.lang] || STRINGS.BN;
  state.pairingCode = { code, expiresAtMs: PERMANENT_PAIRING_EXPIRES_MS };
  clearInterval(state.pairingTimerInterval);
  setText("pairing-code-value", code);
  setText("pairing-code-timer", t.pairingBadgePerm);
  $("pairing-code-display")?.classList.remove("hidden");
  setText("nav-pairing-code-value", code);
  $("nav-pairing-pill")?.classList.remove("hidden");
}

function clearPairingCodeUi() {
  clearInterval(state.pairingTimerInterval);
  state.pairingCode = null;
  state.pairingEnsurePromise = null;
  setText("pairing-code-value", "------");
  setText("nav-pairing-code-value", "------");
  $("pairing-code-display")?.classList.add("hidden");
  $("nav-pairing-pill")?.classList.add("hidden");
}

async function copyCurrentPairingCode() {
  const code = state.pairingCode?.code || $("pairing-code-value")?.textContent || "";
  if (!code || code === "------") return;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(code);
    } else {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast(state.lang === "BN" ? `কোড কপি হয়েছে: ${code}` : `Copied pairing code: ${code}`);
  } catch (_) {}
}

async function findUnused6DigitCode(excludeCode = null) {
  for (let i = 0; i < 8; i++) {
    const cand = String(Math.floor(100000 + Math.random() * 899999));
    if (excludeCode && cand === excludeCode) continue;
    try {
      let snap;
      try {
        snap = await getDocFromServer(doc(db, "pairing_codes", cand));
      } catch (_) {
        snap = await getDoc(doc(db, "pairing_codes", cand));
      }
      if (!snap.exists()) return cand;
    } catch (_) {
      return cand;
    }
  }
  return String(Math.floor(100000 + Math.random() * 899999));
}

async function ensurePersistentPairingCode(user) {
  if (!user) return null;
  if (state.pairingEnsurePromise) return state.pairingEnsurePromise;

  state.pairingEnsurePromise = (async () => {
    try {
      const now = Date.now();
      const snap = await getDocs(
        query(collection(db, "pairing_codes"), where("adminUid", "==", user.uid))
      );
      const validDocs = snap.docs
        .filter((d) => {
          const data = d.data() || {};
          return data.active !== false && (!data.expiresAtMs || data.expiresAtMs > now);
        })
        .sort((a, b) => {
          const at = a.data().updatedAt?.seconds || a.data().createdAt?.seconds || 0;
          const bt = b.data().updatedAt?.seconds || b.data().createdAt?.seconds || 0;
          return bt - at;
        });

      if (validDocs.length > 0) {
        const chosen = validDocs[0];
        displayPairingCode(chosen.id);
        const chosenData = chosen.data() || {};
        if ((chosenData.expiresAtMs || 0) < PERMANENT_PAIRING_EXPIRES_MS) {
          updateDoc(chosen.ref, {
            expiresAtMs: PERMANENT_PAIRING_EXPIRES_MS,
            active: true,
            updatedAt: serverTimestamp()
          }).catch(() => {});
        }
        // Clean up any duplicate or expired pairing codes for this Admin
        for (const d of snap.docs) {
          if (d.id !== chosen.id) {
            deleteDoc(d.ref).catch(() => {});
          }
        }
        return chosen.id;
      }

      // First login or all previous expired: auto-create persistent code
      const code = await findUnused6DigitCode();
      const safeEmail = (user.email || "admin@shieldsync.app").slice(0, 200);
      const safeName = (user.displayName || "").slice(0, 120);

      await setDoc(doc(db, "pairing_codes", code), {
        adminUid: user.uid,
        adminEmail: safeEmail,
        adminName: safeName,
        expiresAtMs: PERMANENT_PAIRING_EXPIRES_MS,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      for (const d of snap.docs) {
        if (d.id !== code) deleteDoc(d.ref).catch(() => {});
      }
      displayPairingCode(code);
      return code;
    } catch (err) {
      console.warn("ensurePersistentPairingCode error:", err);
      return null;
    } finally {
      state.pairingEnsurePromise = null;
    }
  })();

  return state.pairingEnsurePromise;
}

async function generatePairingCode() {
  if (!state.user) return;
  const btn = $("btn-generate-code");
  if (btn) btn.disabled = true;
  try {
    const prevCode = state.pairingCode?.code || null;
    const code = await findUnused6DigitCode(prevCode);
    const safeEmail = (state.user.email || "admin@shieldsync.app").slice(0, 200);
    const safeName = (state.user.displayName || "").slice(0, 120);

    const existingSnap = await getDocs(
      query(collection(db, "pairing_codes"), where("adminUid", "==", state.user.uid))
    );

    await setDoc(doc(db, "pairing_codes", code), {
      adminUid: state.user.uid,
      adminEmail: safeEmail,
      adminName: safeName,
      expiresAtMs: PERMANENT_PAIRING_EXPIRES_MS,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // Invalidate & remove all previous codes owned by this Admin so old codes stop working immediately
    const batch = writeBatch(db);
    let hasDeletes = false;
    for (const d of existingSnap.docs) {
      if (d.id !== code) {
        batch.delete(d.ref);
        hasDeletes = true;
      }
    }
    if (hasDeletes) {
      await batch.commit().catch(() => {});
    }

    displayPairingCode(code);
    showToast(
      state.lang === "BN"
        ? `নতুন স্থায়ী কোড তৈরি হয়েছে: ${code} (আগের কোড বাতিল হয়েছে)`
        : `New permanent code: ${code} (previous code invalidated)`
    );
  } catch (err) {
    showToast(formatFirestoreError(err));
  } finally {
    if (btn) btn.disabled = false;
  }
}

const trimInFlight = new Set();
const trimLastMs = new Map();

async function trimSubCollectionTo10(deviceId, subCol, force = false) {
  if (!state.user || !deviceId || isInQuotaCooldown()) return;
  const key = `${deviceId}:${subCol}`;
  const now = Date.now();
  if (!force && now - (trimLastMs.get(key) || 0) < 120000) return;
  if (trimInFlight.has(key)) return;
  trimInFlight.add(key);
  trimLastMs.set(key, now);
  try {
    const snap = await getDocs(
      query(collection(db, "devices", deviceId, subCol), where("adminUid", "==", state.user.uid))
    );
    const docs = subCol === "commands"
      ? snap.docs.filter((d) => d.data().status !== "PENDING")
      : snap.docs;
    const triggerLimit = force ? 10 : 15;
    if (docs.length <= triggerLimit) return;
    const sorted = docs
      .map((d) => ({ ref: d.ref, data: d.data() }))
      .sort((a, b) => (b.data.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) - (a.data.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER));
    const toDelete = sorted.slice(10);
    for (let i = 0; i < toDelete.length; i += 400) {
      const batch = writeBatch(db);
      for (const item of toDelete.slice(i, i + 400)) {
        batch.delete(item.ref);
      }
      await batch.commit();
    }
  } catch (_) {
  } finally {
    trimInFlight.delete(key);
  }
}

async function clearAllSubCollection(subCol) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  try {
    const snap = await getDocs(
      query(collection(db, "devices", dev.id, subCol), where("adminUid", "==", state.user.uid))
    );
    if (snap.empty) return;
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db);
      for (const d of snap.docs.slice(i, i + 400)) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
    if (subCol === "audit_logs") {
      state.auditLogs = [];
      renderAuditLogs([]);
    } else if (subCol === "pre_recorded") {
      state.preRecordedItems = [];
      renderPreRecordedList();
    }
    showToast(state.lang === "BN" ? "সবগুলো এন্ট্রি মুছে ফেলা হয়েছে" : "All entries cleared");
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
}

function notifyCommandsFrozen() {
  showToast(
    state.lang === "BN"
      ? "🛑 কমান্ড বন্ধ করা আছে! আগে 'পুনরায় কমান্ড চালু করুন' চাপুন।"
      : "🛑 Commands are frozen! Tap 'Resume Commands' first."
  );
}

async function clearAllAndStopCommands() {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  const btn1 = $("btn-clear-stop-cmds");
  const btn2 = $("btn-clear-stop-cmds-logs");
  if (btn1) btn1.disabled = true;
  if (btn2) btn2.disabled = true;
  try {
    const snap = await getDocs(
      query(collection(db, "devices", dev.id, "commands"), where("adminUid", "==", state.user.uid))
    );
    if (!snap.empty) {
      for (let i = 0; i < snap.docs.length; i += 400) {
        const batch = writeBatch(db);
        for (const d of snap.docs.slice(i, i + 400)) {
          batch.delete(d.ref);
        }
        await batch.commit();
      }
    }
    await updateDoc(doc(db, "devices", dev.id), {
      commandsFrozen: true,
      updatedAt: serverTimestamp()
    });
    clearPendingFlashlight(dev.id);
    clearPendingSiren(dev.id);
    renderSelectedDeviceDetails();
    showToast(
      state.lang === "BN"
        ? "🛑 সব কমান্ড মুছে ফেলা হয়েছে এবং নতুন কমান্ড বন্ধ করা হয়েছে"
        : "🛑 All commands cleared and new commands blocked"
    );
  } catch (err) {
    showToast(formatFirestoreError(err));
  } finally {
    if (btn1) btn1.disabled = false;
    if (btn2) btn2.disabled = false;
  }
}

async function resumeCommands() {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  const btn1 = $("btn-resume-cmds");
  const btn2 = $("btn-clear-stop-cmds-logs");
  if (btn1) btn1.disabled = true;
  if (btn2) btn2.disabled = true;
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      commandsFrozen: false,
      updatedAt: serverTimestamp()
    });
    showToast(
      state.lang === "BN"
        ? "▶ কমান্ড সিস্টেম আবার চালু হয়েছে"
        : "▶ Commands resumed"
    );
  } catch (err) {
    showToast(formatFirestoreError(err));
  } finally {
    if (btn1) btn1.disabled = false;
    if (btn2) btn2.disabled = false;
  }
}

function clearPendingFlashlight(deviceId) {
  const entry = state.pendingFlashlightMap.get(deviceId);
  if (entry) {
    if (entry.timeoutId) clearTimeout(entry.timeoutId);
    if (entry.cleanupTimerId) clearTimeout(entry.cleanupTimerId);
    state.pendingFlashlightMap.delete(deviceId);
  }
}

function clearAllPendingFlashlights() {
  for (const deviceId of Array.from(state.pendingFlashlightMap.keys())) {
    clearPendingFlashlight(deviceId);
  }
  state.flashlightOverrideMap.clear();
}

function getEffectiveFlashlightUi(dev) {
  if (!dev) return { on: false, pending: false, pendingTarget: null, checking: false };
  const overrideEntry = state.flashlightOverrideMap.get(dev.id);
  const effectiveOn = overrideEntry && (Date.now() - overrideEntry.setAtMs < 8000)
    ? Boolean(overrideEntry.value)
    : Boolean(dev.flashlightOn);

  const pending = state.pendingFlashlightMap.get(dev.id);
  if (pending) {
    if (pending.checking) {
      return { on: effectiveOn, pending: false, pendingTarget: null, checking: true };
    }
    return { on: effectiveOn, pending: true, pendingTarget: Boolean(pending.target), checking: false };
  }

  if (state.selectedDeviceId === dev.id) {
    const queuedFlashCmd = state.recentCommands.find(
      (c) => c.type === "TOGGLE_FLASHLIGHT" && (c.status || "PENDING") === "PENDING"
    );
    if (queuedFlashCmd) {
      return {
        on: effectiveOn,
        pending: true,
        pendingTarget: Boolean(queuedFlashCmd.boolValue),
        checking: false
      };
    }
  }
  return { on: effectiveOn, pending: false, pendingTarget: null, checking: false };
}

function reconcileFlashlightConfirmation() {
  const now = Date.now();
  for (const [devId, ov] of Array.from(state.flashlightOverrideMap.entries())) {
    const dev = state.devices.find((d) => d.id === devId);
    if (!dev || Boolean(dev.flashlightOn) === Boolean(ov.value) || now - ov.setAtMs > 8000) {
      state.flashlightOverrideMap.delete(devId);
    }
  }

  for (const [devId, pending] of Array.from(state.pendingFlashlightMap.entries())) {
    const dev = state.devices.find((d) => d.id === devId);
    if (!dev) {
      clearPendingFlashlight(devId);
      continue;
    }
    if (pending.checking) continue;

    if (Boolean(dev.flashlightOn) === Boolean(pending.target)) {
      clearPendingFlashlight(devId);
      state.flashlightOverrideMap.delete(devId);
      showToast(
        state.lang === "BN"
          ? (pending.target ? "🔦 ফ্ল্যাশলাইট চালু হয়েছে (ON)" : "🔦 ফ্ল্যাশলাইট বন্ধ হয়েছে (OFF)")
          : (pending.target ? "🔦 Flashlight confirmed ON" : "🔦 Flashlight confirmed OFF")
      );
      continue;
    }

    if (pending.cmdId && state.selectedDeviceId === devId) {
      const cmdStillQueued = state.recentCommands.some(
        (c) => c.id === pending.cmdId && (c.status || "PENDING") === "PENDING"
      );
      if (cmdStillQueued) {
        pending.cmdObservedPending = true;
        if (pending.cleanupTimerId) {
          clearTimeout(pending.cleanupTimerId);
          pending.cleanupTimerId = null;
        }
      } else if (pending.cmdObservedPending && !pending.cleanupTimerId) {
        pending.cleanupTimerId = setTimeout(() => {
          const cur = state.pendingFlashlightMap.get(devId);
          if (cur && cur.cmdId === pending.cmdId) {
            clearPendingFlashlight(devId);
            renderSelectedDeviceDetails();
          }
        }, 2500);
      }
    }
  }
}

async function handleFlashlightToggleClick() {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  if (dev.commandsFrozen) {
    notifyCommandsFrozen();
    return;
  }

  const currentUi = getEffectiveFlashlightUi(dev);
  if (currentUi.checking || currentUi.pending) return;

  const prevUiOn = currentUi.on;
  const bn = state.lang === "BN";

  clearPendingFlashlight(dev.id);
  state.pendingFlashlightMap.set(dev.id, {
    checking: true,
    target: null,
    cmdId: null,
    cmdObservedPending: false,
    startedAtMs: Date.now(),
    timeoutId: null,
    cleanupTimerId: null
  });
  renderSelectedDeviceDetails();

  let serverOn = Boolean(dev.flashlightOn);
  try {
    let snap;
    try {
      snap = await getDocFromServer(doc(db, "devices", dev.id));
    } catch (_) {
      snap = await getDoc(doc(db, "devices", dev.id));
    }
    if (snap.exists()) {
      serverOn = Boolean(snap.data().flashlightOn);
    }
  } catch (err) {
    clearPendingFlashlight(dev.id);
    renderSelectedDeviceDetails();
    showToast(formatFirestoreError(err));
    return;
  }

  const curPending = state.pendingFlashlightMap.get(dev.id);
  if (!curPending || !curPending.checking) return;

  if (serverOn !== prevUiOn) {
    clearPendingFlashlight(dev.id);
    dev.flashlightOn = serverOn;
    state.flashlightOverrideMap.set(dev.id, { value: serverOn, setAtMs: Date.now() });
    renderSelectedDeviceDetails();
    showToast(
      bn
        ? `🔦 ফোনের আসল অবস্থা আপডেট করা হয়েছে: ${serverOn ? "চালু (ON)" : "বন্ধ (OFF)"}`
        : `🔦 Synced real phone flashlight state: ${serverOn ? "ON" : "OFF"}`
    );
    return;
  }

  const targetOn = !serverOn;
  const cmdId = genId("cmd");
  const timeoutId = setTimeout(() => {
    const active = state.pendingFlashlightMap.get(dev.id);
    if (active && active.cmdId === cmdId) {
      clearPendingFlashlight(dev.id);
      renderSelectedDeviceDetails();
      showToast(
        bn
          ? "⏳ ফোনের ফ্ল্যাশলাইট রেসপন্স পাওয়া যায়নি (অফলাইন হতে পারে)"
          : "⏳ No flashlight confirmation from device yet"
      );
    }
  }, 20000);

  state.pendingFlashlightMap.set(dev.id, {
    checking: false,
    target: targetOn,
    cmdId,
    cmdObservedPending: false,
    startedAtMs: Date.now(),
    timeoutId,
    cleanupTimerId: null
  });
  renderSelectedDeviceDetails();

  const ok = await sendCommand("TOGGLE_FLASHLIGHT", {
    boolValue: targetOn,
    customCmdId: cmdId,
    silentToast: true
  });
  if (!ok) {
    clearPendingFlashlight(dev.id);
    renderSelectedDeviceDetails();
  }
}

function clearPendingSiren(deviceId) {
  const entry = state.pendingSirenMap.get(deviceId);
  if (entry) {
    if (entry.timeoutId) clearTimeout(entry.timeoutId);
    if (entry.cleanupTimerId) clearTimeout(entry.cleanupTimerId);
    state.pendingSirenMap.delete(deviceId);
  }
}

function clearAllPendingSirens() {
  for (const deviceId of Array.from(state.pendingSirenMap.keys())) {
    clearPendingSiren(deviceId);
  }
  state.sirenOverrideMap.clear();
}

function getEffectiveSirenUi(dev) {
  if (!dev) return { active: false, pending: false, pendingTarget: null, checking: false, cancelling: false };
  const overrideEntry = state.sirenOverrideMap.get(dev.id);
  const effectiveActive = overrideEntry && (Date.now() - overrideEntry.setAtMs < 8000)
    ? Boolean(overrideEntry.value)
    : Boolean(dev.sirenActive);

  const pending = state.pendingSirenMap.get(dev.id);
  if (pending) {
    if (pending.cancelling) {
      return { active: effectiveActive, pending: true, pendingTarget: pending.target, checking: false, cancelling: true };
    }
    if (pending.checking) {
      return { active: effectiveActive, pending: false, pendingTarget: null, checking: true, cancelling: false };
    }
    return { active: effectiveActive, pending: true, pendingTarget: Boolean(pending.target), checking: false, cancelling: false };
  }

  if (state.selectedDeviceId === dev.id) {
    const queuedSirenCmd = state.recentCommands.find(
      (c) => (c.type === "START_SIREN" || c.type === "STOP_SIREN") && (c.status || "PENDING") === "PENDING"
    );
    if (queuedSirenCmd) {
      return {
        active: effectiveActive,
        pending: true,
        pendingTarget: queuedSirenCmd.type === "START_SIREN",
        checking: false,
        cancelling: false
      };
    }
  }
  return { active: effectiveActive, pending: false, pendingTarget: null, checking: false, cancelling: false };
}

function reconcileSirenConfirmation() {
  const now = Date.now();
  for (const [devId, ov] of Array.from(state.sirenOverrideMap.entries())) {
    const dev = state.devices.find((d) => d.id === devId);
    if (!dev || Boolean(dev.sirenActive) === Boolean(ov.value) || now - ov.setAtMs > 8000) {
      state.sirenOverrideMap.delete(devId);
    }
  }

  for (const [devId, pending] of Array.from(state.pendingSirenMap.entries())) {
    const dev = state.devices.find((d) => d.id === devId);
    if (!dev) {
      clearPendingSiren(devId);
      continue;
    }
    if (pending.checking || pending.cancelling) continue;

    if (Boolean(dev.sirenActive) === Boolean(pending.target)) {
      appendRtcDiag("SIREN_CONFIRMED", `Device sirenActive changed to ${Boolean(dev.sirenActive)} (target=${Boolean(pending.target)})`);
      clearPendingSiren(devId);
      state.sirenOverrideMap.delete(devId);
      showToast(
        state.lang === "BN"
          ? (pending.target ? "🚨 সাইলেন্ট অ্যালার্ম ফোনে বাজছে (স্টিল প্লেইং)" : "🚨 সাইলেন্ট অ্যালার্ম বন্ধ হয়েছে (OFF)")
          : (pending.target ? "🚨 Siren Alarm confirmed playing (Still Playing)" : "🚨 Siren Alarm confirmed OFF")
      );
      continue;
    }

    if (pending.cmdId && state.selectedDeviceId === devId) {
      const cmdStillQueued = state.recentCommands.some(
        (c) => c.id === pending.cmdId && (c.status || "PENDING") === "PENDING"
      );
      if (cmdStillQueued) {
        pending.cmdObservedPending = true;
        if (pending.cleanupTimerId) {
          clearTimeout(pending.cleanupTimerId);
          pending.cleanupTimerId = null;
        }
      } else if (pending.cmdObservedPending && !pending.cleanupTimerId) {
        pending.cleanupTimerId = setTimeout(async () => {
          const cur = state.pendingSirenMap.get(devId);
          if (cur && cur.cmdId === pending.cmdId && !cur.cancelling) {
            try {
              const snap = await getDocFromServer(doc(db, "devices", devId));
              if (snap.exists()) {
                dev.sirenActive = Boolean(snap.data().sirenActive);
                state.sirenOverrideMap.set(devId, { value: dev.sirenActive, setAtMs: Date.now() });
                appendRtcDiag("SIREN_SERVER_RESYNC", `Siren cmd ${pending.cmdId} cleared queue; server sirenActive=${dev.sirenActive}`);
              }
            } catch (err) {
              appendRtcDiag("SIREN_SERVER_ERR", "Siren resync failed", err);
            }
            clearPendingSiren(devId);
            renderSelectedDeviceDetails();
          }
        }, 2500);
      }
    }
  }
}

async function handleSirenToggleClick() {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  const bn = state.lang === "BN";

  const currentUi = getEffectiveSirenUi(dev);
  appendRtcDiag("SIREN_CLICK", `Toggled siren button`, {
    uiActive: currentUi.active,
    devSirenActive: Boolean(dev.sirenActive),
    pending: currentUi.pending,
    checking: currentUi.checking
  });
  if (currentUi.checking || currentUi.cancelling) return;

  const existingPending = state.pendingSirenMap.get(dev.id);
  const queuedSirenCmds = state.selectedDeviceId === dev.id
    ? state.recentCommands.filter(
        (c) => (c.type === "START_SIREN" || c.type === "STOP_SIREN") && (c.status || "PENDING") === "PENDING"
      )
    : [];

  // Tap while Pending (e.g. device is offline): withdraw/cancel queued request!
  if (currentUi.pending || (existingPending && existingPending.target != null) || queuedSirenCmds.length > 0) {
    const extraCmdId = existingPending?.cmdId || null;
    appendRtcDiag("SIREN_CANCEL", `Cancelling pending siren cmds`, { extraCmdId, queuedCount: queuedSirenCmds.length });
    clearPendingSiren(dev.id);
    state.pendingSirenMap.set(dev.id, {
      checking: false,
      cancelling: true,
      target: currentUi.pendingTarget,
      cmdId: extraCmdId,
      cmdObservedPending: false,
      startedAtMs: Date.now(),
      timeoutId: null,
      cleanupTimerId: null
    });
    renderSelectedDeviceDetails();

    try {
      const deleted = new Set();
      const colRef = collection(db, "devices", dev.id, "commands");
      if (extraCmdId) {
        try {
          await deleteDoc(doc(colRef, extraCmdId));
          deleted.add(extraCmdId);
        } catch (_) {}
      }
      for (const c of queuedSirenCmds) {
        if (!deleted.has(c.id)) {
          try {
            await deleteDoc(doc(colRef, c.id));
            deleted.add(c.id);
          } catch (_) {}
        }
      }
      const snapCmds = await getDocs(query(colRef, where("adminUid", "==", state.user.uid)));
      const remaining = snapCmds.docs.filter((d) => {
        const data = d.data();
        const st = data.status || "PENDING";
        return st === "PENDING" && (data.type === "START_SIREN" || data.type === "STOP_SIREN") && !deleted.has(d.id);
      });
      if (remaining.length > 0) {
        const batch = writeBatch(db);
        remaining.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      let realActive = Boolean(dev.sirenActive);
      try {
        const devSnap = await getDocFromServer(doc(db, "devices", dev.id));
        if (devSnap.exists()) {
          realActive = Boolean(devSnap.data().sirenActive);
          dev.sirenActive = realActive;
        }
      } catch (_) {}
      appendRtcDiag("SIREN_CANCEL_OK", `Withdrew pending siren cmds; realActive=${realActive}`);
      clearPendingSiren(dev.id);
      state.sirenOverrideMap.set(dev.id, { value: realActive, setAtMs: Date.now() });
      renderSelectedDeviceDetails();
      showToast(
        bn
          ? "🚨 পেন্ডিং সাইলেন্ট অ্যালার্ম রিকোয়েস্ট বাতিল করা হয়েছে — ফোন অনলাইনে এলেও আর বাজবে না।"
          : "🚨 Pending siren request withdrawn — device will not ring when it comes online."
      );
    } catch (err) {
      appendRtcDiag("SIREN_CANCEL_ERR", "Cancel siren failed", err);
      clearPendingSiren(dev.id);
      renderSelectedDeviceDetails();
      showToast(formatFirestoreError(err));
    }
    return;
  }

  if (dev.commandsFrozen) {
    appendRtcDiag("SIREN_BLOCKED", "Commands frozen on device");
    notifyCommandsFrozen();
    return;
  }

  const prevUiActive = currentUi.active;
  clearPendingSiren(dev.id);
  state.pendingSirenMap.set(dev.id, {
    checking: true,
    cancelling: false,
    target: null,
    cmdId: null,
    cmdObservedPending: false,
    startedAtMs: Date.now(),
    timeoutId: null,
    cleanupTimerId: null
  });
  renderSelectedDeviceDetails();

  let serverActive = Boolean(dev.sirenActive);
  try {
    let snap;
    try {
      snap = await getDocFromServer(doc(db, "devices", dev.id));
    } catch (_) {
      snap = await getDoc(doc(db, "devices", dev.id));
    }
    if (snap.exists()) {
      serverActive = Boolean(snap.data().sirenActive);
    }
    appendRtcDiag("SIREN_CHECK", `Server sirenActive=${serverActive} (prevUi=${prevUiActive})`);
  } catch (err) {
    appendRtcDiag("SIREN_CHECK_ERR", "Server siren state read failed", err);
    clearPendingSiren(dev.id);
    renderSelectedDeviceDetails();
    showToast(formatFirestoreError(err));
    return;
  }

  const curPending = state.pendingSirenMap.get(dev.id);
  if (!curPending || !curPending.checking) return;

  if (serverActive !== prevUiActive) {
    clearPendingSiren(dev.id);
    dev.sirenActive = serverActive;
    state.sirenOverrideMap.set(dev.id, { value: serverActive, setAtMs: Date.now() });
    renderSelectedDeviceDetails();
    showToast(
      bn
        ? `🚨 অ্যালার্মের আসল অবস্থা আপডেট করা হয়েছে: ${serverActive ? "স্টিল প্লেইং (বাজছে)" : "বন্ধ (OFF)"}`
        : `🚨 Synced real phone siren state: ${serverActive ? "Still Playing" : "OFF"}`
    );
    return;
  }

  const targetActive = !serverActive;
  const cmdId = genId("cmd");
  const timeoutId = setTimeout(() => {
    const active = state.pendingSirenMap.get(dev.id);
    if (active && active.cmdId === cmdId && !active.cancelling) {
      appendRtcDiag("SIREN_TIMEOUT", `No siren confirmation after 20s for ${cmdId} (target=${targetActive})`);
      // Keep Pending visible so user can click again to cancel while device is offline!
      renderSelectedDeviceDetails();
      showToast(
        bn
          ? "⏳ ফোন অফলাইন হতে পারে — রিকোয়েস্ট পেন্ডিং আছে। বাতিল করতে আবার ক্লিক করুন।"
          : "⏳ Device may be offline — request is pending. Click again to cancel."
      );
    }
  }, 20000);

  state.pendingSirenMap.set(dev.id, {
    checking: false,
    cancelling: false,
    target: targetActive,
    cmdId,
    cmdObservedPending: false,
    startedAtMs: Date.now(),
    timeoutId,
    cleanupTimerId: null
  });
  renderSelectedDeviceDetails();

  const ok = await sendCommand(targetActive ? "START_SIREN" : "STOP_SIREN", {
    boolValue: targetActive,
    customCmdId: cmdId,
    silentToast: true
  });
  if (!ok) {
    clearPendingSiren(dev.id);
    renderSelectedDeviceDetails();
  }
}

async function sendCommand(
  type,
  { stream = "", intValue = 0, boolValue = false, textValue = "", xPct = 0.0, yPct = 0.0, customCmdId = null, silentToast = false } = {}
) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return false;
  if (dev.commandsFrozen) {
    appendRtcDiag("CMD_BLOCKED", `sendCommand(${type}) blocked: commandsFrozen=true`);
    notifyCommandsFrozen();
    return false;
  }
  const cmdId = customCmdId || genId("cmd");
  appendRtcDiag("CMD_SEND", `Writing ${type} (${cmdId})`, {
    stream: String(stream).slice(0, 40),
    boolValue: Boolean(boolValue),
    intValue: Math.round(Number(intValue) || 0),
    textValue: String(textValue).slice(0, 80)
  });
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
    appendRtcDiag("CMD_WRITTEN", `${type} (${cmdId}) saved to Firestore`);
    triggerFcmWakePush(dev, cmdId, type);
    if (!silentToast) {
      showToast(state.lang === "BN" ? `কমান্ড পাঠানো হয়েছে: ${type}` : `Sent: ${type}`);
    }
    return true;
  } catch (err) {
    appendRtcDiag("CMD_WRITE_ERR", `${type} (${cmdId}) write failed`, err);
    showToast(formatFirestoreError(err));
    return false;
  }
}

async function applyStreamConfig(profile, qualityPct, fps, bitrateKbps) {
  const dev = getSelectedDevice();
  if (!dev) return;
  if (dev.commandsFrozen) {
    notifyCommandsFrozen();
    return;
  }
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      streamProfile: profile,
      streamQualityPct: Math.round(Number(qualityPct)),
      streamFps: Number(fps),
      streamBitrateKbps: Math.round(Number(bitrateKbps)),
      updatedAt: serverTimestamp()
    });
    await sendCommand("SET_STREAM_CONFIG", {
      stream: profile,
      intValue: Math.round(Number(qualityPct)),
      xPct: Number(fps),
      yPct: Number(bitrateKbps)
    });
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
}

async function toggleLostMode() {
  const dev = getSelectedDevice();
  if (!dev) return;
  if (dev.commandsFrozen) {
    notifyCommandsFrozen();
    return;
  }
  const enable = !dev.lostModeActive;
  const msg = ($("input-lost-msg").value || "").trim() || "Device Lost! Please contact owner.";
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      lostModeActive: enable,
      lostModeMessage: msg.slice(0, 400),
      sirenActive: enable,
      updatedAt: serverTimestamp()
    });
    await sendCommand("SET_LOST_MODE", { boolValue: enable, intValue: enable ? 1 : 0, textValue: msg });
  } catch (err) {
    showToast(formatFirestoreError(err));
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
    showToast(formatFirestoreError(err));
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
    showToast(formatFirestoreError(err));
  }
}

// ---------------- WEBRTC P2P, ONLINE CHECK, AUTO-SYNC & BACKUP MODAL ----------------
function showBackupFallbackModal(title, message, onConfirm) {
  state.fallbackModalConfirmFn = onConfirm;
  const modal = $("backup-fallback-modal");
  if (!modal) return;
  $("modal-fallback-title").textContent = title;
  $("modal-fallback-msg").textContent = message;
  modal.classList.remove("hidden");
}

function hideBackupFallbackModal() {
  state.fallbackModalConfirmFn = null;
  const modal = $("backup-fallback-modal");
  if (modal) modal.classList.add("hidden");
}

function updateRtcStatusPill() {
  const pill = $("rtc-status-pill");
  if (!pill) return;
  if (state.rtcConnState === "IDLE" || state.rtcMode === "IDLE") {
    pill.classList.add("hidden");
    return;
  }
  pill.classList.remove("hidden");
  if (state.rtcConnState === "CONNECTED") {
    pill.className = "pill-badge badge-emerald mono";
    pill.textContent = "WebRTC P2P ✓";
  } else if (state.rtcConnState === "CONNECTING") {
    pill.className = "pill-badge badge-amber mono";
    pill.textContent = "WebRTC ⏳";
  } else {
    pill.className = "pill-badge badge-coral mono";
    pill.textContent = "WebRTC Offline";
  }
}

function stopWebRtcSession(clearRemoteViews = false) {
  if (state.rtcSessionId) {
    appendRtcDiag("RTC_STOP", `Stopping session ${state.rtcSessionId} (mode=${state.rtcMode}, state=${state.rtcConnState}, clear=${clearRemoteViews})`);
  }
  if (state.rtcTimeoutId) {
    clearTimeout(state.rtcTimeoutId);
    state.rtcTimeoutId = null;
  }
  if (state.rtcDataTimeoutId) {
    clearTimeout(state.rtcDataTimeoutId);
    state.rtcDataTimeoutId = null;
  }
  state.rtcDataFallbackFn = null;
  setCaptureButtonsBusy(false);
  if (state.rtcUnsubSession) {
    try { state.rtcUnsubSession(); } catch (_) {}
    state.rtcUnsubSession = null;
  }
  const prevDevId = state.rtcDeviceId;
  const prevSesId = state.rtcSessionId;
  state.rtcDeviceId = "";
  state.rtcSessionId = "";
  state.rtcMode = "IDLE";
  state.rtcConnState = "IDLE";
  state.rtcConnectedOnce = false;
  state.rtcSsFrameCount = 0;
  state.rtcAppliedCandidates.clear();
  state.rtcSentCandCount = 0;
  state.rtcPendingTransfers.clear();

  if (state.rtcDc) {
    try { state.rtcDc.close(); } catch (_) {}
    state.rtcDc = null;
  }
  if (state.rtcPc) {
    try { state.rtcPc.close(); } catch (_) {}
    state.rtcPc = null;
  }
  const vid = $("live-webrtc-video");
  if (vid) {
    vid.srcObject = null;
    vid.classList.add("hidden");
  }
  const aud = $("live-webrtc-audio");
  if (aud) {
    aud.srcObject = null;
  }
  if (clearRemoteViews) {
    const img = $("live-frame-img");
    if (img) {
      img.classList.add("hidden");
      img.removeAttribute("src");
    }
    const idle = $("live-idle-text");
    if (idle) {
      idle.classList.remove("hidden");
      idle.textContent = "Stream Idle";
    }
  }
  if (prevDevId && prevSesId && !isInQuotaCooldown()) {
    deleteDoc(doc(db, "devices", prevDevId, "rtc_sessions", prevSesId)).catch(() => {});
  }
  updateRtcStatusPill();
}

function handleWebRtcDataMessage(text) {
  try {
    const json = JSON.parse(text);
    const dev = getSelectedDevice();
    switch (json.kind) {
      case "SCREENSHOT_FRAME": {
        if (json.b64) {
          state.rtcSsFrameCount = (state.rtcSsFrameCount || 0) + 1;
          if (state.rtcSsFrameCount === 1 || state.rtcSsFrameCount % 15 === 0) {
            appendRtcDiag("DC_MSG", `SCREENSHOT_FRAME #${state.rtcSsFrameCount} b64Len=${json.b64.length}`);
          }
          if (state.rtcTimeoutId) {
            clearTimeout(state.rtcTimeoutId);
            state.rtcTimeoutId = null;
          }
          state.rtcConnectedOnce = true;
          state.rtcConnState = "CONNECTED";
          const img = $("live-frame-img");
          const vid = $("live-webrtc-video");
          const idle = $("live-idle-text");
          if (vid) vid.classList.add("hidden");
          if (img) {
            img.src = `data:image/jpeg;base64,${json.b64}`;
            img.classList.remove("hidden");
          }
          if (idle) idle.classList.add("hidden");
          $("live-source-badge").textContent = "SCREENSHOT_VIEW (P2P)";
          updateRtcStatusPill();
        }
        break;
      }
      case "HIGHLIGHT_FRAME": {
        if (json.b64) {
          appendRtcDiag("DC_MSG", `HIGHLIGHT_FRAME received b64Len=${json.b64.length}`);
          if (state.rtcDataTimeoutId) {
            clearTimeout(state.rtcDataTimeoutId);
            state.rtcDataTimeoutId = null;
          }
          state.rtcConnectedOnce = true;
          setCaptureButtonsBusy(false);
          const bgImg = $("highlight-bg-img");
          if (bgImg) {
            bgImg.src = `data:image/jpeg;base64,${json.b64}`;
            bgImg.classList.remove("hidden");
          }
          showToast(state.lang === "BN" ? "✓ WebRTC দিয়ে স্ক্রিনশট পাওয়া গেছে" : "✓ Highlight screenshot received via WebRTC P2P");
        }
        break;
      }
      case "PRE_REC_START": {
        const total = Math.max(1, Math.min(1000, Number(json.totalChunks || 1)));
        appendRtcDiag("DC_MSG", `PRE_REC_START id=${json.id} type=${json.mediaType} chunks=${total} bytes=${json.sizeBytes}`);
        if (state.rtcDataTimeoutId && state.rtcDataFallbackFn) {
          clearTimeout(state.rtcDataTimeoutId);
          const fn = state.rtcDataFallbackFn;
          state.rtcDataTimeoutId = setTimeout(() => {
            appendRtcDiag("CAP_DATA_TIMEOUT", `Transfer stalled after PRE_REC_START (${json.id})`);
            if (state.rtcMode === "DATA_ONLY") stopWebRtcSession(false);
            fn();
          }, 25000);
        }
        state.rtcPendingTransfers.set(json.id, {
          id: json.id,
          mediaType: json.mediaType || "SCREENSHOT",
          mimeType: json.mimeType || "image/jpeg",
          totalChunks: total,
          sizeBytes: Number(json.sizeBytes || 0),
          durationMs: Number(json.durationMs || 0),
          chunks: new Array(total).fill(null),
          receivedCount: 0
        });
        break;
      }
      case "PRE_REC_CHUNK": {
        const tr = state.rtcPendingTransfers.get(json.id);
        if (!tr) {
          appendRtcDiag("DC_WARN", `PRE_REC_CHUNK for unknown id=${json.id} idx=${json.idx}`);
          break;
        }
        const idx = Number(json.idx);
        if (idx >= 0 && idx < tr.totalChunks) {
          if (tr.chunks[idx] === null) tr.receivedCount = (tr.receivedCount || 0) + 1;
          tr.chunks[idx] = String(json.data || "");
          if (idx === 0 || tr.receivedCount === Math.ceil(tr.totalChunks / 2)) {
            appendRtcDiag("DC_MSG", `PRE_REC_CHUNK id=${json.id} rx=${tr.receivedCount}/${tr.totalChunks}`);
          }
        }
        if (tr.chunks.every((c) => c !== null)) {
          appendRtcDiag("DC_DONE", `PRE_REC complete id=${tr.id} type=${tr.mediaType} chunks=${tr.totalChunks}`);
          state.rtcPendingTransfers.delete(tr.id);
          if (state.rtcDataTimeoutId) {
            clearTimeout(state.rtcDataTimeoutId);
            state.rtcDataTimeoutId = null;
          }
          state.rtcDataFallbackFn = null;
          state.rtcConnectedOnce = true;
          setCaptureButtonsBusy(false);
          const b64 = tr.chunks.join("");
          const newItem = {
            id: `rtc_${tr.id}`,
            ownerUid: dev?.ownerUid || "",
            adminUid: state.user?.uid || "",
            mediaType: tr.mediaType,
            mimeType: tr.mimeType,
            dataBase64: b64,
            sizeBytes: tr.sizeBytes,
            durationMs: tr.durationMs,
            expiresAtMs: Date.now() + 10 * 60 * 1000,
            createdLocalMs: Date.now()
          };
          state.preRecordedItems = [newItem, ...state.preRecordedItems.filter((it) => it.id !== newItem.id)];
          renderPreRecordedList();
          showToast(state.lang === "BN" ? `✓ WebRTC P2P দিয়ে ${tr.mediaType} পাওয়া গেছে (০ কোটা)` : `✓ Received ${tr.mediaType} via WebRTC P2P`);
        }
        break;
      }
      default:
        appendRtcDiag("DC_MSG", `Unknown DC kind=${json.kind}`);
    }
  } catch (err) {
    appendRtcDiag("DC_PARSE_ERR", "Failed parsing DataChannel message", err);
  }
}

function attachWebRtcDataChannel(dc, sessionId) {
  state.rtcDc = dc;
  dc.onopen = () => {
    if (state.rtcSessionId !== sessionId) return;
    appendRtcDiag("DC_OPEN", `DataChannel '${dc.label}' OPEN for ${sessionId}`);
    if (state.rtcTimeoutId) {
      clearTimeout(state.rtcTimeoutId);
      state.rtcTimeoutId = null;
    }
    if (state.rtcDataTimeoutId && state.rtcDataFallbackFn) {
      clearTimeout(state.rtcDataTimeoutId);
      const fn = state.rtcDataFallbackFn;
      state.rtcDataTimeoutId = setTimeout(() => {
        appendRtcDiag("CAP_DATA_TIMEOUT", `Open DataChannel received no media within 22s (${sessionId})`);
        if (state.rtcMode === "DATA_ONLY") stopWebRtcSession(false);
        fn();
      }, 22000);
    }
    state.rtcConnectedOnce = true;
    state.rtcConnState = "CONNECTED";
    updateRtcStatusPill();
    if (state.activeTab === "LIVE_VIEW") renderLiveStream(null);
  };
  dc.onclose = () => {
    appendRtcDiag("DC_CLOSE", `DataChannel '${dc.label}' closed (${sessionId})`);
  };
  dc.onerror = (ev) => {
    appendRtcDiag("DC_ERR", `DataChannel '${dc.label}' error (${sessionId})`, ev?.error || ev?.message || "dc error");
  };
  dc.onmessage = (ev) => {
    if (typeof ev.data === "string") {
      handleWebRtcDataMessage(ev.data);
    }
  };
}

async function startWebRtcSession({
  device,
  mode,
  fps = Number(device?.streamFps || 10),
  qualityPct = Number(device?.streamQualityPct || 55),
  bitrateKbps = Number(device?.streamBitrateKbps || 500),
  useFront = false,
  onTimeoutOrFail,
  onDataTimeoutFallback = null
}) {
  stopWebRtcSession(false);
  state.rtcDataFallbackFn = onDataTimeoutFallback || null;
  state.rtcDiagStartMs = Date.now();
  const sessionId = genId("rtc");
  state.rtcDeviceId = device.id;
  state.rtcSessionId = sessionId;
  state.rtcMode = mode;
  state.rtcConnState = "CONNECTING";
  state.rtcConnectedOnce = false;
  state.rtcSsFrameCount = 0;
  state.rtcAppliedCandidates.clear();
  state.rtcSentCandCount = 0;
  updateRtcStatusPill();

  appendRtcDiag("RTC_START", `Session ${sessionId} mode=${mode} dev=${device.id} (v${device.appVersionName || "?"}/${device.appVersionCode || 0})`, {
    fps,
    qualityPct,
    bitrateKbps,
    useFront,
    online: device.online,
    effectiveOnline: isDeviceOnline(device),
    frozen: !!device.commandsFrozen
  });

  if (typeof RTCPeerConnection === "undefined") {
    appendRtcDiag("RTC_ERR", "RTCPeerConnection is NOT supported in this browser!");
    state.rtcConnState = "FAILED";
    updateRtcStatusPill();
    if (onTimeoutOrFail) onTimeoutOrFail();
    return sessionId;
  }

  const iceServers = buildIceServers();
  const hasTurn = Boolean(state.turnUsername && state.turnCredential);
  const useTcpRelayOnly = hasTurn && Boolean(state.turnForceTcp);
  const icePolicy = useTcpRelayOnly ? "relay" : "all";
  appendRtcDiag("ICE_CFG", `hasTurn=${hasTurn} policy=${icePolicy} tcpOnly=${useTcpRelayOnly} entries=${iceServers.length}`);

  const pc = new RTCPeerConnection({
    iceServers,
    iceTransportPolicy: icePolicy,
    iceCandidatePoolSize: hasTurn ? 2 : 0
  });
  state.rtcPc = pc;

  const dc = pc.createDataChannel("atr_data", { ordered: true });
  attachWebRtcDataChannel(dc, sessionId);
  pc.ondatachannel = (ev) => {
    appendRtcDiag("RTC_DC_REMOTE", `Remote DataChannel '${ev.channel?.label}' received`);
    if (ev.channel) attachWebRtcDataChannel(ev.channel, sessionId);
  };

  const needVideo = ["CAMERA_BACK", "CAMERA_FRONT", "SCREEN"].includes(mode);
  const needAudio = ["CAMERA_BACK", "CAMERA_FRONT", "SCREEN", "AUDIO_ONLY", "SCREENSHOT_VIEW"].includes(mode);
  if (needVideo) pc.addTransceiver("video", { direction: "recvonly" });
  if (needAudio) pc.addTransceiver("audio", { direction: "recvonly" });
  appendRtcDiag("RTC_TRANSCEIVER", `needVideo=${needVideo} needAudio=${needAudio}`);

  let resolveSessionDoc = null;
  const sessionDocReady = new Promise((r) => { resolveSessionDoc = r; });
  const pendingIceRemote = [];
  let remoteDescSet = false;
  let failFired = false;
  let lastSessionStatus = "";
  const fireFailOnce = (reason = "FAIL") => {
    if (!failFired) {
      failFired = true;
      appendRtcDiag("RTC_FAIL", `Triggering failure callback (${reason}) sig=${pc.signalingState} iceGather=${pc.iceGatheringState} iceConn=${pc.iceConnectionState} conn=${pc.connectionState} remoteAnswer=${remoteDescSet} sentCands=${state.rtcSentCandCount} remoteCands=${state.rtcAppliedCandidates.size}`);
      collectRtcStatsSummary(pc, sessionId, reason);
      if (onTimeoutOrFail) onTimeoutOrFail();
    }
  };

  pc.onsignalingstatechange = () => {
    if (state.rtcSessionId !== sessionId) return;
    appendRtcDiag("RTC_SIG_STATE", pc.signalingState);
  };

  pc.onicegatheringstatechange = () => {
    if (state.rtcSessionId !== sessionId) return;
    appendRtcDiag("RTC_ICE_GATHER", pc.iceGatheringState);
  };

  pc.onconnectionstatechange = () => {
    if (state.rtcSessionId !== sessionId) return;
    appendRtcDiag("RTC_CONN_STATE", pc.connectionState);
    if (pc.connectionState === "failed" && !state.rtcConnectedOnce) {
      if (state.rtcTimeoutId) {
        clearTimeout(state.rtcTimeoutId);
        state.rtcTimeoutId = null;
      }
      state.rtcConnState = "FAILED";
      updateRtcStatusPill();
      fireFailOnce("CONN_FAILED");
    }
  };

  pc.onicecandidateerror = (ev) => {
    if (state.rtcSessionId !== sessionId) return;
    appendRtcDiag("ICE_ERR", `STUN/ICE error code=${ev.errorCode} ${ev.errorText || ""}`, ev.url || "");
  };

  pc.onicecandidate = async (ev) => {
    if (state.rtcSessionId !== sessionId) return;
    if (!ev.candidate) {
      appendRtcDiag("ICE_LOCAL_END", `Local ICE gathering finished (sent=${state.rtcSentCandCount})`);
      return;
    }
    if (!ev.candidate.candidate || state.rtcSentCandCount >= 40) return;
    state.rtcSentCandCount++;
    const idx = state.rtcSentCandCount;
    appendRtcDiag("ICE_LOCAL", `#${idx} ${summarizeIceCandidate(ev.candidate.candidate)}`);
    const candJson = JSON.stringify({
      sdpMid: ev.candidate.sdpMid ?? "0",
      sdpMLineIndex: ev.candidate.sdpMLineIndex ?? 0,
      candidate: ev.candidate.candidate
    });
    await sessionDocReady;
    if (state.rtcSessionId !== sessionId || state.rtcConnState === "FAILED") return;
    updateDoc(doc(db, "devices", device.id, "rtc_sessions", sessionId), {
      adminCandidates: arrayUnion(candJson),
      updatedAt: serverTimestamp()
    }).catch((err) => {
      appendRtcDiag("ICE_LOCAL_DB_ERR", `Failed uploading local candidate #${idx}`, err);
    });
  };

  pc.ontrack = (ev) => {
    if (state.rtcSessionId !== sessionId) return;
    const track = ev.track;
    const iceConnected = pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed";
    appendRtcDiag("RTC_TRACK", `ontrack kind=${track.kind} ready=${track.readyState} muted=${track.muted} ice=${pc.iceConnectionState}`);
    track.onunmute = () => appendRtcDiag("RTC_TRACK_UNMUTE", `${track.kind} unmuted!`);
    if (track.kind === "video") {
      const vid = $("live-webrtc-video");
      const img = $("live-frame-img");
      const idle = $("live-idle-text");
      if (img) img.classList.add("hidden");
      if (idle) idle.classList.add("hidden");
      if (vid) {
        vid.srcObject = new MediaStream([track]);
        vid.classList.remove("hidden");
        vid.onloadedmetadata = () => appendRtcDiag("RTC_VIDEO_META", `Video decoded ${vid.videoWidth}x${vid.videoHeight}`);
        vid.onplaying = () => appendRtcDiag("RTC_VIDEO_PLAY", `Video playing!`);
        vid.play().catch((e) => appendRtcDiag("RTC_VIDEO_PLAY_ERR", "vid.play() rejected", e));
      }
      if (iceConnected) {
        state.rtcConnectedOnce = true;
        state.rtcConnState = "CONNECTED";
        if (state.rtcTimeoutId) {
          clearTimeout(state.rtcTimeoutId);
          state.rtcTimeoutId = null;
        }
      }
      renderLiveStream(null);
    } else if (track.kind === "audio") {
      const aud = $("live-webrtc-audio");
      if (aud) {
        aud.srcObject = new MediaStream([track]);
        aud.muted = !state.listenLiveAudio;
        if (state.listenLiveAudio) aud.play().catch((e) => appendRtcDiag("RTC_AUDIO_PLAY_ERR", "aud.play() rejected", e));
      }
      if (mode === "AUDIO_ONLY" && iceConnected) {
        state.rtcConnectedOnce = true;
        state.rtcConnState = "CONNECTED";
        if (state.rtcTimeoutId) {
          clearTimeout(state.rtcTimeoutId);
          state.rtcTimeoutId = null;
        }
        renderLiveStream(null);
      }
    }
  };

  pc.oniceconnectionstatechange = () => {
    if (state.rtcSessionId !== sessionId) return;
    const st = pc.iceConnectionState;
    appendRtcDiag("RTC_ICE_CONN", `iceConnectionState -> ${st}`);
    if (st === "connected" || st === "completed") {
      if (state.rtcTimeoutId) {
        clearTimeout(state.rtcTimeoutId);
        state.rtcTimeoutId = null;
      }
      state.rtcConnectedOnce = true;
      state.rtcConnState = "CONNECTED";
      updateRtcStatusPill();
      collectRtcStatsSummary(pc, sessionId, `ICE_${st.toUpperCase()}`);
      if (state.activeTab === "LIVE_VIEW") renderLiveStream(null);
    } else if (st === "failed") {
      if (!state.rtcConnectedOnce) {
        if (state.rtcTimeoutId) {
          clearTimeout(state.rtcTimeoutId);
          state.rtcTimeoutId = null;
        }
        state.rtcConnState = "FAILED";
        updateRtcStatusPill();
        fireFailOnce("ICE_FAILED");
      } else {
        collectRtcStatsSummary(pc, sessionId, "ICE_FAILED_AFTER_CONNECT");
      }
    } else if (st === "disconnected") {
      collectRtcStatsSummary(pc, sessionId, "ICE_DISCONNECTED");
    }
  };

  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    const offerStr = String(offer.sdp || "");
    appendRtcDiag("RTC_OFFER", `Created offer len=${offerStr.length} hasV=${offerStr.includes("m=video")} hasA=${offerStr.includes("m=audio")} hasDC=${offerStr.includes("m=application")}`);
    await setDoc(doc(db, "devices", device.id, "rtc_sessions", sessionId), {
      ownerUid: device.ownerUid,
      adminUid: state.user.uid,
      mode,
      status: "OFFERING",
      offerSdp: offerStr.slice(0, 32000),
      answerSdp: "",
      adminCandidates: [],
      receiverCandidates: [],
      fps: Number(fps) || 1.0,
      qualityPct: Math.max(10, Math.min(95, Math.round(Number(qualityPct) || 55))),
      bitrateKbps: Math.max(30, Math.min(5000, Math.round(Number(bitrateKbps) || 500))),
      useFront: Boolean(useFront),
      expiresAtMs: Date.now() + 10 * 60 * 1000,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    appendRtcDiag("RTC_DB_OFFER", `Published rtc_sessions/${sessionId} (status=OFFERING)`);
    resolveSessionDoc();

    state.rtcUnsubSession = onSnapshot(
      doc(db, "devices", device.id, "rtc_sessions", sessionId),
      async (snap) => {
        if (state.rtcSessionId !== sessionId) return;
        if (!snap.exists()) {
          appendRtcDiag("RTC_DB_SNAP", `Session doc ${sessionId} does NOT exist / deleted`);
          return;
        }
        const data = snap.data();
        if (data.status && data.status !== lastSessionStatus) {
          lastSessionStatus = data.status;
          appendRtcDiag("RTC_DB_STATUS", `status -> ${data.status}`, {
            hasAnswer: Boolean(data.answerSdp),
            recCands: Array.isArray(data.receiverCandidates) ? data.receiverCandidates.length : 0,
            adminCands: Array.isArray(data.adminCandidates) ? data.adminCandidates.length : 0
          });
          if (data.status === "ENDED" && remoteDescSet && !state.rtcConnectedOnce) {
            if (state.rtcTimeoutId) {
              clearTimeout(state.rtcTimeoutId);
              state.rtcTimeoutId = null;
            }
            state.rtcConnState = "FAILED";
            updateRtcStatusPill();
            fireFailOnce("RECEIVER_ENDED");
          }
        }
        if (!remoteDescSet && data.answerSdp) {
          remoteDescSet = true;
          const ansLen = String(data.answerSdp).length;
          appendRtcDiag("RTC_ANSWER_RX", `Received answerSdp len=${ansLen}`);
          try {
            await pc.setRemoteDescription({ type: "answer", sdp: data.answerSdp });
            appendRtcDiag("RTC_ANSWER_OK", `setRemoteDescription(answer) succeeded; flushing ${pendingIceRemote.length} queued ICE`);
            while (pendingIceRemote.length > 0) {
              const c = pendingIceRemote.shift();
              pc.addIceCandidate(c).catch((err) => appendRtcDiag("ICE_REM_ADD_ERR", "Queued addIceCandidate failed", err));
            }
          } catch (err) {
            appendRtcDiag("RTC_ANSWER_ERR", "setRemoteDescription(answer) failed", err);
          }
        }
        const recCands = Array.isArray(data.receiverCandidates) ? data.receiverCandidates : [];
        for (const cStr of recCands) {
          if (state.rtcAppliedCandidates.has(cStr)) continue;
          state.rtcAppliedCandidates.add(cStr);
          try {
            const parsed = JSON.parse(cStr);
            if (!parsed.candidate) continue;
            const cIdx = state.rtcAppliedCandidates.size;
            appendRtcDiag("ICE_REMOTE", `#${cIdx} ${summarizeIceCandidate(parsed.candidate)}`);
            const iceCand = new RTCIceCandidate({
              sdpMid: parsed.sdpMid,
              sdpMLineIndex: Number(parsed.sdpMLineIndex ?? 0),
              candidate: parsed.candidate
            });
            if (remoteDescSet) {
              pc.addIceCandidate(iceCand).catch((err) => appendRtcDiag("ICE_REM_ADD_ERR", `addIceCandidate #${cIdx} failed`, err));
            } else {
              pendingIceRemote.push(iceCand);
            }
          } catch (err) {
            appendRtcDiag("ICE_REM_PARSE_ERR", "Failed parsing receiverCandidate", err);
          }
        }
      },
      (err) => {
        appendRtcDiag("RTC_DB_ERR", `rtc_sessions/${sessionId} listener error`, err);
      }
    );
  } catch (err) {
    appendRtcDiag("RTC_INIT_ERR", `Offer/publish failed for ${sessionId}`, err);
    resolveSessionDoc();
    state.rtcConnState = "FAILED";
    updateRtcStatusPill();
    fireFailOnce("INIT_EXCEPTION");
    return sessionId;
  }

  const connectTimeoutMs = mode === "SCREEN" ? 30000 : 22000;
  state.rtcTimeoutId = setTimeout(() => {
    if (state.rtcSessionId === sessionId && !state.rtcConnectedOnce) {
      state.rtcConnState = "TIMEOUT";
      updateRtcStatusPill();
      fireFailOnce(`TIMEOUT_${connectTimeoutMs}ms`);
    }
  }, connectTimeoutMs);

  return sessionId;
}

function startWebRtcLiveFlow(mode, { useFront = false, fps = null, qualityPct = null, bitrateKbps = null } = {}) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  if (dev.commandsFrozen) {
    appendRtcDiag("LIVE_BLOCKED", `startWebRtcLiveFlow(${mode}) blocked: commandsFrozen=true`);
    notifyCommandsFrozen();
    return;
  }
  state.useBackupLiveDeviceId = null;
  clearTabStreamListeners();

  const finalFps = Number(fps ?? dev.streamFps ?? 1.0);
  const finalQual = Math.round(Number(qualityPct ?? dev.streamQualityPct ?? 35));
  const finalKbps = Math.round(Number(bitrateKbps ?? dev.streamBitrateKbps ?? 250));

  let cmdType = "REQUEST_SCREEN_SHARE";
  let cmdStream = "SCREEN";
  if (mode === "SCREENSHOT_VIEW") {
    cmdType = "REQUEST_SCREEN_SHARE";
    cmdStream = "SCREENSHOT_VIEW";
  } else if (mode === "CAMERA_FRONT") {
    cmdType = "REQUEST_CAMERA_PREVIEW";
    cmdStream = "FRONT";
  } else if (mode === "CAMERA_BACK") {
    cmdType = "REQUEST_CAMERA_PREVIEW";
    cmdStream = "BACK";
  } else if (mode === "AUDIO_ONLY") {
    cmdType = "START_AUDIO_LIVE";
    cmdStream = "AUDIO_ONLY";
  }

  appendRtcDiag("LIVE_FLOW", `Requested live mode=${mode} cmd=${cmdType}(${cmdStream})`, {
    fps: finalFps,
    qual: finalQual,
    kbps: finalKbps
  });

  const triggerBackupLive = async () => {
    appendRtcDiag("BACKUP_LIVE_GO", `User accepted Backup #2 fallback for ${mode}`);
    const okAuth = await ensureBackupSignedInInteractive();
    appendRtcDiag("BACKUP_AUTH", `ensureBackupSignedInInteractive -> ${okAuth} user=${backupAuth.currentUser?.email || "none"}`);
    if (!okAuth) return;
    stopWebRtcSession(false);
    state.useBackupLiveDeviceId = dev.id;
    syncActiveTabResources(dev.id);
    renderLiveStream(null);
    await sendCommand(cmdType, {
      stream: cmdStream,
      intValue: finalQual,
      boolValue: true,
      textValue: "BACKUP_FB",
      xPct: finalFps,
      yPct: finalKbps
    });
  };

  startWebRtcSession({
    device: dev,
    mode,
    fps: finalFps,
    qualityPct: finalQual,
    bitrateKbps: finalKbps,
    useFront,
    onTimeoutOrFail: () => {
      const bn = state.lang === "BN";
      showBackupFallbackModal(
        bn ? "WebRTC কানেক্ট করা যায়নি" : "WebRTC Connection Failed",
        bn
          ? "WebRTC P2P দিয়ে কানেক্ট করা যায়নি। ব্যাকআপ Firebase (#2) ব্যবহার করবেন?"
          : "Could not connect via WebRTC P2P. Use Backup Firebase (#2) instead?",
        triggerBackupLive
      );
    }
  }).then((sessionId) => {
    if (state.rtcSessionId !== sessionId || state.rtcConnState === "FAILED") {
      appendRtcDiag("LIVE_CMD_SKIP", `Skipped sending ${cmdType} because session ${sessionId} already aborted (${state.rtcConnState})`);
      return;
    }
    renderLiveStream(null);
    sendCommand(cmdType, {
      stream: cmdStream,
      intValue: finalQual,
      boolValue: true,
      textValue: `RTC:${sessionId}`,
      xPct: finalFps,
      yPct: finalKbps
    });
  });
}

function setCaptureButtonsBusy(busy) {
  state.captureInFlightUntilMs = busy ? Date.now() + 26000 : 0;
  ["btn-prerec-screenshot", "btn-prerec-cam-back", "btn-prerec-cam-front", "btn-highlight-shot-sync"].forEach((id) => {
    const el = $(id);
    if (el) el.disabled = Boolean(busy);
  });
}

async function fetchLatestFailureReasonForCommand(deviceId, cmdType) {
  if (!state.user || !deviceId) return "";
  try {
    const snap = await getDocs(
      query(collection(db, "devices", deviceId, "audit_logs"), where("adminUid", "==", state.user.uid))
    );
    const logs = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
    state.auditLogs = logs.slice(0, 10);
    renderAuditLogs(state.auditLogs);
    const nowSec = Math.floor(Date.now() / 1000);
    const recent = logs.find((l) => l.action === cmdType && (!l.createdAt?.seconds || nowSec - l.createdAt.seconds <= 120));
    if (recent && recent.status !== "EXECUTED" && recent.detail) {
      return String(recent.detail);
    }
  } catch (_) {}
  return "";
}

function triggerCaptureWebRtcFirst(type, stream) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  if (dev.commandsFrozen) {
    appendRtcDiag("CAP_BLOCKED", `triggerCaptureWebRtcFirst(${type}, ${stream}) blocked: commandsFrozen=true`);
    notifyCommandsFrozen();
    return;
  }
  const bn = state.lang === "BN";
  if (type !== "STOP_AUDIO_RECORD" && state.captureInFlightUntilMs > Date.now()) {
    showToast(bn ? "আগের ক্যাপচার এখনো চলছে, একটু অপেক্ষা করুন..." : "Previous capture still in progress...");
    return;
  }
  const backupStream = stream ? `${stream}_RETRY_BACKUP` : "RETRY_BACKUP";
  appendRtcDiag("CAP_FLOW", `Capture requested: ${type} stream=${stream}`);
  setCaptureButtonsBusy(true);

  const triggerBackupCapture = async () => {
    appendRtcDiag("BACKUP_CAP_GO", `User accepted Backup #2 capture for ${type}/${backupStream}`);
    const okAuth = await ensureBackupSignedInInteractive();
    appendRtcDiag("BACKUP_AUTH", `ensureBackupSignedInInteractive -> ${okAuth} user=${backupAuth.currentUser?.email || "none"}`);
    if (!okAuth) return;
    if (stream === "HIGHLIGHT") {
      state.useBackupHighlightDeviceId = dev.id;
      syncActiveTabResources(dev.id);
    }
    await sendCommand(type, {
      stream: backupStream,
      boolValue: true,
      textValue: "BACKUP_FB"
    });
    if (stream !== "HIGHLIGHT") {
      setTimeout(() => {
        if (state.selectedDeviceId === dev.id) {
          loadPreRecordedOnce(dev.id);
        }
      }, 3800);
      setTimeout(() => {
        if (state.selectedDeviceId === dev.id) {
          loadPreRecordedOnce(dev.id);
        }
      }, 8000);
    }
  };

  let fallbackShown = false;
  const askFallback = async () => {
    if (fallbackShown) return;
    fallbackShown = true;
    setCaptureButtonsBusy(false);
    appendRtcDiag("CAP_FALLBACK", `Showing Backup #2 prompt for ${type}/${stream}`);
    const reason = await fetchLatestFailureReasonForCommand(dev.id, type);
    if (reason) {
      appendRtcDiag("CAP_REASON", `Latest receiver error for ${type}: ${reason}`);
    }
    const baseMsg = bn
      ? "WebRTC দিয়ে ফাইল আনা যায়নি। ব্যাকআপ Firebase (#2) ব্যবহার করবেন?"
      : "Could not transfer via WebRTC P2P. Use Backup Firebase (#2) instead?";
    showBackupFallbackModal(
      bn ? "WebRTC কানেক্ট করা যায়নি" : "WebRTC Connection Failed",
      reason ? `${baseMsg}\n\n(${bn ? "কারণ" : "Reason"}: ${reason})` : baseMsg,
      triggerBackupCapture
    );
  };

  const pcAlive = Boolean(
    state.rtcPc &&
    (state.rtcPc.iceConnectionState === "connected" || state.rtcPc.iceConnectionState === "completed") &&
    state.rtcPc.connectionState === "connected"
  );
  if (pcAlive && state.rtcDc && state.rtcDc.readyState === "open" && state.rtcDeviceId === dev.id) {
    appendRtcDiag("CAP_REUSE_DC", `Reusing healthy DataChannel for ${type}/${stream}`);
    if (state.rtcDataTimeoutId) clearTimeout(state.rtcDataTimeoutId);
    state.rtcDataFallbackFn = askFallback;
    state.rtcDataTimeoutId = setTimeout(() => {
      appendRtcDiag("CAP_DATA_TIMEOUT", `Reused DC timed out after 22s waiting for ${type}/${stream}`);
      askFallback();
    }, 22000);
    sendCommand(type, { stream, boolValue: true, textValue: "RTC:" });
    return;
  }
  if (state.rtcDc && !pcAlive && state.rtcDeviceId === dev.id) {
    appendRtcDiag("CAP_DC_STALE", `Discarding stale DC (ice=${state.rtcPc?.iceConnectionState || "none"}, conn=${state.rtcPc?.connectionState || "none"})`);
  }

  startWebRtcSession({
    device: dev,
    mode: "DATA_ONLY",
    fps: 1.0,
    qualityPct: 55,
    bitrateKbps: 250,
    useFront: false,
    onDataTimeoutFallback: askFallback,
    onTimeoutOrFail: () => {
      if (state.rtcDataTimeoutId) {
        clearTimeout(state.rtcDataTimeoutId);
        state.rtcDataTimeoutId = null;
      }
      state.rtcDataFallbackFn = null;
      askFallback();
    }
  }).then((sessionId) => {
    if (state.rtcSessionId !== sessionId || state.rtcConnState === "FAILED") return;
    if (state.rtcDataTimeoutId) clearTimeout(state.rtcDataTimeoutId);
    state.rtcDataFallbackFn = askFallback;
    state.rtcDataTimeoutId = setTimeout(() => {
      appendRtcDiag("CAP_DATA_TIMEOUT", `DATA_ONLY capture timed out after 26s for ${type}/${stream} (${sessionId})`);
      if (state.rtcMode === "DATA_ONLY") stopWebRtcSession(false);
      askFallback();
    }, 26000);
    sendCommand(type, { stream, boolValue: true, textValue: `RTC:${sessionId}` });
  });
}

async function pingAllDevicesOnlineCheck() {
  if (!state.user || state.devices.length === 0 || state.onlineCheckInProgress) return;
  state.onlineCheckInProgress = true;
  applyTranslations();

  const baselines = new Map();
  for (const dev of state.devices) {
    baselines.set(dev.id, getHeartbeatMs(dev));
    if (!dev.commandsFrozen) {
      sendCommandToSpecificDevice(dev, "REQUEST_SYNC", { stream: "ONLINE_PING", boolValue: false }).catch(() => {});
    }
  }
  state.pingBaselines = baselines;

  setTimeout(() => {
    const newOffline = new Set();
    let onlineCount = 0;
    for (const dev of state.devices) {
      const base = baselines.get(dev.id) ?? 0;
      if (dev.online === true && getHeartbeatMs(dev) > base) {
        onlineCount++;
      } else {
        newOffline.add(dev.id);
      }
    }
    state.pingOfflineSet = newOffline;
    state.onlineCheckInProgress = false;
    applyTranslations();
    showToast(
      state.lang === "BN"
        ? `অনলাইন চেক সম্পন্ন: ${onlineCount} টি অনলাইন, ${newOffline.size} টি সাড়া দেয়নি (অফলাইন)`
        : `Online check complete: ${onlineCount} online, ${newOffline.size} offline`
    );
  }, 12000);
}

async function setDeviceAutoSyncMode(mode) {
  const dev = getSelectedDevice();
  if (!dev || !state.user) return;
  if (dev.commandsFrozen) {
    notifyCommandsFrozen();
    return;
  }
  const normalized = mode === "EVERY_10_MIN" ? "EVERY_10_MIN" : "NEVER";
  try {
    await updateDoc(doc(db, "devices", dev.id), {
      autoSyncMode: normalized,
      updatedAt: serverTimestamp()
    });
    await sendCommand("SET_AUTO_SYNC_MODE", { stream: normalized, silentToast: true });
    showToast(
      state.lang === "BN"
        ? (normalized === "NEVER" ? "অটো-সিঙ্ক বন্ধ ('কখনোই না' — ০ কোটা)" : "অটো-সিঙ্ক চালু: প্রতি ১০ মিনিটে")
        : `Auto-sync mode set to ${normalized}`
    );
  } catch (err) {
    showToast(formatFirestoreError(err));
  }
}

// ---------------- APK PARSER, GITHUB UPLOAD & OTA ACTIONS ----------------
async function parseApkMetadataInBrowser(file) {
  try {
    const tailStart = Math.max(0, file.size - 65560);
    const tailBuf = new Uint8Array(await file.slice(tailStart, file.size).arrayBuffer());
    const tailView = new DataView(tailBuf.buffer);
    let eocdOff = -1;
    for (let i = tailBuf.length - 22; i >= 0; i--) {
      if (tailView.getUint32(i, true) === 0x06054b50) {
        eocdOff = i;
        break;
      }
    }
    if (eocdOff < 0) return null;

    const cdSize = tailView.getUint32(eocdOff + 12, true);
    const cdOffset = tailView.getUint32(eocdOff + 16, true);
    const cdBuf = new Uint8Array(await file.slice(cdOffset, cdOffset + cdSize).arrayBuffer());
    const cdView = new DataView(cdBuf.buffer);
    const td = new TextDecoder("utf-8");

    let pos = 0;
    let entry = null;
    while (pos + 46 <= cdBuf.length) {
      if (cdView.getUint32(pos, true) !== 0x02014b50) break;
      const method = cdView.getUint16(pos + 10, true);
      const compSize = cdView.getUint32(pos + 20, true);
      const nameLen = cdView.getUint16(pos + 28, true);
      const extraLen = cdView.getUint16(pos + 30, true);
      const commentLen = cdView.getUint16(pos + 32, true);
      const lfhOff = cdView.getUint32(pos + 42, true);
      const entryName = td.decode(cdBuf.subarray(pos + 46, pos + 46 + nameLen));
      if (entryName === "AndroidManifest.xml") {
        entry = { method, compSize, lfhOff };
        break;
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
    if (!entry) return null;

    const lfhHeader = new Uint8Array(await file.slice(entry.lfhOff, entry.lfhOff + 30).arrayBuffer());
    const lfhView = new DataView(lfhHeader.buffer);
    const fnLen = lfhView.getUint16(26, true);
    const exLen = lfhView.getUint16(28, true);
    const dataStart = entry.lfhOff + 30 + fnLen + exLen;
    const compBlob = file.slice(dataStart, dataStart + entry.compSize);

    let axmlBytes;
    if (entry.method === 0) {
      axmlBytes = new Uint8Array(await compBlob.arrayBuffer());
    } else if (entry.method === 8 && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const decompStream = compBlob.stream().pipeThrough(ds);
      axmlBytes = new Uint8Array(await new Response(decompStream).arrayBuffer());
    } else {
      return null;
    }

    return parseAxmlManifestBytes(axmlBytes);
  } catch (_) {
    return null;
  }
}

function parseAxmlManifestBytes(b) {
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const utf8Dec = new TextDecoder("utf-8");
  const utf16Dec = new TextDecoder("utf-16le");
  const strings = [];
  const resIds = [];
  let off = 8;

  while (off + 8 <= b.length) {
    const type = view.getUint16(off, true);
    const hdrSize = view.getUint16(off + 2, true);
    const size = view.getUint32(off + 4, true);
    if (size < 8) break;

    if (type === 0x0001) {
      const strCount = view.getUint32(off + 8, true);
      const flags = view.getUint32(off + 16, true);
      const strStart = off + view.getUint32(off + 20, true);
      const isUtf8 = (flags & 0x100) !== 0;
      for (let i = 0; i < strCount; i++) {
        const sOff = strStart + view.getUint32(off + hdrSize + i * 4, true);
        if (isUtf8) {
          let p = sOff;
          if (b[p++] & 0x80) p++;
          let byteLen = b[p++];
          if (byteLen & 0x80) byteLen = ((byteLen & 0x7f) << 8) | b[p++];
          strings.push(utf8Dec.decode(b.subarray(p, p + byteLen)));
        } else {
          let p = sOff;
          let charLen = view.getUint16(p, true);
          p += 2;
          if (charLen & 0x8000) {
            charLen = ((charLen & 0x7fff) << 16) | view.getUint16(p, true);
            p += 2;
          }
          strings.push(utf16Dec.decode(b.subarray(p, p + charLen * 2)));
        }
      }
    } else if (type === 0x0180) {
      const count = (size - 8) / 4;
      for (let i = 0; i < count; i++) {
        resIds.push(view.getUint32(off + 8 + i * 4, true));
      }
    } else if (type === 0x0102) {
      const nameIdx = view.getUint32(off + 20, true);
      if (strings[nameIdx] === "manifest") {
        const attrSize = view.getUint16(off + 26, true);
        const attrCount = view.getUint16(off + 28, true);
        const out = {};
        for (let i = 0; i < attrCount; i++) {
          const a = off + 36 + i * attrSize;
          const aNameIdx = view.getUint32(a + 4, true);
          const aName = strings[aNameIdx];
          const resId = resIds[aNameIdx] || 0;
          const rawStrIdx = view.getInt32(a + 8, true);
          const valType = b[a + 15];
          const valData = view.getInt32(a + 16, true);
          if (resId === 0x0101021b || aName === "versionCode") out.versionCode = valData;
          if (resId === 0x0101021c || aName === "versionName") {
            out.versionName = rawStrIdx >= 0 ? strings[rawStrIdx] : (valType === 3 ? strings[valData] : String(valData));
          }
          if (aName === "package") {
            out.packageName = rawStrIdx >= 0 ? strings[rawStrIdx] : strings[valData];
          }
        }
        return out;
      }
    }
    off += size;
  }
  return null;
}

async function handleApkFilePicked(file) {
  if (!file) return;
  const parsed = await parseApkMetadataInBrowser(file);
  state.pickedApk = {
    file,
    name: file.name,
    sizeBytes: file.size,
    parsed
  };

  const prev = getPreviousLatestRelease();
  const isBn = state.lang === "BN";

  $("upd-staging-box").classList.remove("hidden");
  $("upd-picked-file-info").classList.remove("hidden");
  $("val-upd-picked-name").textContent = `📦 ${file.name} (${formatBytes(file.size)})`;
  if (parsed?.versionName) {
    $("val-upd-picked-meta").textContent = isBn
      ? `APK-তে পাওয়া ভার্সন: v${parsed.versionName} (Code ${parsed.versionCode || "--"}) • ${parsed.packageName || ""}`
      : `Detected in APK: v${parsed.versionName} (Code ${parsed.versionCode || "--"}) • ${parsed.packageName || ""}`;
  } else {
    $("val-upd-picked-meta").textContent = isBn
      ? "APK ফাইল প্রস্তুত — নিচে নতুন ভার্সন নাম লিখুন"
      : "APK ready — enter version details below";
  }

  // Decide smart initial version values strictly newer than previous latest if needed
  let initVerName = parsed?.versionName || "2.5";
  let initVerCode = parsed?.versionCode || 5;
  if (prev) {
    if (compareVersionStrings(initVerName, prev.versionName) <= 0) {
      initVerName = buildNextVersionSuggestions(prev.versionName)[0] || "2.5";
    }
    initVerCode = Math.max(Number(initVerCode) || 1, (Number(prev.versionCode) || 0) + 1);
  }
  $("input-upd-ver-name").value = initVerName;
  $("input-upd-ver-code").value = String(initVerCode);
  $("input-upd-notes").value = "";
  $("input-upd-apk-url").value = "";
  $("input-upd-apk-url").dataset.sizeBytes = String(file.size);

  renderGlobalUpdaterSection();
}

function clearPickedApk() {
  state.pickedApk = null;
  if ($("input-upd-apk-file")) $("input-upd-apk-file").value = "";
  $("upd-picked-file-info").classList.add("hidden");
  $("upd-staging-box").classList.add("hidden");
  $("upd-upload-progress-box").classList.add("hidden");
  renderGlobalUpdaterSection();
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || "");
      const idx = s.indexOf(",");
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(reader.error || new Error("Failed to read APK file"));
    reader.readAsDataURL(file);
  });
}

function ghJsonRequest(url, method, token, bodyObj) {
  return fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28"
    },
    body: bodyObj ? JSON.stringify(bodyObj) : undefined
  }).then(async (res) => {
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json?.message || `GitHub API HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return json;
  });
}

function uploadBlobWithProgress(repo, token, base64Content, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.github.com/repos/${repo}/git/blobs`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Accept", "application/vnd.github+json");
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 88));
      }
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300 && json.sha) {
          resolve(json.sha);
        } else {
          reject(new Error(json?.message || `GitHub Blob HTTP ${xhr.status}`));
        }
      } catch (e) {
        reject(e);
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading APK to GitHub"));
    xhr.send(JSON.stringify({ content: base64Content, encoding: "base64" }));
  });
}

async function uploadApkToGithubRepo(repo, token, repoPath, file, commitMsg, onProgress) {
  const isBn = state.lang === "BN";
  if (onProgress) onProgress(3, isBn ? "APK প্রস্তুত হচ্ছে..." : "Preparing APK...");
  const base64 = await readFileAsBase64(file);

  let repoInfo;
  try {
    repoInfo = await ghJsonRequest(`https://api.github.com/repos/${repo}`, "GET", token);
  } catch (e) {
    if (e.status === 404) {
      throw new Error(
        isBn
          ? `GitHub রিপো '${repo}' পাওয়া যায়নি অথবা আপনার টোকেনে এই রিপোর অনুমতি নেই।`
          : `GitHub repo '${repo}' not found or token lacks access.`
      );
    }
    throw e;
  }

  if (repoInfo.private) {
    throw new Error(
      isBn
        ? `⚠️ '${repo}' রিপোটি Private! ফোন থেকে ডাউনলোডের জন্য GitHub Repo Settings থেকে এটিকে Public করে নিন।`
        : `⚠️ Repo '${repo}' is Private! Make it Public in GitHub settings so phones can download updates.`
    );
  }

  const branch = repoInfo.default_branch || "main";
  let refInfo;
  try {
    refInfo = await ghJsonRequest(`https://api.github.com/repos/${repo}/git/ref/heads/${branch}`, "GET", token);
  } catch (e) {
    if (e.status === 404 || e.status === 409) {
      // Empty GitHub repo (no README / no initial commit yet) — auto-initialize with README.md
      if (onProgress) onProgress(5, isBn ? "খালি রিপো চালু করা হচ্ছে..." : "Initializing empty repo...");
      await ghJsonRequest(`https://api.github.com/repos/${repo}/contents/README.md`, "PUT", token, {
        message: "Initialize Atr store APK releases repository",
        content: btoa("# Atr store Releases\nAPK updates managed by Web Admin.\n"),
        branch
      });
      refInfo = await ghJsonRequest(`https://api.github.com/repos/${repo}/git/ref/heads/${branch}`, "GET", token);
    } else {
      throw e;
    }
  }

  const headCommitSha = refInfo.object.sha;
  const commitInfo = await ghJsonRequest(`https://api.github.com/repos/${repo}/git/commits/${headCommitSha}`, "GET", token);
  const baseTreeSha = commitInfo.tree.sha;

  if (onProgress) onProgress(8, isBn ? "সার্ভারে আপলোড হচ্ছে..." : "Uploading APK binary...");
  const blobSha = await uploadBlobWithProgress(repo, token, base64, (pct) => {
    if (onProgress) onProgress(8 + Math.round(pct * 0.85), isBn ? "সার্ভারে আপলোড হচ্ছে..." : "Uploading APK binary...");
  });

  if (onProgress) onProgress(92, isBn ? "ভার্সন পাবলিশ হচ্ছে..." : "Committing release...");
  const newTree = await ghJsonRequest(`https://api.github.com/repos/${repo}/git/trees`, "POST", token, {
    base_tree: baseTreeSha,
    tree: [{ path: repoPath, mode: "100644", type: "blob", sha: blobSha }]
  });
  const newCommit = await ghJsonRequest(`https://api.github.com/repos/${repo}/git/commits`, "POST", token, {
    message: commitMsg,
    tree: newTree.sha,
    parents: [headCommitSha]
  });
  await ghJsonRequest(`https://api.github.com/repos/${repo}/git/refs/heads/${branch}`, "PATCH", token, {
    sha: newCommit.sha,
    force: false
  });
  if (onProgress) onProgress(100, isBn ? "সম্পন্ন!" : "Complete!");

  return `https://raw.githubusercontent.com/${repo}/${branch}/${repoPath}`;
}

async function deleteGithubRepoFile(repo, token, repoPath, verName) {
  if (!repo || !token || !repoPath) return false;
  try {
    const meta = await ghJsonRequest(`https://api.github.com/repos/${repo}/contents/${repoPath}`, "GET", token);
    if (!meta?.sha) return false;
    await ghJsonRequest(`https://api.github.com/repos/${repo}/contents/${repoPath}`, "DELETE", token, {
      message: `Remove old APK release v${verName}`,
      sha: meta.sha
    });
    return true;
  } catch (_) {
    return false;
  }
}

async function activateHistoryVersion(ver) {
  if (!state.user || !ver) return;
  try {
    const ref = doc(db, "app_releases", state.user.uid);
    const snap = await getDoc(ref);
    const payload = {
      adminUid: state.user.uid,
      versionCode: Number(ver.versionCode) || 1,
      versionName: String(ver.versionName || "1.0"),
      apkUrl: String(ver.apkUrl || ""),
      releaseNotes: String(ver.releaseNotes || ""),
      githubRepo: String(ver.githubRepo || ""),
      fileSizeBytes: Number(ver.fileSizeBytes || 0),
      updatedAt: serverTimestamp()
    };
    if (!snap.exists()) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
    showToast(state.lang === "BN" ? `v${ver.versionName} এখন পুশ করার জন্য সিলেক্ট করা হয়েছে` : `Selected v${ver.versionName} for install push`);
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteHistoryVersion(ver) {
  if (!state.user || !ver?.id) return;
  const isBn = state.lang === "BN";
  const ok = window.confirm(
    isBn
      ? `v${ver.versionName} (Code ${ver.versionCode}) ডিলিট করবেন?`
      : `Delete v${ver.versionName} (Code ${ver.versionCode})?`
  );
  if (!ok) return;

  try {
    await deleteDoc(doc(db, "app_releases", state.user.uid, "versions", ver.id));
    if (ver.repoPath && state.githubToken) {
      const repo = normalizeGithubRepo(ver.githubRepo || state.githubRepoSaved || "");
      await deleteGithubRepoFile(repo, state.githubToken, ver.repoPath, ver.versionName);
    }

    // If the deleted version was the active pointer, switch active pointer to next remaining version (or delete)
    const activeRel = state.appRelease;
    if (activeRel && Number(activeRel.versionCode) === Number(ver.versionCode) && activeRel.apkUrl === ver.apkUrl) {
      const remaining = state.releaseHistory.filter((v) => v.id !== ver.id);
      if (remaining.length > 0) {
        await activateHistoryVersion(remaining[0]);
      } else {
        await deleteDoc(doc(db, "app_releases", state.user.uid)).catch(() => {});
      }
    }
    await loadReleaseHistoryOnce(state.user.uid);
    showToast(isBn ? `v${ver.versionName} ডিলিট করা হয়েছে` : `Deleted v${ver.versionName}`);
  } catch (err) {
    showToast(err.message);
  }
}

function normalizeGithubRepo(input) {
  const cleaned = String(input || "")
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/^\/+|\/+$/g, "");
  const parts = cleaned.split("/").filter(Boolean);
  return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : cleaned;
}

async function fetchLatestGithubReleaseFromWeb() {
  const repo = normalizeGithubRepo($("input-upd-repo").value || state.githubRepoSaved);
  if (!repo.includes("/")) {
    showToast(state.lang === "BN" ? "সঠিক GitHub রিপো লিখুন (owner/repo)" : "Enter repo as owner/repo");
    return;
  }
  const btn = $("btn-upd-fetch-github");
  btn.disabled = true;
  try {
    const resp = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!resp.ok) throw new Error(`GitHub API HTTP ${resp.status}`);
    const data = await resp.json();
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const apkAsset = assets.find((a) => String(a.name || "").toLowerCase().endsWith(".apk"));
    if (!apkAsset || !apkAsset.browser_download_url) {
      throw new Error(state.lang === "BN" ? "সর্বশেষ রিলিজে কোনো .apk ফাইল নেই" : "No .apk asset attached in latest release");
    }
    const verName = String(data.tag_name || data.name || "").replace(/^v/i, "") || "2.4";
    const codeMatch = `${data.tag_name || ""} ${data.name || ""}`.match(/(?:code|build|vcode)[=:\-_ ]*([0-9]{1,6})/i);
    const parsedCode = codeMatch ? Number(codeMatch[1]) : (Number($("input-upd-ver-code").value) || 5);

    $("upd-staging-box").classList.remove("hidden");
    $("input-upd-repo").value = repo;
    $("input-upd-ver-name").value = verName;
    $("input-upd-ver-code").value = String(parsedCode);
    $("input-upd-apk-url").value = apkAsset.browser_download_url;
    $("input-upd-notes").value = String(data.body || "").slice(0, 1000);
    $("input-upd-apk-url").dataset.sizeBytes = String(apkAsset.size || 0);
    renderGlobalUpdaterSection();
    showToast(state.lang === "BN" ? `GitHub থেকে v${verName} পাওয়া গেছে!` : `Fetched v${verName} from GitHub!`);
  } catch (err) {
    showToast(err.message || "GitHub fetch failed");
  } finally {
    btn.disabled = false;
  }
}

async function publishAppReleaseFromWeb() {
  if (!state.user) return;
  if (!validateStagingVersion()) return;

  const isBn = state.lang === "BN";
  const versionCode = Math.max(1, Math.min(999999, Math.round(Number($("input-upd-ver-code").value) || 5)));
  const versionName = ($("input-upd-ver-name").value || "").trim().replace(/^v/i, "").slice(0, 40);
  const releaseNotes = ($("input-upd-notes").value || "").trim().slice(0, 1000);
  const githubRepo = normalizeGithubRepo($("input-upd-repo").value || state.githubRepoSaved || state.appRelease?.githubRepo || "").slice(0, 200);
  const ghToken = (state.githubToken || $("input-upd-gh-token").value || "").trim();

  let apkUrl = ($("input-upd-apk-url").value || "").trim();
  let fileSizeBytes = Number($("input-upd-apk-url").dataset.sizeBytes || state.pickedApk?.sizeBytes || 0) || 0;
  let fileName = state.pickedApk?.name || "atr-store.apk";
  let repoPath = "";

  const btn = $("btn-upd-save-release");
  const progBox = $("upd-upload-progress-box");
  btn.disabled = true;

  try {
    if (state.pickedApk?.file) {
      if (!githubRepo.includes("/") || !ghToken) {
        $("upd-github-setup-accordion").open = true;
        throw new Error(
          isBn
            ? "১-ক্লিক আপলোডের জন্য নিচে '🔑 অটো-আপলোড সেটআপ'-এ Repo ও GitHub Token একবার সেভ করুন।"
            : "Save your Repo and GitHub Token once in '🔑 Auto-Upload Setup' below."
        );
      }
      const safeVerSlug = versionName.replace(/[^a-zA-Z0-9._-]/g, "_");
      fileName = `atr-store-v${safeVerSlug}-c${versionCode}.apk`;
      repoPath = `releases/${fileName}`;
      fileSizeBytes = state.pickedApk.sizeBytes;

      progBox.classList.remove("hidden");
      apkUrl = await uploadApkToGithubRepo(
        githubRepo,
        ghToken,
        repoPath,
        state.pickedApk.file,
        `Upload Atr store v${versionName} (Code ${versionCode})`,
        (pct, statusText) => {
          $("bar-upd-upload-progress").style.width = `${pct}%`;
          $("val-upd-upload-pct").textContent = `${pct}%`;
          $("val-upd-upload-status").textContent = statusText;
        }
      );
    }

    if (!apkUrl) {
      throw new Error(isBn ? "APK ফাইল সিলেক্ট করুন অথবা ডাইরেক্ট লিংক দিন" : "Pick an APK file or enter direct APK URL");
    }

    // 1. Save in version history collection so Admin can keep or delete old releases
    const verDocId = `v_${versionCode}_${Date.now()}`;
    await setDoc(doc(db, "app_releases", state.user.uid, "versions", verDocId), {
      adminUid: state.user.uid,
      versionCode,
      versionName,
      apkUrl: apkUrl.slice(0, 500),
      releaseNotes,
      githubRepo,
      fileName: fileName.slice(0, 160),
      repoPath: repoPath.slice(0, 260),
      fileSizeBytes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    // 2. Update active/latest release doc for receivers
    const ref = doc(db, "app_releases", state.user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        adminUid: state.user.uid,
        versionCode,
        versionName,
        apkUrl: apkUrl.slice(0, 500),
        releaseNotes,
        githubRepo,
        fileSizeBytes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(ref, {
        versionCode,
        versionName,
        apkUrl: apkUrl.slice(0, 500),
        releaseNotes,
        githubRepo,
        fileSizeBytes,
        updatedAt: serverTimestamp()
      });
    }

    await loadReleaseHistoryOnce(state.user.uid);
    clearPickedApk();
    showToast(isBn ? `✓ v${versionName} (Code ${versionCode}) আপলোড ও সেভ সম্পন্ন!` : `✓ Uploaded & saved v${versionName}!`);
  } catch (err) {
    showToast(err.message || "Failed to upload release");
  } finally {
    progBox.classList.add("hidden");
    btn.disabled = false;
    validateStagingVersion();
  }
}

async function sendCommandToSpecificDevice(dev, type, { stream = "", intValue = 0, boolValue = false, textValue = "", xPct = 0.0, yPct = 0.0 } = {}) {
  if (!dev || !state.user) return false;
  if (dev.commandsFrozen) return false;
  const cmdId = genId("cmd");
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
  triggerFcmWakePush(dev, cmdId, type);
  return true;
}

async function sendBatchOtaAction(targetDevices, actionType, autoPrompt) {
  if (!targetDevices || targetDevices.length === 0) {
    showToast(state.lang === "BN" ? "কমপক্ষে ১টি ডিভাইস সিলেক্ট করুন" : "Select at least 1 device");
    return;
  }
  const activeTargets = targetDevices.filter((d) => !d.commandsFrozen);
  if (activeTargets.length === 0) {
    notifyCommandsFrozen();
    return;
  }
  const rel = state.appRelease;
  const apkUrl = (rel?.apkUrl || $("input-upd-apk-url").value || "").trim();
  const versionCode = Math.max(1, Math.round(Number(rel?.versionCode || $("input-upd-ver-code").value || 5)));
  const versionName = String(rel?.versionName || $("input-upd-ver-name").value || "2.4").trim();
  const fileSizeBytes = Number(rel?.fileSizeBytes || $("input-upd-apk-url").dataset.sizeBytes || 0) || 0;

  if (actionType === "DOWNLOAD_APP_UPDATE" && !apkUrl) {
    showToast(state.lang === "BN" ? "আগে APK আপলোড ও সেভ করুন" : "Upload & save an APK first");
    return;
  }

  let sent = 0;
  for (const dev of activeTargets) {
    try {
      const ok = await sendCommandToSpecificDevice(dev, actionType, {
        stream: versionName,
        intValue: versionCode,
        boolValue: !!autoPrompt,
        textValue: apkUrl,
        xPct: fileSizeBytes
      });
      if (ok) sent++;
    } catch (e) {
      showToast(formatFirestoreError(e));
    }
  }
  showToast(
    state.lang === "BN"
      ? `${sent} টি ডিভাইসে কমান্ড পাঠানো হয়েছে`
      : `Sent ${actionType} to ${sent} device(s)`
  );
}

// ---------------- EVENT WIRING ----------------
function bindEvents() {
  try {
    on("toast-close", "onclick", () => $("toast-banner")?.classList.add("hidden"));

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.onclick = () => {
        state.lang = btn.dataset.lang;
        localStorage.setItem("shieldsync_web_lang", state.lang);
        applyTranslations();
      };
    });

    on("btn-google-signin", "onclick", () => handleSignIn(false));
    on("btn-google-redirect", "onclick", () => handleSignIn(true));
    on("btn-signout", "onclick", async () => {
      clearAllListeners();
      clearPairingCodeUi();
      state.turnUsername = "";
      state.turnCredential = "";
      localStorage.removeItem("shieldsync_turn_user");
      localStorage.removeItem("shieldsync_turn_cred");
      updateTurnConfigUi();
      state.fcmWorkerUrl = "";
      localStorage.removeItem("shieldsync_fcm_worker_url");
      updateFcmConfigUi();
      state.googleIdToken = "";
      sessionStorage.removeItem("atr_google_id_token");
      await signOut(backupAuth).catch(() => {});
      await signOut(auth);
    });
    on("btn-backup-auth", "onclick", () => ensureBackupSignedInInteractive());
    on("btn-online-check-sync", "onclick", pingAllDevicesOnlineCheck);

    on("btn-generate-code", "onclick", generatePairingCode);
    on("btn-copy-code", "onclick", (e) => {
      e?.stopPropagation?.();
      copyCurrentPairingCode();
    });
    on("pairing-code-display", "onclick", copyCurrentPairingCode);
    on("nav-pairing-pill", "onclick", copyCurrentPairingCode);

    on("btn-mobile-back", "onclick", () => {
      document.querySelector(".workspace-grid")?.classList.remove("mobile-detail-open");
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.onclick = () => {
        state.activeTab = btn.dataset.tab;
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p.id !== `tab-${state.activeTab}`));
        syncActiveTabResources(state.selectedDeviceId);
      };
    });

    // Controls
    on("act-flashlight", "onclick", handleFlashlightToggleClick);
    on("act-lock", "onclick", () => sendCommand("LOCK_SCREEN", { boolValue: true }));
    on("act-siren", "onclick", handleSirenToggleClick);
    on("act-sync", "onclick", () => sendCommand("REQUEST_SYNC", { stream: "FULL" }));

    document.querySelectorAll(".autosync-btn").forEach((btn) => {
      btn.onclick = () => setDeviceAutoSyncMode(btn.dataset.autosync);
    });
    document.querySelectorAll("[data-gsync]").forEach((btn) => {
      btn.onclick = () => sendCommand("REQUEST_SYNC", { stream: btn.dataset.gsync, boolValue: true });
    });

    on("act-wifi", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev) sendCommand("TOGGLE_WIFI", { boolValue: !dev.wifiEnabled });
    });
    on("act-mobile-data", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev) sendCommand("TOGGLE_MOBILE_DATA", { boolValue: !dev.mobileDataEnabled });
    });
    on("act-bluetooth", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev) sendCommand("TOGGLE_BLUETOOTH", { boolValue: !dev.bluetoothEnabled });
    });

    on("slider-media", "oninput", (e) => setText("val-vol-media", `${e.target.value}%`));
    on("slider-media", "onchange", (e) => sendCommand("SET_VOLUME", { stream: "MEDIA", intValue: e.target.value }));
    on("slider-ring", "oninput", (e) => setText("val-vol-ring", `${e.target.value}%`));
    on("slider-ring", "onchange", (e) => sendCommand("SET_VOLUME", { stream: "RING", intValue: e.target.value }));
    on("slider-brightness", "oninput", (e) => setText("val-brightness", `${e.target.value}%`));
    on("slider-brightness", "onchange", (e) => sendCommand("SET_BRIGHTNESS", { intValue: e.target.value }));

    // Bangla / EN TTS
    document.querySelectorAll("[data-tts-lang]").forEach((btn) => {
      btn.onclick = () => {
        state.ttsLang = btn.dataset.ttsLang;
        document.querySelectorAll("[data-tts-lang]").forEach((b) => b.classList.toggle("active", b === btn));
      };
    });
    on("btn-send-tts", "onclick", () => {
      const input = $("input-tts");
      const txt = (input?.value || "").trim();
      if (!txt) return;
      sendCommand("TTS_SPEAK", { stream: state.ttsLang, textValue: txt });
      if (input) input.value = "";
    });

    on("btn-lost-mode", "onclick", toggleLostMode);

    on("btn-highlight-shot-sync", "onclick", () => triggerCaptureWebRtcFirst("CAPTURE_SCREENSHOT", "HIGHLIGHT"));
    on("highlight-touchpad", "onclick", (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      const marker = $("highlight-marker");
      if (marker) {
        marker.style.left = `${nx * 100}%`;
        marker.style.top = `${ny * 100}%`;
        marker.classList.remove("hidden");
      }
      sendCommand("DRAW_HIGHLIGHT", { boolValue: true, xPct: nx, yPct: ny });
    });
    on("btn-clear-highlight", "onclick", () => {
      $("highlight-marker")?.classList.add("hidden");
      sendCommand("CLEAR_HIGHLIGHT", { boolValue: false });
    });

    // Live View & Live Audio Playback + WebRTC + Screenshot View
    on("btn-toggle-live-audio", "onclick", () => {
      state.listenLiveAudio = !state.listenLiveAudio;
      if (state.listenLiveAudio) {
        if (!state.audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) state.audioCtx = new AC();
        }
        state.audioCtx?.resume?.();
      }
      const rtcAud = $("live-webrtc-audio");
      if (rtcAud) {
        rtcAud.muted = !state.listenLiveAudio;
        if (state.listenLiveAudio && rtcAud.srcObject) {
          rtcAud.play().catch(() => {});
        }
      }
      const t = STRINGS[state.lang] || STRINGS.BN;
      setText("btn-toggle-live-audio", state.listenLiveAudio ? t.muteLiveAudio : t.listenLiveAudio);
    });
    on("btn-req-screen", "onclick", () => startWebRtcLiveFlow("SCREEN", { useFront: false }));
    on("btn-stop-stream", "onclick", () => {
      stopWebRtcSession(true);
      state.useBackupLiveDeviceId = null;
      clearTabStreamListeners();
      sendCommand("STOP_SCREEN_SHARE", { boolValue: false });
      renderLiveStream(null);
    });
    on("btn-cam-back", "onclick", () => startWebRtcLiveFlow("CAMERA_BACK", { useFront: false }));
    on("btn-cam-front", "onclick", () => startWebRtcLiveFlow("CAMERA_FRONT", { useFront: true }));
    on("btn-audio-only-live", "onclick", () => {
      const badge = $("live-source-badge")?.textContent || "";
      if (badge.includes("AUDIO_ONLY") || state.rtcMode === "AUDIO_ONLY") {
        stopWebRtcSession(true);
        state.useBackupLiveDeviceId = null;
        clearTabStreamListeners();
        sendCommand("STOP_AUDIO_LIVE", { boolValue: false });
        renderLiveStream(null);
      } else {
        startWebRtcLiveFlow("AUDIO_ONLY", { useFront: false });
      }
    });
    on("btn-live-record-clip", "onclick", () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      if (dev.audioRecordingActive) {
        triggerCaptureWebRtcFirst("STOP_AUDIO_RECORD", "");
      } else {
        sendCommand("START_AUDIO_RECORD", { boolValue: true });
      }
    });

    on("btn-screenshot-view", "onclick", () => {
      startWebRtcLiveFlow("SCREENSHOT_VIEW", {
        fps: state.ssFps,
        qualityPct: state.ssQuality,
        bitrateKbps: 250
      });
    });
    const pushScreenshotViewParams = () => {
      if (state.rtcDc && state.rtcDc.readyState === "open") {
        try {
          state.rtcDc.send(JSON.stringify({
            kind: "SCREENSHOT_PARAMS",
            fps: state.ssFps,
            quality: state.ssQuality
          }));
        } catch (_) {}
      }
    };
    on("slider-ss-fps", "oninput", (e) => {
      state.ssFps = Number(e.target.value);
      setText("val-ss-fps", `${state.ssFps.toFixed(1)} fps`);
    });
    on("slider-ss-fps", "onchange", pushScreenshotViewParams);
    on("slider-ss-quality", "oninput", (e) => {
      state.ssQuality = Math.round(Number(e.target.value));
      setText("val-ss-quality", `${state.ssQuality}%`);
    });
    on("slider-ss-quality", "onchange", pushScreenshotViewParams);

    // Stream Quality Profiles & Sliders
    document.querySelectorAll(".profile-btn").forEach((btn) => {
      btn.onclick = () => {
        const p = btn.dataset.profile;
        const q = Number(btn.dataset.q);
        const fps = Number(btn.dataset.fps);
        const kbps = Number(btn.dataset.kbps);
        if ($("slider-stream-quality")) $("slider-stream-quality").value = q;
        setText("val-stream-quality", `${q}%`);
        if ($("slider-stream-fps")) $("slider-stream-fps").value = fps;
        setText("val-stream-fps", `${fps.toFixed(1)} fps`);
        if ($("slider-stream-bitrate")) $("slider-stream-bitrate").value = kbps;
        setText("val-stream-bitrate", `${kbps} kbps`);
        applyStreamConfig(p, q, fps, kbps);
      };
    });
    const pushCustomStream = () => {
      applyStreamConfig(
        "CUSTOM",
        $("slider-stream-quality")?.value ?? 55,
        $("slider-stream-fps")?.value ?? 10,
        $("slider-stream-bitrate")?.value ?? 550
      );
    };
    on("slider-stream-quality", "oninput", (e) => setText("val-stream-quality", `${e.target.value}%`));
    on("slider-stream-quality", "onchange", pushCustomStream);
    on("slider-stream-fps", "oninput", (e) => setText("val-stream-fps", `${Number(e.target.value).toFixed(1)} fps`));
    on("slider-stream-fps", "onchange", pushCustomStream);
    on("slider-stream-bitrate", "oninput", (e) => setText("val-stream-bitrate", `${e.target.value} kbps`));
    on("slider-stream-bitrate", "onchange", pushCustomStream);

    // Pre-Recorded Captures (WebRTC P2P First -> Explicit Modal Backup #2 Fallback)
    on("btn-prerec-screenshot", "onclick", () => triggerCaptureWebRtcFirst("CAPTURE_SCREENSHOT", "PRE_RECORDED"));
    on("btn-prerec-cam-back", "onclick", () => triggerCaptureWebRtcFirst("CAPTURE_PHOTO", "BACK"));
    on("btn-prerec-cam-front", "onclick", () => triggerCaptureWebRtcFirst("CAPTURE_PHOTO", "FRONT"));
    on("btn-prerec-audio", "onclick", () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      if (dev.audioRecordingActive) {
        triggerCaptureWebRtcFirst("STOP_AUDIO_RECORD", "");
      } else {
        sendCommand("START_AUDIO_RECORD", { boolValue: true });
      }
    });

    // Backup Fallback Modal Buttons
    on("btn-fallback-no", "onclick", hideBackupFallbackModal);
    on("modal-fallback-backdrop", "onclick", hideBackupFallbackModal);
    on("btn-fallback-yes", "onclick", () => {
      const fn = state.fallbackModalConfirmFn;
      hideBackupFallbackModal();
      if (typeof fn === "function") fn();
    });

    // Location
    on("btn-refresh-location", "onclick", () => sendCommand("REQUEST_LOCATION", { boolValue: true }));

    // Analytics Calendar Picker
    on("analytics-date-picker", "onchange", (e) => {
      if (e.target.value) {
        state.selectedDateKey = e.target.value;
        renderDailyUsage();
      }
    });

    // Retention, Uninstall Block & Unlink
    document.querySelectorAll(".ret-btn").forEach((btn) => {
      btn.onclick = () => setRetentionDays(Number(btn.dataset.days));
    });
    on("toggle-uninstall-block", "onchange", async (e) => {
      const dev = getSelectedDevice();
      if (!dev) return;
      if (dev.commandsFrozen) {
        e.target.checked = !!dev.uninstallBlockEnabled;
        notifyCommandsFrozen();
        return;
      }
      const enabled = !!e.target.checked;
      try {
        await updateDoc(doc(db, "devices", dev.id), { uninstallBlockEnabled: enabled, updatedAt: serverTimestamp() });
        await sendCommand("SET_UNINSTALL_BLOCK", { boolValue: enabled });
      } catch (err) {
        e.target.checked = !!dev.uninstallBlockEnabled;
        showToast(formatFirestoreError(err));
      }
    });
    on("btn-clear-stop-cmds", "onclick", clearAllAndStopCommands);
    on("btn-resume-cmds", "onclick", resumeCommands);
    on("btn-clear-stop-cmds-logs", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev?.commandsFrozen) resumeCommands();
      else clearAllAndStopCommands();
    });
    on("btn-unlink-device", "onclick", unlinkSelectedDevice);
    on("btn-clear-cmds", "onclick", () => clearAllSubCollection("commands"));
    on("btn-clear-logs", "onclick", () => clearAllSubCollection("audit_logs"));
    on("btn-refresh-prerec", "onclick", async () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      await loadPreRecordedOnce(dev.id);
      if (isDeviceOnline(dev) && !dev.commandsFrozen) {
        await sendCommand("REQUEST_SYNC", { stream: "STORAGE", silentToast: true });
      }
      showToast(state.lang === "BN" ? "প্রি-রেকর্ডড তালিকা রিফ্রেশ হয়েছে" : "Pre-recorded list refreshed");
    });
    on("btn-refresh-usage", "onclick", async () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      await loadDailyUsageOnce(dev.id);
      showToast(state.lang === "BN" ? "ডেটা ও অ্যাপ ব্যবহার রিফ্রেশ হয়েছে" : "Usage stats refreshed");
    });
    on("btn-sync-14d-history", "onclick", async () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      await sendCommand("REQUEST_SYNC", { stream: "USAGE_HISTORY", boolValue: true });
      setTimeout(() => {
        if (state.selectedDeviceId === dev.id) loadDailyUsageOnce(dev.id);
      }, 4500);
    });
    on("btn-refresh-logs", "onclick", async () => {
      const dev = getSelectedDevice();
      if (!dev) return;
      await loadAuditLogsOnce(dev.id);
      showToast(state.lang === "BN" ? "অডিট লগ রিফ্রেশ হয়েছে" : "Audit logs refreshed");
    });
    on("btn-copy-rtc-log", "onclick", copyFullRtcDiag);
    on("btn-clear-rtc-log", "onclick", clearRtcDiag);
    on("btn-save-turn-config", "onclick", saveTurnConfig);
    on("btn-clear-turn-config", "onclick", clearTurnConfig);
    on("btn-save-fcm-config", "onclick", saveFcmConfig);
    on("btn-test-fcm-config", "onclick", testFcmWorkerHealth);
    on("btn-clear-fcm-config", "onclick", clearFcmConfig);
    on("chk-turn-force-tcp", "onchange", (e) => {
      state.turnForceTcp = Boolean(e?.target?.checked);
      localStorage.setItem("shieldsync_turn_relay_only", state.turnForceTcp ? "1" : "0");
    });
    on("turn-status-pill", "onclick", () => {
      const acc = $("turn-setup-accordion");
      if (acc) {
        acc.open = true;
        acc.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    // Slide-over Updater Drawer (Three-Bar Menu)
    const openUpdaterDrawer = () => {
      const overlay = $("updater-drawer-overlay");
      if (!overlay) return;
      overlay.classList.remove("hidden");
      overlay.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      if (state.user) loadReleaseHistoryOnce(state.user.uid);
    };
    const closeUpdaterDrawer = () => {
      const overlay = $("updater-drawer-overlay");
      if (!overlay) return;
      overlay.classList.add("hidden");
      overlay.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    };
    on("btn-open-updater-drawer", "onclick", openUpdaterDrawer);
    on("btn-close-updater-drawer", "onclick", closeUpdaterDrawer);
    on("updater-drawer-backdrop", "onclick", closeUpdaterDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeUpdaterDrawer();
    });

    // Global & Per-Device OTA Updater
    on("btn-upd-pick-apk", "onclick", () => $("input-upd-apk-file")?.click());
    on("input-upd-apk-file", "onchange", (e) => {
      const file = e.target.files?.[0];
      if (file) handleApkFilePicked(file);
    });
    on("btn-upd-clear-picked", "onclick", clearPickedApk);
    on("input-upd-ver-name", "oninput", () => validateStagingVersion());
    on("input-upd-ver-code", "oninput", () => validateStagingVersion());
    on("input-upd-apk-url", "oninput", () => {
      if ($("input-upd-apk-url")?.value?.trim()) {
        $("upd-staging-box")?.classList.remove("hidden");
        validateStagingVersion();
      }
    });
    on("btn-upd-save-gh-token", "onclick", () => {
      const repo = normalizeGithubRepo($("input-upd-repo")?.value || "");
      const tok = ($("input-upd-gh-token")?.value || "").trim();
      if (!repo.includes("/")) {
        showToast(state.lang === "BN" ? "সঠিক GitHub রিপো লিখুন (owner/repo)" : "Enter repo as owner/repo");
        return;
      }
      if (!tok) {
        showToast(state.lang === "BN" ? "GitHub Token পেস্ট করুন" : "Paste your GitHub Token");
        return;
      }
      state.githubRepoSaved = repo;
      state.githubToken = tok;
      localStorage.setItem("shieldsync_gh_repo", repo);
      localStorage.setItem("shieldsync_gh_token", tok);
      if ($("upd-github-setup-accordion")) $("upd-github-setup-accordion").open = false;
      renderGlobalUpdaterSection();
      showToast(state.lang === "BN" ? "✓ অটো-আপলোড সেটআপ সেভ হয়েছে!" : "✓ GitHub auto-upload setup saved!");
    });
    on("input-upd-repo", "oninput", () => renderGlobalUpdaterSection());
    on("btn-upd-fetch-github", "onclick", fetchLatestGithubReleaseFromWeb);
    on("btn-upd-save-release", "onclick", publishAppReleaseFromWeb);
    on("btn-upd-select-all", "onclick", () => {
      if (state.updSelectedDeviceIds.size === state.devices.length) {
        state.updSelectedDeviceIds.clear();
      } else {
        state.devices.forEach((d) => state.updSelectedDeviceIds.add(d.id));
      }
      renderGlobalUpdaterSection();
    });
    on("btn-upd-select-outdated", "onclick", () => {
      const target = Number(state.appRelease?.versionCode || $("input-upd-ver-code")?.value || 5);
      state.updSelectedDeviceIds.clear();
      state.devices.forEach((d) => {
        if ((Number(d.appVersionCode) || 0) < target) {
          state.updSelectedDeviceIds.add(d.id);
        }
      });
      renderGlobalUpdaterSection();
    });
    on("btn-upd-batch-download", "onclick", () => {
      const targets = state.devices.filter((d) => state.updSelectedDeviceIds.has(d.id));
      sendBatchOtaAction(targets, "DOWNLOAD_APP_UPDATE", !!$("chk-upd-auto-prompt")?.checked);
    });
    on("btn-upd-batch-install", "onclick", () => {
      const targets = state.devices.filter((d) => state.updSelectedDeviceIds.has(d.id));
      sendBatchOtaAction(targets, "PROMPT_APP_UPDATE_INSTALL", true);
    });
    on("btn-det-download-update", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev) sendBatchOtaAction([dev], "DOWNLOAD_APP_UPDATE", !!$("chk-det-auto-prompt")?.checked);
    });
    on("btn-det-install-prompt", "onclick", () => {
      const dev = getSelectedDevice();
      if (dev) sendBatchOtaAction([dev], "PROMPT_APP_UPDATE_INSTALL", true);
    });
  } catch (err) {
    console.error("bindEvents error:", err);
  }
}

// Live 10-second heartbeat staleness ticker + Last Seen refresher
setInterval(() => {
  if (state.user && state.devices.length > 0) {
    renderDevicesList();
    renderGlobalUpdaterSection();
    renderSelectedDeviceDetails();
  }
}, 10000);

// Live 1-second timer for Pre-Recorded countdowns & auto-delete cleanup
setInterval(() => {
  if (state.user && state.selectedDeviceId && state.preRecordedItems.length > 0) {
    const now = Date.now();
    let changed = false;
    state.preRecordedItems = state.preRecordedItems.filter((it) => {
      if (it.expiresAtMs && it.expiresAtMs <= now) {
        if (!String(it.id || "").startsWith("rtc_") && !isInQuotaCooldown()) {
          const targetRef = String(it.id || "").startsWith("brec_")
            ? doc(backupDb, "backup_devices", state.selectedDeviceId, "pre_recorded", it.id)
            : doc(db, "devices", state.selectedDeviceId, "pre_recorded", it.id);
          deleteDoc(targetRef).catch((e) => formatFirestoreError(e));
        }
        changed = true;
        return false;
      }
      return true;
    });
    if (state.activeTab === "PRE_RECORDED" || changed) {
      renderPreRecordedList();
    }
  }
}, 1000);

// ---------------- BOOTSTRAP ----------------
applyTranslations();
bindEvents();

getRedirectResult(auth)
  .then((res) => {
    if (res) {
      const cred = GoogleAuthProvider.credentialFromResult(res);
      if (cred?.idToken) {
        state.googleIdToken = cred.idToken;
        sessionStorage.setItem("atr_google_id_token", cred.idToken);
        syncBackupSignInWithToken(cred.idToken);
      }
    }
  })
  .catch((err) => {
    if (err?.code) showAuthError(err);
  });

onAuthStateChanged(backupAuth, (bUser) => {
  state.backupUser = bUser;
  updateBackupAuthButton();
});

onAuthStateChanged(auth, (user) => {
  state.user = user;
  if (user) {
    $("auth-view")?.classList.add("hidden");
    $("admin-view")?.classList.remove("hidden");
    setText("nav-admin-email", user.email || user.uid);
    updateBackupAuthButton();
    if (state.googleIdToken && !backupAuth.currentUser) {
      syncBackupSignInWithToken(state.googleIdToken);
    }
    ensurePersistentPairingCode(user);
    subscribeTurnConfig(user);
    subscribePushConfig(user);
    subscribeAdminDevices(user);
    if (state.selectedDeviceId) {
      subscribeSelectedDeviceStreams(state.selectedDeviceId);
    }
  } else {
    clearAllListeners();
    clearPairingCodeUi();
    state.devices = [];
    updateBackupAuthButton();
    $("admin-view")?.classList.add("hidden");
    $("auth-view")?.classList.remove("hidden");
  }
});
