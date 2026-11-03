// FUN NIGHT: 4 TAMIL MOVIE & SONG GAMES - GAME ENGINE

// Web Audio API Synthesizer for high quality sound effects (no external files needed)
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
  }

  play(type) {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      if (type === 'tick') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'timeout') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.linearRampToValueAtTime(150, now + 0.4);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'correct') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'dare') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(120, now + 0.6);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      } else if (type === 'stage') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      }
    } catch (e) {
      console.warn('Audio FX error:', e);
    }
  }
}

// Global App State & Scoreboard
const app = {
  currentGame: 1,
  sound: new SoundFX(),
  scores: {
    team1: 0,
    team2: 0,
    team1Name: 'Team 1',
    team2Name: 'Team 2'
  },

  init() {
    this.loadScores();
    this.switchGame(1);
  },

  loadScores() {
    const saved = localStorage.getItem('fun_night_scores');
    if (saved) {
      try {
        this.scores = Object.assign(this.scores, JSON.parse(saved));
      } catch (e) {}
    }
    document.getElementById('team-1-name').value = this.scores.team1Name;
    document.getElementById('team-2-name').value = this.scores.team2Name;
    this.renderScores();
  },

  saveScores() {
    localStorage.setItem('fun_night_scores', JSON.stringify(this.scores));
  },

  saveTeamNames() {
    this.scores.team1Name = document.getElementById('team-1-name').value.trim() || 'Team 1';
    this.scores.team2Name = document.getElementById('team-2-name').value.trim() || 'Team 2';
    this.saveScores();
  },

  adjustScore(team, delta) {
    if (team === 1) {
      this.scores.team1 += delta;
      if (this.scores.team1 < 0) this.scores.team1 = 0;
    } else {
      this.scores.team2 += delta;
      if (this.scores.team2 < 0) this.scores.team2 = 0;
    }
    if (delta > 0) this.sound.play('correct');
    this.renderScores();
    this.saveScores();
  },

  promptEditScore(team) {
    const current = team === 1 ? this.scores.team1 : this.scores.team2;
    const name = team === 1 ? this.scores.team1Name : this.scores.team2Name;
    const val = prompt(`Enter custom score for ${name}:`, current);
    if (val !== null && !isNaN(parseInt(val))) {
      if (team === 1) this.scores.team1 = Math.max(0, parseInt(val));
      else this.scores.team2 = Math.max(0, parseInt(val));
      this.renderScores();
      this.saveScores();
    }
  },

  resetScores() {
    if (confirm('Are you sure you want to reset all team scores to 0?')) {
      this.scores.team1 = 0;
      this.scores.team2 = 0;
      this.renderScores();
      this.saveScores();
    }
  },

  renderScores() {
    document.getElementById('team-1-score').textContent = this.scores.team1;
    document.getElementById('team-2-score').textContent = this.scores.team2;
  },

  awardPointsAndClose(team, points) {
    this.adjustScore(team, points);
    this.closeModal('modal-reveal');
  },

  switchGame(gameNum) {
    // Stop any ongoing timers or audio across games
    game1.stopTimer();
    game2.stopRound();
    game3.stopTimer();
    game4.stopTimer();

    this.currentGame = gameNum;

    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach((btn, idx) => {
      btn.classList.toggle('active', idx + 1 === gameNum);
    });

    // Update active view
    document.querySelectorAll('.game-view').forEach((view, idx) => {
      view.classList.toggle('active', idx + 1 === gameNum);
    });

    // Load game data
    if (gameNum === 1) game1.load();
    else if (gameNum === 2) game2.load();
    else if (gameNum === 3) game3.load();
    else if (gameNum === 4) game4.load();
  },

  toggleSound() {
    this.sound.enabled = !this.sound.enabled;
    const btn = document.getElementById('btn-sound');
    btn.textContent = this.sound.enabled ? '🔊' : '🔇';
    btn.title = this.sound.enabled ? 'Sound FX: ON' : 'Sound FX: OFF';
  },

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        alert(`Error enabling fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  },

  openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  }
};

// =========================================================================
// GAME 1: GUESS THE MOVIE FROM DIALOGUES
// 60s (Hard) -> 30s (Medium) -> 10s (Easy) -> Reveal Popup
// =========================================================================
const game1 = {
  items: [],
  currentIndex: 0,
  stage: 1, // 1: Hard (60s), 2: Medium (30s), 3: Easy (10s)
  timer: null,
  timeRemaining: 60,
  isRunning: false,
  playedIds: [],

  async load() {
    try {
      const res = await fetch('/api/games/1/items');
      this.items = await res.json();
      this.playedIds = JSON.parse(sessionStorage.getItem('g1_played') || '[]');

      if (!this.items || this.items.length === 0) {
        document.getElementById('g1-empty').style.display = 'flex';
        document.getElementById('g1-active-container').style.display = 'none';
        document.getElementById('g1-counter').textContent = 'Challenge: 0 / 0';
        return;
      }

      document.getElementById('g1-empty').style.display = 'none';
      document.getElementById('g1-active-container').style.display = 'flex';

      // Pick next unplayed challenge
      this.selectNextUnplayed();
    } catch (e) {
      console.error('Failed to load Game 1 items', e);
    }
  },

  selectNextUnplayed() {
    let unplayedIdx = this.items.findIndex(item => !this.playedIds.includes(item.id));
    if (unplayedIdx === -1) {
      // All items played in this session!
      if (confirm('All Dialogue challenges completed! Would you like to reset the queue and play again?')) {
        this.playedIds = [];
        sessionStorage.setItem('g1_played', JSON.stringify([]));
        unplayedIdx = 0;
      } else {
        unplayedIdx = 0;
      }
    }

    this.currentIndex = unplayedIdx;
    this.setupChallenge(this.items[this.currentIndex]);
  },

  setupChallenge(item) {
    this.stopTimer();
    this.stage = 1;
    this.timeRemaining = 60;
    this.isRunning = false;

    // Update Counter
    document.getElementById('g1-counter').textContent = `Challenge: ${this.currentIndex + 1} / ${this.items.length}`;

    // Clue 1: Hard (visible)
    const card1 = document.getElementById('g1-card-1');
    const text1 = document.getElementById('g1-text-1');
    card1.className = 'clue-card active';
    text1.textContent = item.dialogue1_hard;

    // Clue 2: Medium (locked)
    const card2 = document.getElementById('g1-card-2');
    const text2 = document.getElementById('g1-text-2');
    card2.className = 'clue-card locked';
    text2.textContent = '🔒 Locked until Clue 1 expires (30s)';

    // Clue 3: Easy (locked)
    const card3 = document.getElementById('g1-card-3');
    const text3 = document.getElementById('g1-text-3');
    card3.className = 'clue-card locked';
    text3.textContent = '🔒 Locked until Clue 2 expires (10s)';

    // Reset timer visuals
    this.updateTimerDisplay(60, 60);
    document.getElementById('g1-btn-start').textContent = '▶ Start Clue 1 (60s)';
  },

  toggleTimer() {
    if (this.isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  },

  startTimer() {
    this.isRunning = true;
    const btn = document.getElementById('g1-btn-start');
    btn.textContent = `⏸ Pause Clue ${this.stage}`;

    this.timer = setInterval(() => {
      this.timeRemaining--;
      const maxTime = this.stage === 1 ? 60 : (this.stage === 2 ? 30 : 10);
      this.updateTimerDisplay(this.timeRemaining, maxTime);

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        app.sound.play('tick');
      }

      if (this.timeRemaining <= 0) {
        this.onStageTimeout();
      }
    }, 1000);
  },

  pauseTimer() {
    this.isRunning = false;
    clearInterval(this.timer);
    document.getElementById('g1-btn-start').textContent = `▶ Resume Clue ${this.stage}`;
  },

  stopTimer() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  resetCurrentStageTimer() {
    this.stopTimer();
    const maxTime = this.stage === 1 ? 60 : (this.stage === 2 ? 30 : 10);
    this.timeRemaining = maxTime;
    this.updateTimerDisplay(maxTime, maxTime);
    document.getElementById('g1-btn-start').textContent = `▶ Start Clue ${this.stage} (${maxTime}s)`;
  },

  onStageTimeout() {
    this.stopTimer();
    app.sound.play('timeout');

    if (this.stage === 1) {
      // Move to Clue 2
      this.advanceToStage(2);
    } else if (this.stage === 2) {
      // Move to Clue 3
      this.advanceToStage(3);
    } else if (this.stage === 3) {
      // Stage 3 complete -> Display Movie name in popup!
      this.revealAnswer(true);
    }
  },

  advanceToStage(nextStage) {
    this.stage = nextStage;
    app.sound.play('stage');
    const item = this.items[this.currentIndex];

    if (nextStage === 2) {
      // Unlock Clue 2
      document.getElementById('g1-card-1').className = 'clue-card revealed';
      const card2 = document.getElementById('g1-card-2');
      card2.className = 'clue-card active';
      document.getElementById('g1-text-2').textContent = item.dialogue2_medium;

      this.timeRemaining = 30;
      this.updateTimerDisplay(30, 30);
      this.startTimer();
    } else if (nextStage === 3) {
      // Unlock Clue 3
      document.getElementById('g1-card-2').className = 'clue-card revealed';
      const card3 = document.getElementById('g1-card-3');
      card3.className = 'clue-card active';
      document.getElementById('g1-text-3').textContent = item.dialogue3_easy;

      this.timeRemaining = 10;
      this.updateTimerDisplay(10, 10);
      this.startTimer();
    }
  },

  skipToNextClue() {
    if (this.stage < 3) {
      this.stopTimer();
      this.advanceToStage(this.stage + 1);
    } else {
      this.revealAnswer();
    }
  },

  updateTimerDisplay(seconds, totalSeconds) {
    const circle = document.getElementById('g1-timer-circle');
    const display = document.getElementById('g1-timer-display');
    const bar = document.getElementById('g1-timer-bar');

    display.textContent = seconds;
    const pct = Math.max(0, Math.min(100, (seconds / totalSeconds) * 100));
    bar.style.width = `${pct}%`;

    if (seconds <= 5) {
      circle.classList.add('warning');
    } else {
      circle.classList.remove('warning');
    }
  },

  async revealAnswer(isAutoPopup = false) {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (!item) return;

    // Fetch movie name from secure reveal endpoint
    try {
      const res = await fetch(`/api/games/1/reveal/${item.id}`);
      const data = await res.json();

      // Mark as played in queue
      if (!this.playedIds.includes(item.id)) {
        this.playedIds.push(item.id);
        sessionStorage.setItem('g1_played', JSON.stringify(this.playedIds));
      }

      app.sound.play('correct');

      // Populate Reveal Modal
      document.getElementById('modal-reveal-icon').textContent = '🎬';
      document.getElementById('modal-reveal-title').textContent = 'Correct Movie Answer!';
      document.getElementById('modal-reveal-subtitle').textContent = isAutoPopup 
        ? 'Time ended after 3 Clues! Here is the movie:'
        : 'Host Revealed Answer';
      document.getElementById('modal-reveal-content').textContent = data.movie_name;
      document.getElementById('modal-reveal-extra').textContent = 'Award points to the winning team:';

      app.openModal('modal-reveal');
    } catch (e) {
      alert('Failed to reveal movie name');
    }
  },

  nextChallenge() {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (item && !this.playedIds.includes(item.id)) {
      this.playedIds.push(item.id);
      sessionStorage.setItem('g1_played', JSON.stringify(this.playedIds));
    }
    this.selectNextUnplayed();
  }
};

// =========================================================================
// GAME 2: GUESS THE MISSING LYRICS – FLOUR FACE DARE
// Timer: 30, 35 or 40s | Music Clip | Flour Face Dare on Wrong/Timeout
// =========================================================================
const game2 = {
  items: [],
  currentIndex: 0,
  timer: null,
  timeRemaining: 30,
  totalTime: 30,
  isRunning: false,
  playedIds: [],

  // Audio players
  ytPlayer: null,
  ytReady: false,
  audioEl: null,
  isMusicPlaying: false,
  audioClipTimer: null,

  async load() {
    this.audioEl = document.getElementById('g2-audio-element');
    this.initYouTube();

    try {
      const res = await fetch('/api/games/2/items');
      this.items = await res.json();
      this.playedIds = JSON.parse(sessionStorage.getItem('g2_played') || '[]');

      if (!this.items || this.items.length === 0) {
        document.getElementById('g2-empty').style.display = 'flex';
        document.getElementById('g2-active-container').style.display = 'none';
        document.getElementById('g2-counter').textContent = 'Song: 0 / 0';
        return;
      }

      document.getElementById('g2-empty').style.display = 'none';
      document.getElementById('g2-active-container').style.display = 'flex';

      this.selectNextUnplayed();
    } catch (e) {
      console.error('Failed to load Game 2 items', e);
    }
  },

  initYouTube() {
    if (window.YT && window.YT.Player) {
      this.setupYT();
    } else {
      window.onYouTubeIframeAPIReady = () => this.setupYT();
    }
  },

  setupYT() {
    if (this.ytPlayer) return;
    try {
      this.ytPlayer = new YT.Player('g2-yt-player-container', {
        height: '200',
        width: '200',
        playerVars: {
          autoplay: 0,
          controls: 0,
          rel: 0,
          modestbranding: 1
        },
        events: {
          onReady: () => {
            this.ytReady = true;
          },
          onError: (e) => {
            console.warn('YouTube playback restricted or failed:', e);
            document.getElementById('g2-audio-status-text').textContent = '⚠️ YouTube restricted. Use upload fallback.';
          }
        }
      });
    } catch (e) {
      console.warn('YT init error', e);
    }
  },

  extractYouTubeId(url) {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  },

  selectNextUnplayed() {
    let unplayedIdx = this.items.findIndex(item => !this.playedIds.includes(item.id));
    if (unplayedIdx === -1) {
      if (confirm('All Song Lyric challenges completed! Reset queue to play again?')) {
        this.playedIds = [];
        sessionStorage.setItem('g2_played', JSON.stringify([]));
        unplayedIdx = 0;
      } else {
        unplayedIdx = 0;
      }
    }

    this.currentIndex = unplayedIdx;
    this.setupChallenge(this.items[this.currentIndex]);
  },

  setupChallenge(item) {
    this.stopRound();
    this.totalTime = item.timer_seconds || 30;
    this.timeRemaining = this.totalTime;

    document.getElementById('g2-counter').textContent = `Song: ${this.currentIndex + 1} / ${this.items.length}`;
    document.getElementById('g2-song-title').textContent = item.song_name;
    document.getElementById('g2-movie-title').textContent = item.movie_name ? `Movie: ${item.movie_name}` : '';

    // Render blanked lyrics
    // Blanks formatted as [blank] or _______
    const box = document.getElementById('g2-lyrics-box');
    const formatted = item.blanked_lyrics.replace(/\[([^\]]+)\]/g, '<span class="lyrics-blank">__________</span>');
    box.innerHTML = formatted;

    this.updateTimerDisplay(this.timeRemaining, this.totalTime);
    document.getElementById('g2-btn-start').textContent = `▶ Start Round (${this.totalTime}s)`;

    // Audio status
    const statusText = document.getElementById('g2-audio-status-text');
    if (item.music_source_type === 'youtube') {
      statusText.textContent = 'YouTube Audio Clip Ready';
    } else {
      statusText.textContent = 'Uploaded Audio Clip Ready';
    }
    document.getElementById('g2-audio-pulse').classList.remove('playing');
  },

  toggleRound() {
    if (this.isRunning) {
      this.pauseRound();
    } else {
      this.startRound();
    }
  },

  startRound() {
    this.isRunning = true;
    document.getElementById('g2-btn-start').textContent = '⏸ Pause Round & Music';

    // Play music section
    this.playMusicSection();

    // Start timer countdown
    this.timer = setInterval(() => {
      this.timeRemaining--;
      this.updateTimerDisplay(this.timeRemaining, this.totalTime);

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        app.sound.play('tick');
      }

      if (this.timeRemaining <= 0) {
        this.onTimeout();
      }
    }, 1000);
  },

  pauseRound() {
    this.isRunning = false;
    clearInterval(this.timer);
    document.getElementById('g2-btn-start').textContent = '▶ Resume Round & Music';
    this.pauseMusic();
  },

  stopRound() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stopMusic();
  },

  onTimeout() {
    this.stopRound();
    app.sound.play('timeout');
    // Automatic timeout dare prompt
    this.triggerFlourDare();
  },

  playMusicSection() {
    const item = this.items[this.currentIndex];
    if (!item) return;

    const start = Number(item.start_seconds) || 0;
    const end = item.end_seconds ? Number(item.end_seconds) : null;
    const pulse = document.getElementById('g2-audio-pulse');
    const status = document.getElementById('g2-audio-status-text');

    pulse.classList.add('playing');
    status.textContent = 'Playing music clip...';
    this.isMusicPlaying = true;

    if (item.music_source_type === 'youtube') {
      const ytId = this.extractYouTubeId(item.music_source_url);
      if (this.ytPlayer && this.ytPlayer.loadVideoById && ytId) {
        this.ytPlayer.loadVideoById({
          videoId: ytId,
          startSeconds: start,
          endSeconds: end || undefined
        });
        this.ytPlayer.playVideo();
      } else {
        status.textContent = '⚠️ YouTube API not ready or invalid link';
      }
    } else if (item.music_source_type === 'upload' && item.music_source_url) {
      if (this.audioEl) {
        this.audioEl.src = item.music_source_url;
        this.audioEl.currentTime = start;
        this.audioEl.play().catch(e => console.warn('Audio play error:', e));

        // If end timestamp specified, monitor timeupdate
        this.audioEl.ontimeupdate = () => {
          if (end && this.audioEl.currentTime >= end) {
            this.pauseMusic();
          }
        };
      }
    }
  },

  pauseMusic() {
    this.isMusicPlaying = false;
    document.getElementById('g2-audio-pulse').classList.remove('playing');
    document.getElementById('g2-audio-status-text').textContent = 'Music Paused';

    const item = this.items[this.currentIndex];
    if (!item) return;

    if (item.music_source_type === 'youtube' && this.ytPlayer && this.ytPlayer.pauseVideo) {
      this.ytPlayer.pauseVideo();
    } else if (this.audioEl) {
      this.audioEl.pause();
    }
  },

  stopMusic() {
    this.isMusicPlaying = false;
    document.getElementById('g2-audio-pulse').classList.remove('playing');
    document.getElementById('g2-audio-status-text').textContent = 'Music Stopped';

    const item = this.items[this.currentIndex];
    if (!item) return;

    if (item.music_source_type === 'youtube' && this.ytPlayer && this.ytPlayer.stopVideo) {
      try { this.ytPlayer.stopVideo(); } catch (e) {}
    } else if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  },

  stopMusicManual() {
    this.stopMusic();
  },

  toggleAudioManual() {
    if (this.isMusicPlaying) {
      this.pauseMusic();
    } else {
      this.playMusicSection();
    }
  },

  updateTimerDisplay(seconds, totalSeconds) {
    const circle = document.getElementById('g2-timer-circle');
    const display = document.getElementById('g2-timer-display');
    const bar = document.getElementById('g2-timer-bar');

    display.textContent = seconds;
    const pct = Math.max(0, Math.min(100, (seconds / totalSeconds) * 100));
    bar.style.width = `${pct}%`;

    if (seconds <= 5) {
      circle.classList.add('warning');
    } else {
      circle.classList.remove('warning');
    }
  },

  async revealLyrics() {
    this.stopRound();
    const item = this.items[this.currentIndex];
    if (!item) return;

    try {
      const res = await fetch(`/api/games/2/reveal/${item.id}`);
      const data = await res.json();

      if (!this.playedIds.includes(item.id)) {
        this.playedIds.push(item.id);
        sessionStorage.setItem('g2_played', JSON.stringify(this.playedIds));
      }

      app.sound.play('correct');

      document.getElementById('modal-reveal-icon').textContent = '📜';
      document.getElementById('modal-reveal-title').textContent = 'Complete Original Lyrics';
      document.getElementById('modal-reveal-subtitle').textContent = `Song: ${item.song_name} ${item.movie_name ? '(' + item.movie_name + ')' : ''}`;
      
      // Highlight original lyrics
      document.getElementById('modal-reveal-content').innerHTML = `
        <div style="font-size: 1.35rem; line-height: 1.8; text-align: center; white-space: pre-line; color: #fff;">
          ${data.original_lyrics}
        </div>
      `;

      // Show missing words list if available
      let missingWordsHtml = '';
      if (Array.isArray(data.blank_words) && data.blank_words.length > 0) {
        missingWordsHtml = `Missing words: <b style="color: var(--accent-gold);">${data.blank_words.join(', ')}</b>`;
      }
      document.getElementById('modal-reveal-extra').innerHTML = missingWordsHtml;

      app.openModal('modal-reveal');
    } catch (e) {
      alert('Failed to reveal original lyrics');
    }
  },

  triggerFlourDare() {
    this.stopRound();
    const item = this.items[this.currentIndex];
    app.sound.play('dare');

    const dareText = item && item.dare_text ? item.dare_text : 'Apply flour on the face!';
    document.getElementById('modal-dare-text').textContent = dareText;
    app.openModal('modal-dare');
  },

  nextChallenge() {
    this.stopRound();
    const item = this.items[this.currentIndex];
    if (item && !this.playedIds.includes(item.id)) {
      this.playedIds.push(item.id);
      sessionStorage.setItem('g2_played', JSON.stringify(this.playedIds));
    }
    this.selectNextUnplayed();
  }
};

// =========================================================================
// GAME 3: MISMATCH THE DIALOGUE
// Scrambled word chips | Orally arrange | Host reveal
// =========================================================================
const game3 = {
  items: [],
  currentIndex: 0,
  currentShuffledWords: [],
  timer: null,
  timeRemaining: 45,
  totalTime: 45,
  isRunning: false,
  playedIds: [],

  async load() {
    try {
      const res = await fetch('/api/games/3/items');
      this.items = await res.json();
      this.playedIds = JSON.parse(sessionStorage.getItem('g3_played') || '[]');

      if (!this.items || this.items.length === 0) {
        document.getElementById('g3-empty').style.display = 'flex';
        document.getElementById('g3-active-container').style.display = 'none';
        document.getElementById('g3-counter').textContent = 'Challenge: 0 / 0';
        return;
      }

      document.getElementById('g3-empty').style.display = 'none';
      document.getElementById('g3-active-container').style.display = 'flex';

      this.selectNextUnplayed();
    } catch (e) {
      console.error('Failed to load Game 3 items', e);
    }
  },

  selectNextUnplayed() {
    let unplayedIdx = this.items.findIndex(item => !this.playedIds.includes(item.id));
    if (unplayedIdx === -1) {
      if (confirm('All Dialogue Mismatch challenges completed! Reset queue to play again?')) {
        this.playedIds = [];
        sessionStorage.setItem('g3_played', JSON.stringify([]));
        unplayedIdx = 0;
      } else {
        unplayedIdx = 0;
      }
    }

    this.currentIndex = unplayedIdx;
    this.setupChallenge(this.items[this.currentIndex]);
  },

  setupChallenge(item) {
    this.stopTimer();
    this.timeRemaining = 45;
    this.totalTime = 45;

    document.getElementById('g3-counter').textContent = `Challenge: ${this.currentIndex + 1} / ${this.items.length}`;

    this.currentShuffledWords = [...item.shuffled_words];
    this.renderWordChips();

    this.updateTimerDisplay(45, 45);
    document.getElementById('g3-btn-start').textContent = '▶ Start Timer (45s)';
  },

  renderWordChips() {
    const grid = document.getElementById('g3-words-grid');
    grid.innerHTML = '';
    this.currentShuffledWords.forEach((word) => {
      const chip = document.createElement('div');
      chip.className = 'word-chip';
      chip.textContent = word;
      grid.appendChild(chip);
    });
  },

  reshuffle() {
    // Client side shuffle of the exact same words
    const arr = [...this.currentShuffledWords];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    this.currentShuffledWords = arr;
    this.renderWordChips();
    app.sound.play('stage');
  },

  toggleTimer() {
    if (this.isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  },

  startTimer() {
    this.isRunning = true;
    document.getElementById('g3-btn-start').textContent = '⏸ Pause Timer';

    this.timer = setInterval(() => {
      this.timeRemaining--;
      this.updateTimerDisplay(this.timeRemaining, this.totalTime);

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        app.sound.play('tick');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        app.sound.play('timeout');
      }
    }, 1000);
  },

  pauseTimer() {
    this.isRunning = false;
    clearInterval(this.timer);
    document.getElementById('g3-btn-start').textContent = '▶ Resume Timer';
  },

  stopTimer() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  resetTimer() {
    this.stopTimer();
    this.timeRemaining = 45;
    this.updateTimerDisplay(45, 45);
    document.getElementById('g3-btn-start').textContent = '▶ Start Timer (45s)';
  },

  updateTimerDisplay(seconds, totalSeconds) {
    const circle = document.getElementById('g3-timer-circle');
    const display = document.getElementById('g3-timer-display');
    const bar = document.getElementById('g3-timer-bar');

    display.textContent = seconds;
    const pct = Math.max(0, Math.min(100, (seconds / totalSeconds) * 100));
    bar.style.width = `${pct}%`;

    if (seconds <= 5) {
      circle.classList.add('warning');
    } else {
      circle.classList.remove('warning');
    }
  },

  async revealAnswer() {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (!item) return;

    try {
      const res = await fetch(`/api/games/3/reveal/${item.id}`);
      const data = await res.json();

      if (!this.playedIds.includes(item.id)) {
        this.playedIds.push(item.id);
        sessionStorage.setItem('g3_played', JSON.stringify(this.playedIds));
      }

      app.sound.play('correct');

      document.getElementById('modal-reveal-icon').textContent = '🔀';
      document.getElementById('modal-reveal-title').textContent = 'Original Tamil Dialogue';
      document.getElementById('modal-reveal-subtitle').textContent = data.movie_name ? `Movie: ${data.movie_name}` : 'Exact dialogue sequence';
      document.getElementById('modal-reveal-content').textContent = data.dialogue;
      document.getElementById('modal-reveal-extra').textContent = 'Every word verified against the original!';

      app.openModal('modal-reveal');
    } catch (e) {
      alert('Failed to reveal original dialogue');
    }
  },

  nextChallenge() {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (item && !this.playedIds.includes(item.id)) {
      this.playedIds.push(item.id);
      sessionStorage.setItem('g3_played', JSON.stringify(this.playedIds));
    }
    this.selectNextUnplayed();
  }
};

// =========================================================================
// GAME 4: ALPHABET AND ACTOR MOVIE CHALLENGE
// Alphabet | Category: Hero/Heroine/Director | Person | Valid Movies
// =========================================================================
const game4 = {
  items: [],
  currentIndex: 0,
  timer: null,
  timeRemaining: 30,
  totalTime: 30,
  isRunning: false,
  playedIds: [],

  async load() {
    try {
      const res = await fetch('/api/games/4/items');
      this.items = await res.json();
      this.playedIds = JSON.parse(sessionStorage.getItem('g4_played') || '[]');

      if (!this.items || this.items.length === 0) {
        document.getElementById('g4-empty').style.display = 'flex';
        document.getElementById('g4-active-container').style.display = 'none';
        document.getElementById('g4-counter').textContent = 'Challenge: 0 / 0';
        return;
      }

      document.getElementById('g4-empty').style.display = 'none';
      document.getElementById('g4-active-container').style.display = 'flex';

      this.selectNextUnplayed();
    } catch (e) {
      console.error('Failed to load Game 4 items', e);
    }
  },

  selectNextUnplayed() {
    let unplayedIdx = this.items.findIndex(item => !this.playedIds.includes(item.id));
    if (unplayedIdx === -1) {
      if (confirm('All Alphabet & Actor challenges completed! Reset queue to play again?')) {
        this.playedIds = [];
        sessionStorage.setItem('g4_played', JSON.stringify([]));
        unplayedIdx = 0;
      } else {
        unplayedIdx = 0;
      }
    }

    this.currentIndex = unplayedIdx;
    this.setupChallenge(this.items[this.currentIndex]);
  },

  setupChallenge(item) {
    this.stopTimer();
    this.timeRemaining = 30;
    this.totalTime = 30;

    document.getElementById('g4-counter').textContent = `Challenge: ${this.currentIndex + 1} / ${this.items.length}`;
    document.getElementById('g4-alphabet-tile').textContent = item.alphabet;
    document.getElementById('g4-category-tag').textContent = item.category;
    document.getElementById('g4-person-name').textContent = item.person_name;

    this.updateTimerDisplay(30, 30);
    document.getElementById('g4-btn-start').textContent = '▶ Start Timer (30s)';
  },

  toggleTimer() {
    if (this.isRunning) {
      this.pauseTimer();
    } else {
      this.startTimer();
    }
  },

  startTimer() {
    this.isRunning = true;
    document.getElementById('g4-btn-start').textContent = '⏸ Pause Timer';

    this.timer = setInterval(() => {
      this.timeRemaining--;
      this.updateTimerDisplay(this.timeRemaining, this.totalTime);

      if (this.timeRemaining <= 5 && this.timeRemaining > 0) {
        app.sound.play('tick');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        app.sound.play('timeout');
      }
    }, 1000);
  },

  pauseTimer() {
    this.isRunning = false;
    clearInterval(this.timer);
    document.getElementById('g4-btn-start').textContent = '▶ Resume Timer';
  },

  stopTimer() {
    this.isRunning = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  },

  resetTimer() {
    this.stopTimer();
    this.timeRemaining = 30;
    this.updateTimerDisplay(30, 30);
    document.getElementById('g4-btn-start').textContent = '▶ Start Timer (30s)';
  },

  updateTimerDisplay(seconds, totalSeconds) {
    const circle = document.getElementById('g4-timer-circle');
    const display = document.getElementById('g4-timer-display');
    const bar = document.getElementById('g4-timer-bar');

    display.textContent = seconds;
    const pct = Math.max(0, Math.min(100, (seconds / totalSeconds) * 100));
    bar.style.width = `${pct}%`;

    if (seconds <= 5) {
      circle.classList.add('warning');
    } else {
      circle.classList.remove('warning');
    }
  },

  async revealAnswer() {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (!item) return;

    try {
      const res = await fetch(`/api/games/4/reveal/${item.id}`);
      const data = await res.json();

      if (!this.playedIds.includes(item.id)) {
        this.playedIds.push(item.id);
        sessionStorage.setItem('g4_played', JSON.stringify(this.playedIds));
      }

      app.sound.play('correct');

      document.getElementById('modal-reveal-icon').textContent = '🌟';
      document.getElementById('modal-reveal-title').textContent = 'Accepted Tamil Movies';
      document.getElementById('modal-reveal-subtitle').textContent = `Letter '${item.alphabet}' + ${item.category}: ${item.person_name}`;
      
      // Format movies as bulleted list or pills
      const movies = data.valid_movies.split(/[,\n]+/).map(m => m.trim()).filter(m => m.length > 0);
      document.getElementById('modal-reveal-content').innerHTML = `
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center;">
          ${movies.map(m => `<span style="background: rgba(251, 191, 36, 0.15); border: 1px solid var(--accent-gold); padding: 0.35rem 0.85rem; border-radius: 99px; font-size: 1.15rem; color: #fff;">${m}</span>`).join('')}
        </div>
      `;
      document.getElementById('modal-reveal-extra').textContent = 'Host verified answers from Admin content';

      app.openModal('modal-reveal');
    } catch (e) {
      alert('Failed to reveal accepted movies');
    }
  },

  nextChallenge() {
    this.stopTimer();
    const item = this.items[this.currentIndex];
    if (item && !this.playedIds.includes(item.id)) {
      this.playedIds.push(item.id);
      sessionStorage.setItem('g4_played', JSON.stringify(this.playedIds));
    }
    this.selectNextUnplayed();
  }
};

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  app.init();
});
