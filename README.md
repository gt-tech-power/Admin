# ShieldSync Web Admin (`index.html`)

আপনার ব্রাউজারে (Google Chrome) **ShieldSync Admin Panel** চালানোর সম্পূর্ণ ওয়েব সংস্করণ — এটি আপনার অ্যান্ড্রয়েড অ্যাপের সাথে একই লাইভ Firebase সার্ভারে যুক্ত থাকে।

## ১. ফোনের লোকাল সার্ভারে চালানোর নিয়ম (Google Sign-In ব্লক ছাড়া)

ফোনে সরাসরি ফাইল ম্যানেজার থেকে `file://` দিয়ে `index.html` খুললে Google Sign-In নিরাপত্তার কারণে ব্লক করে দেয়। লোকাল সার্ভারে লগইন কাজ করার জন্য নিচের নিয়মটি অনুসরণ করুন:

### পদ্ধতি A: Termux দিয়ে (সবচেয়ে সহজ ও নির্ভরযোগ্য)
1. ফোনে **Termux** ওপেন করে `WEB_ADMIN` ফোল্ডারে যান:
   ```bash
   cd /storage/emulated/0/Download/WEB_ADMIN
   python3 -m http.server 8080
   ```
2. Google Chrome-এ গিয়ে লিখুন:
   `http://localhost:8080`
   *(গুরুত্বপূর্ণ: `127.0.0.1` বা `192.168.x.x` না দিয়ে অবশ্যই `http://localhost:8080` লিখবেন — কারণ Firebase ডিফল্টভাবে `localhost`-এ Google Sign-In অনুমোদন করে!)*

### পদ্ধতি B: যেকোনো Local Web Server অ্যাপ (যেমন Acode / KSWEB / Simple HTTP Server)
- Server root হিসেবে `WEB_ADMIN` ফোল্ডার সিলেক্ট করুন এবং পোর্ট `8080` দিন।
- Chrome-এ ব্রাউজ করুন `http://localhost:8080`।

---

## ২. GitHub Pages-এ পাবলিশ করার নিয়ম (যেকোনো জায়গা থেকে চালাতে)

1. GitHub-এ একটি নতুন রিপোজিটরি বানান (যেমন `shieldsync-admin`)।
2. `WEB_ADMIN` ফোল্ডারের ভেতরের **সব ফাইল** (`index.html`, `styles.css`, `app.js`, `README.md`) ওই রিপোজিটরিতে আপলোড করুন।
3. **Settings → Pages → Source: `Deploy from a branch` → `main / (root)`** সেভ করুন।
4. কয়েক সেকেন্ড পরে আপনি একটি URL পাবেন: `https://<your-username>.github.io/shieldsync-admin/`
5. **একবার সেটআপ (খুবই গুরুত্বপূর্ণ):**
   - [Firebase Console](https://console.firebase.google.com/project/gen-lang-client-0299978172/authentication/settings)-এ যান।
   - **Authentication → Settings → Authorized domains** → **Add domain** চাপুন।
   - আপনার ডোমেইন `<your-username>.github.io` যোগ করে Save দিন।
   - এরপর থেকে Chrome-এ ওই ওয়েবসাইটে সবসময় Google Sign-In ও অ্যাডমিন প্যানেল স্থায়ীভাবে কাজ করবে।
