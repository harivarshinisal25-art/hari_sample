const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Ensure directories exist
const dataDir = path.join(__dirname, 'data');
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

// Initialize Database
const dbPath = path.join(dataDir, 'gamestore.db');
const db = new DatabaseSync(dbPath);

// Enable WAL mode for better concurrency & durability
db.exec('PRAGMA journal_mode = WAL;');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS admin_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL
  );

  CREATE TABLE IF NOT EXISTS game1_dialogues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    movie_name TEXT NOT NULL,
    dialogue1_hard TEXT NOT NULL,
    dialogue2_medium TEXT NOT NULL,
    dialogue3_easy TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS game2_lyrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    song_name TEXT NOT NULL,
    movie_name TEXT,
    original_lyrics TEXT NOT NULL,
    blanked_lyrics TEXT NOT NULL,
    blank_words TEXT NOT NULL,
    music_source_type TEXT NOT NULL,
    music_source_url TEXT,
    original_filename TEXT,
    start_seconds REAL DEFAULT 0,
    end_seconds REAL,
    timer_seconds INTEGER DEFAULT 30,
    dare_text TEXT DEFAULT 'Apply flour on the face',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS game3_mismatch (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    dialogue TEXT NOT NULL,
    movie_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS game4_alphabet (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    alphabet TEXT NOT NULL,
    category TEXT NOT NULL,
    person_name TEXT NOT NULL,
    valid_movies TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Password hashing helpers
function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
}

// Check or seed default admin password
const authRow = db.prepare('SELECT * FROM admin_auth WHERE id = 1').get();
if (!authRow) {
  const defaultSalt = crypto.randomBytes(16).toString('hex');
  const defaultHash = hashPassword('admin123', defaultSalt);
  db.prepare('INSERT INTO admin_auth (id, salt, password_hash) VALUES (1, ?, ?)').run(defaultSalt, defaultHash);
  console.log('✓ Admin account initialized with default password: admin123');
}

// Auth Middleware
function requireAdmin(req, res, next) {
  const authHeader = req.headers['authorization'] || req.headers['x-admin-token'];
  let token = authHeader;
  if (token && token.startsWith('Bearer ')) {
    token = token.slice(7);
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const session = db.prepare('SELECT * FROM admin_sessions WHERE token = ?').get(token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid session' });
  }

  if (new Date(session.expires_at) < new Date()) {
    db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(token);
    return res.status(401).json({ error: 'Session expired' });
  }

  req.adminToken = token;
  next();
}

// File upload setup with Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowedExts = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.webm'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files (MP3, WAV, M4A, AAC, OGG, WEBM) are supported'));
    }
  }
});

// Helper for word shuffling (Fisher-Yates)
function shuffleWords(text) {
  if (!text) return [];
  // Split on whitespace while preserving non-empty words
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  if (words.length <= 1) return [...words];

  const shuffled = [...words];
  for (let attempt = 0; attempt < 5; attempt++) {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    // Check if it's different from original order
    let isDifferent = false;
    for (let k = 0; k < words.length; k++) {
      if (shuffled[k] !== words[k]) {
        isDifferent = true;
        break;
      }
    }
    if (isDifferent) break;
  }
  return shuffled;
}

// ==================== AUTH ROUTES ====================

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }

  const auth = db.prepare('SELECT * FROM admin_auth WHERE id = 1').get();
  if (!auth) {
    return res.status(500).json({ error: 'Authentication not initialized' });
  }

  const hash = hashPassword(password, auth.salt);
  if (hash !== auth.password_hash) {
    return res.status(401).json({ error: 'Incorrect password' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

  db.prepare('INSERT INTO admin_sessions (token, expires_at) VALUES (?, ?)').run(token, expiresAt);
  res.json({ success: true, token });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM admin_sessions WHERE token = ?').run(req.adminToken);
  res.json({ success: true });
});

app.get('/api/admin/verify', requireAdmin, (req, res) => {
  res.json({ authenticated: true });
});

app.post('/api/admin/change-password', requireAdmin, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both current and new passwords are required' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters' });
  }

  const auth = db.prepare('SELECT * FROM admin_auth WHERE id = 1').get();
  const currentHash = hashPassword(currentPassword, auth.salt);
  if (currentHash !== auth.password_hash) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  const newSalt = crypto.randomBytes(16).toString('hex');
  const newHash = hashPassword(newPassword, newSalt);
  db.prepare('UPDATE admin_auth SET salt = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1')
    .run(newSalt, newHash);

  res.json({ success: true, message: 'Password updated successfully' });
});

