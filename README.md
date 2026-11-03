# 🎬 FUN NIGHT – 4 TAMIL MOVIE & SONG GAMES

A complete, responsive web application for hosting Tamil Movie & Song game nights with 4 interactive games, host controls, real-time scoreboard, audio playback, answer hiding, and a secure Admin Panel.

---

## 🚀 Quick Start

### 1. Install & Run
```bash
npm install
npm start
```

### 2. Access the Application
- **Player & Host Arena:** Open [http://localhost:3000](http://localhost:3000)
- **Admin Panel:** Open [http://localhost:3000/admin](http://localhost:3000/admin) (or click **"⚙️ Admin Panel"** in the top bar)

### 3. Default Admin Login
- **Password:** `admin123`
- *(You can change this password at any time inside the Admin Settings tab)*

---

## 🎮 The 4 Games

### 💬 Game 1: Guess the Movie from Dialogues
- **Admin Configuration:** Enter Movie Name (correct answer), Dialogue 1 (Hard), Dialogue 2 (Medium), and Dialogue 3 (Easy).
- **Gameplay:**
  1. Clue 1 (Hard) displays with a 60-second countdown.
  2. Clue 2 (Medium) automatically unlocks and displays for 30 seconds.
  3. Clue 3 (Easy) automatically unlocks and displays for 10 seconds.
  4. After 10 seconds expire, the correct movie name automatically pops up in a reveal modal.
  5. The host can also click **"Reveal Movie Name"** at any moment if a team guesses early.
  6. Dialogues are displayed strictly in the admin-entered order. The movie name remains hidden until reveal.

### 🎵 Game 2: Guess the Missing Lyrics – Flour Face Dare
- **Admin Configuration:** Song name, Movie name (optional), Original lyrics, Blanked words, Music source (Uploaded audio file or YouTube URL), Start & End timestamps, Timer (30s, 35s, or 40s), Dare text ("Apply flour on the face").
- **Interactive Blank Selector:** In the Admin Panel, simply paste the lyrics and click any word to instantly turn it into a blank!
- **Gameplay:**
  1. Displays the song name and blanked lyrics (`[ __________ ]`).
  2. Host clicks **"Start Round & Music"** to start the countdown and audio clip.
  3. Supports official YouTube IFrame Player (with start/end timestamps) or uploaded MP3/WAV/M4A audio files.
  4. Music automatically stops when the timer hits zero or host clicks **"Stop Music"**.
  5. Host clicks **"Reveal Original Lyrics"** to reveal the full lyrics with highlighted missing words.
  6. If a team fails to guess or answers incorrectly, the host clicks **"FLOUR FACE DARE!"** to trigger the dramatic dare alert!

### 🔀 Game 3: Mismatch the Dialogue
- **Admin Configuration:** Original Tamil movie dialogue and associated movie name (optional).
- **Gameplay:**
  1. The game splits the exact admin-entered dialogue into words and shuffles their order using Fisher-Yates algorithm.
  2. Every original word is used exactly once — no words added, removed, or modified.
  3. Displays large scrambled word chips to players.
  4. Players must orally identify and say the original Tamil dialogue.
  5. Host operates the countdown timer (45s) and can reshuffle the word chips.
  6. Host clicks **"Reveal Original Dialogue"** to verify the answer.

### 🔤 Game 4: Alphabet and Actor Movie Challenge
- **Admin Configuration:** Alphabet (A–Z), Category (Hero / Heroine / Director), Person's Name, and valid matching movie names.
- **Gameplay:**
  1. Displays a prominent glowing Alphabet Letter tile (e.g. `B`, `K`, `S`).
  2. Displays the Category tag and Person's Name (e.g. `Hero: Rajinikanth` or `Director: Mani Ratnam`).
  3. Host starts the countdown timer (30s).
  4. Players orally name a Tamil movie starting with the displayed letter and matching the person.
  5. Host verifies the oral answer and clicks **"Reveal Accepted Movies"** to display the verified movie list.

---

## 🛠️ Features & Controls

- **Zero Invented Content:** Never invents or generates mock Tamil content. Only admin-entered content is used.
- **Answer Hiding Guarantee:** Answers are strictly masked on all public endpoints and only returned when requested via reveal action.
- **Permanent SQLite Storage:** All challenges and settings are permanently saved to `./data/gamestore.db` (using Node.js built-in `node:sqlite`).
- **Team Scoreboard:** Team 1 and Team 2 scores with editable team names, quick point buttons (`+10`, `+5`, `-5`, `-10`), and custom score editing. Persistent across all games and page refreshes.
- **Synthesized Audio Effects:** High-quality timer ticks, timeout buzzers, correct answer chimes, and dare alerts powered by the Web Audio API without needing external sound files.
- **Fullscreen Display:** One-click toggle for TV, projector, or laptop displays.
- **Non-Repeating Challenges:** Tracks played challenges in the session so questions do not repeat until all active challenges have been used.
- **Backup & Restore:** Full JSON export and import for transferring and saving question banks.
