# EMPLOYABILITY SKILLS CHALLENGE 2026

> *"Test Your Skills. Challenge Your Friends. Get Placement Ready."*

A Kahoot-style interactive, mobile-friendly, gamified quiz platform built with **React + Vite + Firebase Realtime Database** for final-year engineering students preparing for campus placements.

---

## Key Features

- **Modern Kahoot-Inspired UI:** Deep navy/purple theme, vibrant purple/blue/green/yellow/red accents, geometric answer cards, floating shapes, animated countdown rings, confetti, and optional Web Audio sound effects.
- **Exact 10-Question Employability Bank:** Unmodified placement scenarios covering ATS resumes, STAR interviews, group discussions, email etiquette, problem-solving, teamwork, networking, and adaptability.
- **Accurate Scoring & Classification:**
  - `Correct Answer Points = 500 + (Remaining Time / 20) × 500` (500–1,000 pts)
  - Incorrect / Unanswered = `0` pts | Maximum Total = `10,000` pts
  - Performance Tiers: *Employability Champion* (90–100%), *Placement Ready* (75–89%), *Progressing Well* (60–74%), *Needs Improvement* (40–59%), *More Practice Required* (<40%).
- **Duplicate Prevention:** Blocks duplicate official leaderboard entries by Enrollment Number. (Students may still do an unranked practice replay.)
- **Top 10 Leaderboard:** Podium highlight for top 3, ranked by (1) highest total score, (2) highest accuracy, (3) lowest average response time.
- **Two Modes:**
  - **Mode 1 — Practice Mode:** Works immediately out of the box using browser `localStorage`.
  - **Mode 2 — Live Classroom Mode:** Faculty generates a 6-digit Game PIN + scannable QR code; students join from smartphones via Firebase Realtime Database with synchronized 20-second timers and live leaderboards after every question.
- **Protected Administrator Dashboard:** Server-side environment-variable password authentication (`/api/admin/login` using `ADMIN_PASSWORD` in `.env` — never exposed in frontend code), branch & question analytics, student drill-down modal, **Excel (.xlsx)** & **CSV** export, and leaderboard reset.

---

## 1. How to Run Locally

```bash
# Install dependencies (first time only)
npm install

# Start development server (accessible from desktop & classroom Wi-Fi smartphones)
npm run dev
```

For production preview:

```bash
npm run build
npm run preview
```

Open `http://localhost:5173` (dev) or `http://localhost:4173` (preview).

### Admin Login Password
Set `ADMIN_PASSWORD` in `.env` (never prefix with `VITE_`). See `.env.example` for the template. Restart the server after changing `.env`.

---

## 2. How to Access from Smartphones (Same Classroom Wi-Fi)

1. Start the app with `npm run dev` (it already runs with `--host`).
2. Look for the **Network** URL in the terminal (e.g., `http://192.168.1.42:5173`).
3. Make sure your laptop and students' phones are on the **same Wi-Fi network** (or mobile hotspot).
4. Share the Network URL—or in Live Classroom Mode, project the auto-generated **QR code**!
5. Note: If Windows Firewall blocks access, allow Node.js on Private networks.

---

## 3. How to Configure Firebase (Live Classroom Mode)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Add a **Web App** and copy the config values.
3. Enable **Realtime Database** (choose your nearest region) and deploy `database.rules.json`:
   - Either paste the contents of `database.rules.json` in **Realtime Database → Rules**, OR run `firebase deploy --only database`.
4. Enable **Authentication** sign-in providers:
   - **Anonymous** (for students joining via PIN).
   - **Email/Password** (create a faculty admin user account in Authentication → Users).
5. Copy the faculty user's **UID** and add this node in Realtime Database:
   ```json
   {
     "admins": {
       "<FACULTY_ADMIN_UID>": true
     }
   }
   ```
6. Paste your Web App keys into `.env`:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_DATABASE_URL=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   ```
7. Restart the dev/preview server. The **Live Join** indicator in the navbar will turn green!

> **Security:** `database.rules.json` prevents students from reading `revealedAnswer` or other students' answers before the host closes and reveals the question.

---

## 4. How to Start a Live Classroom Quiz

1. Click **Admin** in the top bar and sign in using your server `ADMIN_PASSWORD`.
2. Click **Host Live Quiz**.
3. Sign in with your Firebase Faculty Admin Email & Password.
4. Click **Generate Game PIN & Open Lobby** and project the screen.
5. Students scan the **QR code** or visit the URL, enter the 6-digit PIN + registration details, and appear live in the lobby.
6. Click **Start Question 1** — everyone receives the question simultaneously with a synchronized 20-second timer.
7. After the timer ends (or when you click **Reveal Answer Now**), the correct answer and choice distribution appear.
8. Click **Show Leaderboard**, then advance to the next question until Question 10 concludes with the Final Podium and Excel/CSV export!

---

## 5. How to Access & Download Student Results

1. Click **Admin** in the navbar and enter your `ADMIN_PASSWORD`.
2. View KPIs, **Branch-Wise Participation**, **Question-Wise Accuracy**, and searchable **Individual Student Performance** (click **View** on any row for Q1–Q10 breakdown).
3. Click **Excel (.xlsx)** for a two-sheet workbook (*Student Results* + *Question Accuracy*) or **CSV** for Excel-compatible spreadsheet import.
4. Click **Reset** to clear local Practice Mode results before starting a new competition round.

---

## 6. How to Deploy Online

### Option A: Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select dist as public directory
npm run build
firebase deploy
```
*(Note: for static hosts like Firebase Hosting, Netlify, or Vercel, configure a serverless function for `/api/admin/login` using `ADMIN_PASSWORD` environment secret if you need the local Practice Mode Admin Dashboard online. Live Classroom Mode authentication uses Firebase Auth natively and works securely on static hosting.)*

### Option C: GitHub Pages (Included Workflow)
This repository includes [.github/workflows/deploy.yml](.github/workflows/deploy.yml) which automatically builds and deploys to GitHub Pages whenever you push to `main`:
1. Open **Repository → Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. *(Optional for Live Classroom Mode)* Under **Settings → Secrets and variables → Actions**, add your `VITE_FIREBASE_*` keys as repository secrets.
4. Once the workflow finishes, the app is live at `https://alokkjosh.github.io/EmployabilityQuiz1/`.

### Option B: Vercel / Netlify
1. Push this project to GitHub.
2. Import into Vercel or Netlify.
3. Build command: `npm run build` | Output directory: `dist`.
4. Add your `VITE_FIREBASE_*` environment variables in the dashboard settings.