// Audio upload endpoint
app.post('/api/admin/upload-audio', requireAdmin, upload.single('audio'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No audio file uploaded' });
  }
  const relativeUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    fileUrl: relativeUrl,
    originalName: req.file.originalname,
    size: req.file.size
  });
});

// ==================== PUBLIC GAME ROUTES ====================
// Answers are strictly hidden until reveal is requested!

// Game 1: Guess the Movie from Dialogues
app.get('/api/games/1/items', (req, res) => {
  const rows = db.prepare('SELECT id, dialogue1_hard, dialogue2_medium, dialogue3_easy FROM game1_dialogues ORDER BY id ASC').all();
  res.json(rows);
});

app.get('/api/games/1/reveal/:id', (req, res) => {
  const row = db.prepare('SELECT movie_name FROM game1_dialogues WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Challenge not found' });
  res.json({ movie_name: row.movie_name });
});

// Game 2: Guess the Missing Lyrics - Flour Face Dare
app.get('/api/games/2/items', (req, res) => {
  const rows = db.prepare(`
    SELECT id, song_name, movie_name, blanked_lyrics, music_source_type, 
           music_source_url, start_seconds, end_seconds, timer_seconds, dare_text 
    FROM game2_lyrics ORDER BY id ASC
  `).all();
  res.json(rows);
});

app.get('/api/games/2/reveal/:id', (req, res) => {
  const row = db.prepare('SELECT original_lyrics, blank_words FROM game2_lyrics WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Challenge not found' });
  let blankWords = [];
  try {
    blankWords = JSON.parse(row.blank_words || '[]');
  } catch (e) {
    blankWords = [];
  }
  res.json({ original_lyrics: row.original_lyrics, blank_words: blankWords });
});

// Game 3: Mismatch the Dialogue
app.get('/api/games/3/items', (req, res) => {
  const rows = db.prepare('SELECT id, dialogue FROM game3_mismatch ORDER BY id ASC').all();
  // Return only shuffled words - original dialogue & movie name strictly hidden!
  const items = rows.map(r => ({
    id: r.id,
    shuffled_words: shuffleWords(r.dialogue)
  }));
  res.json(items);
});

app.get('/api/games/3/reveal/:id', (req, res) => {
  const row = db.prepare('SELECT dialogue, movie_name FROM game3_mismatch WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Challenge not found' });
  res.json({ dialogue: row.dialogue, movie_name: row.movie_name || '' });
});

// Game 4: Alphabet and Actor Movie Challenge
app.get('/api/games/4/items', (req, res) => {
  const rows = db.prepare('SELECT id, alphabet, category, person_name FROM game4_alphabet ORDER BY id ASC').all();
  res.json(rows);
});

app.get('/api/games/4/reveal/:id', (req, res) => {
  const row = db.prepare('SELECT valid_movies FROM game4_alphabet WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Challenge not found' });
  res.json({ valid_movies: row.valid_movies });
});

// Overview stats (count of challenges per game)
app.get('/api/games/overview', (req, res) => {
  const g1 = db.prepare('SELECT COUNT(*) as count FROM game1_dialogues').get().count;
  const g2 = db.prepare('SELECT COUNT(*) as count FROM game2_lyrics').get().count;
  const g3 = db.prepare('SELECT COUNT(*) as count FROM game3_mismatch').get().count;
  const g4 = db.prepare('SELECT COUNT(*) as count FROM game4_alphabet').get().count;
  res.json({ game1: g1, game2: g2, game3: g3, game4: g4 });
});

// ==================== ADMIN CRUD ROUTES ====================

// --- Game 1 Admin ---
app.get('/api/admin/games/1', requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM game1_dialogues ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/admin/games/1', requireAdmin, (req, res) => {
  const { movie_name, dialogue1_hard, dialogue2_medium, dialogue3_easy } = req.body;
  if (!movie_name || !dialogue1_hard || !dialogue2_medium || !dialogue3_easy) {
    return res.status(400).json({ error: 'Movie name and all 3 dialogues are required' });
  }

  const result = db.prepare(`
    INSERT INTO game1_dialogues (movie_name, dialogue1_hard, dialogue2_medium, dialogue3_easy)
    VALUES (?, ?, ?, ?)
  `).run(movie_name.trim(), dialogue1_hard.trim(), dialogue2_medium.trim(), dialogue3_easy.trim());

  res.json({ success: true, id: result.lastInsertRowid });
});

app.put('/api/admin/games/1/:id', requireAdmin, (req, res) => {
  const { movie_name, dialogue1_hard, dialogue2_medium, dialogue3_easy } = req.body;
  if (!movie_name || !dialogue1_hard || !dialogue2_medium || !dialogue3_easy) {
    return res.status(400).json({ error: 'Movie name and all 3 dialogues are required' });
  }

  db.prepare(`
    UPDATE game1_dialogues 
    SET movie_name = ?, dialogue1_hard = ?, dialogue2_medium = ?, dialogue3_easy = ?
    WHERE id = ?
  `).run(movie_name.trim(), dialogue1_hard.trim(), dialogue2_medium.trim(), dialogue3_easy.trim(), req.params.id);

  res.json({ success: true });
});

app.delete('/api/admin/games/1/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM game1_dialogues WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- Game 2 Admin ---
app.get('/api/admin/games/2', requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM game2_lyrics ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/admin/games/2', requireAdmin, (req, res) => {
  const {
    song_name,
    movie_name,
    original_lyrics,
    blanked_lyrics,
    blank_words,
    music_source_type,
    music_source_url,
    original_filename,
    start_seconds,
    end_seconds,
    timer_seconds,
    dare_text
  } = req.body;

  if (!song_name || !original_lyrics || !blanked_lyrics) {
    return res.status(400).json({ error: 'Song name, original lyrics and blanked lyrics are required' });
  }

  const result = db.prepare(`
    INSERT INTO game2_lyrics (
      song_name, movie_name, original_lyrics, blanked_lyrics, blank_words,
      music_source_type, music_source_url, original_filename,
      start_seconds, end_seconds, timer_seconds, dare_text
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    song_name.trim(),
    (movie_name || '').trim(),
    original_lyrics.trim(),
    blanked_lyrics.trim(),
    typeof blank_words === 'string' ? blank_words : JSON.stringify(blank_words || []),
    music_source_type || 'upload',
    music_source_url || '',
    original_filename || '',
    Number(start_seconds) || 0,
    end_seconds !== null && end_seconds !== undefined && end_seconds !== '' ? Number(end_seconds) : null,
    [30, 35, 40].includes(Number(timer_seconds)) ? Number(timer_seconds) : 30,
    dare_text || 'Apply flour on the face'
  );

  res.json({ success: true, id: result.lastInsertRowid });
});

app.put('/api/admin/games/2/:id', requireAdmin, (req, res) => {
  const {
    song_name,
    movie_name,
    original_lyrics,
    blanked_lyrics,
    blank_words,
    music_source_type,
    music_source_url,
    original_filename,
    start_seconds,
    end_seconds,
    timer_seconds,
    dare_text
  } = req.body;

  if (!song_name || !original_lyrics || !blanked_lyrics) {
    return res.status(400).json({ error: 'Song name, original lyrics and blanked lyrics are required' });
  }

  db.prepare(`
    UPDATE game2_lyrics SET
      song_name = ?, movie_name = ?, original_lyrics = ?, blanked_lyrics = ?, blank_words = ?,
      music_source_type = ?, music_source_url = ?, original_filename = ?,
      start_seconds = ?, end_seconds = ?, timer_seconds = ?, dare_text = ?
    WHERE id = ?
  `).run(
    song_name.trim(),
    (movie_name || '').trim(),
    original_lyrics.trim(),
    blanked_lyrics.trim(),
    typeof blank_words === 'string' ? blank_words : JSON.stringify(blank_words || []),
    music_source_type || 'upload',
    music_source_url || '',
    original_filename || '',
    Number(start_seconds) || 0,
    end_seconds !== null && end_seconds !== undefined && end_seconds !== '' ? Number(end_seconds) : null,
    [30, 35, 40].includes(Number(timer_seconds)) ? Number(timer_seconds) : 30,
    dare_text || 'Apply flour on the face',
    req.params.id
  );

  res.json({ success: true });
});

app.delete('/api/admin/games/2/:id', requireAdmin, (req, res) => {
  // Check if file should be cleaned up
  const row = db.prepare('SELECT music_source_type, music_source_url FROM game2_lyrics WHERE id = ?').get(req.params.id);
  if (row && row.music_source_type === 'upload' && row.music_source_url && row.music_source_url.startsWith('/uploads/')) {
    const filePath = path.join(__dirname, row.music_source_url);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
    }
  }
  db.prepare('DELETE FROM game2_lyrics WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- Game 3 Admin ---
app.get('/api/admin/games/3', requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM game3_mismatch ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/admin/games/3', requireAdmin, (req, res) => {
  const { dialogue, movie_name } = req.body;
  if (!dialogue) {
    return res.status(400).json({ error: 'Dialogue is required' });
  }

  const result = db.prepare(`
    INSERT INTO game3_mismatch (dialogue, movie_name)
    VALUES (?, ?)
  `).run(dialogue.trim(), (movie_name || '').trim());

  res.json({ success: true, id: result.lastInsertRowid });
});

app.put('/api/admin/games/3/:id', requireAdmin, (req, res) => {
  const { dialogue, movie_name } = req.body;
  if (!dialogue) {
    return res.status(400).json({ error: 'Dialogue is required' });
  }

  db.prepare(`
    UPDATE game3_mismatch SET dialogue = ?, movie_name = ? WHERE id = ?
  `).run(dialogue.trim(), (movie_name || '').trim(), req.params.id);

  res.json({ success: true });
});

app.delete('/api/admin/games/3/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM game3_mismatch WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// --- Game 4 Admin ---
app.get('/api/admin/games/4', requireAdmin, (req, res) => {
  const rows = db.prepare('SELECT * FROM game4_alphabet ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/admin/games/4', requireAdmin, (req, res) => {
  const { alphabet, category, person_name, valid_movies } = req.body;
  if (!alphabet || !category || !person_name || !valid_movies) {
    return res.status(400).json({ error: 'Alphabet, category, person name, and valid movies are required' });
  }

  const cleanAlphabet = alphabet.trim().toUpperCase().charAt(0);
  const result = db.prepare(`
    INSERT INTO game4_alphabet (alphabet, category, person_name, valid_movies)
    VALUES (?, ?, ?, ?)
  `).run(cleanAlphabet, category.trim(), person_name.trim(), valid_movies.trim());

  res.json({ success: true, id: result.lastInsertRowid });
});

app.put('/api/admin/games/4/:id', requireAdmin, (req, res) => {
  const { alphabet, category, person_name, valid_movies } = req.body;
  if (!alphabet || !category || !person_name || !valid_movies) {
    return res.status(400).json({ error: 'Alphabet, category, person name, and valid movies are required' });
  }

  const cleanAlphabet = alphabet.trim().toUpperCase().charAt(0);
  db.prepare(`
    UPDATE game4_alphabet SET alphabet = ?, category = ?, person_name = ?, valid_movies = ?
    WHERE id = ?
  `).run(cleanAlphabet, category.trim(), person_name.trim(), valid_movies.trim(), req.params.id);

  res.json({ success: true });
});

app.delete('/api/admin/games/4/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM game4_alphabet WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ==================== BACKUP & RESTORE ====================

app.get('/api/admin/export', requireAdmin, (req, res) => {
  const g1 = db.prepare('SELECT * FROM game1_dialogues').all();
  const g2 = db.prepare('SELECT * FROM game2_lyrics').all();
  const g3 = db.prepare('SELECT * FROM game3_mismatch').all();
  const g4 = db.prepare('SELECT * FROM game4_alphabet').all();

  res.json({
    version: '1.0',
    export_date: new Date().toISOString(),
    game1_dialogues: g1,
    game2_lyrics: g2,
    game3_mismatch: g3,
    game4_alphabet: g4
  });
});

app.post('/api/admin/import', requireAdmin, (req, res) => {
  const { game1_dialogues, game2_lyrics, game3_mismatch, game4_alphabet, mode } = req.body;

  // mode: 'merge' or 'replace'
  const isReplace = mode === 'replace';

  if (isReplace) {
    db.exec(`
      DELETE FROM game1_dialogues;
      DELETE FROM game2_lyrics;
      DELETE FROM game3_mismatch;
      DELETE FROM game4_alphabet;
    `);
  }

  let importedCount = 0;

  if (Array.isArray(game1_dialogues)) {
    const insert = db.prepare(`
      INSERT INTO game1_dialogues (movie_name, dialogue1_hard, dialogue2_medium, dialogue3_easy)
      VALUES (?, ?, ?, ?)
    `);
    for (const item of game1_dialogues) {
      if (item.movie_name && item.dialogue1_hard && item.dialogue2_medium && item.dialogue3_easy) {
        insert.run(item.movie_name, item.dialogue1_hard, item.dialogue2_medium, item.dialogue3_easy);
        importedCount++;
      }
    }
  }

  if (Array.isArray(game2_lyrics)) {
    const insert = db.prepare(`
      INSERT INTO game2_lyrics (
        song_name, movie_name, original_lyrics, blanked_lyrics, blank_words,
        music_source_type, music_source_url, original_filename,
        start_seconds, end_seconds, timer_seconds, dare_text
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of game2_lyrics) {
      if (item.song_name && item.original_lyrics && item.blanked_lyrics) {
        insert.run(
          item.song_name,
          item.movie_name || '',
          item.original_lyrics,
          item.blanked_lyrics,
          typeof item.blank_words === 'string' ? item.blank_words : JSON.stringify(item.blank_words || []),
          item.music_source_type || 'upload',
          item.music_source_url || '',
          item.original_filename || '',
          Number(item.start_seconds) || 0,
          item.end_seconds !== null && item.end_seconds !== undefined ? Number(item.end_seconds) : null,
          Number(item.timer_seconds) || 30,
          item.dare_text || 'Apply flour on the face'
        );
        importedCount++;
      }
    }
  }

  if (Array.isArray(game3_mismatch)) {
    const insert = db.prepare('INSERT INTO game3_mismatch (dialogue, movie_name) VALUES (?, ?)');
    for (const item of game3_mismatch) {
      if (item.dialogue) {
        insert.run(item.dialogue, item.movie_name || '');
        importedCount++;
      }
    }
  }

  if (Array.isArray(game4_alphabet)) {
    const insert = db.prepare('INSERT INTO game4_alphabet (alphabet, category, person_name, valid_movies) VALUES (?, ?, ?, ?)');
    for (const item of game4_alphabet) {
      if (item.alphabet && item.category && item.person_name && item.valid_movies) {
        insert.run(item.alphabet.toUpperCase().charAt(0), item.category, item.person_name, item.valid_movies);
        importedCount++;
      }
    }
  }

  res.json({ success: true, importedCount });
});

// Fallback for SPA routing if needed
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  if (req.path === '/admin') {
    return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`🎬 Fun Night Server running on http://localhost:${PORT}`);
});
