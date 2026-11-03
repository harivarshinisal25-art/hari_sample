// FUN NIGHT: ADMIN PANEL CONTROLLER

const admin = {
  token: localStorage.getItem('fun_night_admin_token') || '',
  currentTab: 'overview',
  g2SelectedBlanks: new Set(),

  init() {
    this.setupModalEvents();
    if (this.token) {
      this.verifyAuth();
    } else {
      this.showAuth();
    }
  },

  setupModalEvents() {
    // Close modal when clicking on the backdrop outside the modal box
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) {
          admin.closeModal(backdrop.id);
        }
      });
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const activeModal = document.querySelector('.modal-backdrop.active');
        if (activeModal) {
          admin.closeModal(activeModal.id);
        }
      }
    });
  },

  // ==================== AUTHENTICATION ====================

  async verifyAuth() {
    try {
      const res = await fetch('/api/admin/verify', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        this.showDashboard();
      } else {
        this.logout();
      }
    } catch (e) {
      this.showAuth();
    }
  },

  async handleLogin(e) {
    e.preventDefault();
    const pw = document.getElementById('admin-password').value;
    const alertBox = document.getElementById('login-error-alert');
    alertBox.style.display = 'none';

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw })
      });
      const data = await res.json();

      if (res.ok && data.token) {
        this.token = data.token;
        localStorage.setItem('fun_night_admin_token', this.token);
        this.showDashboard();
      } else {
        alertBox.textContent = data.error || 'Login failed';
        alertBox.style.display = 'block';
      }
    } catch (err) {
      alertBox.textContent = 'Server connection error';
      alertBox.style.display = 'block';
    }
  },

  async logout() {
    if (this.token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${this.token}` }
        });
      } catch (e) {}
    }
    this.token = '';
    localStorage.removeItem('fun_night_admin_token');
    this.showAuth();
  },

  showAuth() {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('admin-screen').style.display = 'none';
    document.getElementById('admin-password').value = '';
  },

  showDashboard() {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('admin-screen').style.display = 'flex';
    this.loadOverview();
    this.showTab('overview');
  },

  async handleChangePassword(e) {
    e.preventDefault();
    const currentPassword = document.getElementById('pw-current').value;
    const newPassword = document.getElementById('pw-new').value;
    const confirmPassword = document.getElementById('pw-confirm').value;
    const alertBox = document.getElementById('password-alert');

    if (newPassword !== confirmPassword) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = 'New passwords do not match';
      alertBox.style.display = 'block';
      return;
    }

    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();

      if (res.ok) {
        alertBox.className = 'alert alert-success';
        alertBox.textContent = 'Password updated successfully!';
        alertBox.style.display = 'block';
        document.getElementById('change-password-form').reset();
      } else {
        alertBox.className = 'alert alert-danger';
        alertBox.textContent = data.error || 'Failed to update password';
        alertBox.style.display = 'block';
      }
    } catch (err) {
      alertBox.className = 'alert alert-danger';
      alertBox.textContent = 'Server connection error';
      alertBox.style.display = 'block';
    }
  },

  // ==================== TABS & NAVIGATION ====================

  showTab(tabName) {
    this.currentTab = tabName;

    // Update active nav button
    document.querySelectorAll('.sidebar-nav .nav-item').forEach(btn => {
      btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(`nav-tab-${tabName}`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update active tab pane
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.remove('active');
    });
    const activePane = document.getElementById(`pane-${tabName}`);
    if (activePane) activePane.classList.add('active');

    // Load data
    if (tabName === 'overview') this.loadOverview();
    else if (tabName === 'game1') this.loadGame1();
    else if (tabName === 'game2') this.loadGame2();
    else if (tabName === 'game3') this.loadGame3();
    else if (tabName === 'game4') this.loadGame4();
  },

  async loadOverview() {
    try {
      const res = await fetch('/api/games/overview');
      const data = await res.json();

      document.getElementById('stat-count-1').textContent = data.game1;
      document.getElementById('stat-count-2').textContent = data.game2;
      document.getElementById('stat-count-3').textContent = data.game3;
      document.getElementById('stat-count-4').textContent = data.game4;

      document.getElementById('badge-game1').textContent = data.game1;
      document.getElementById('badge-game2').textContent = data.game2;
      document.getElementById('badge-game3').textContent = data.game3;
      document.getElementById('badge-game4').textContent = data.game4;
    } catch (e) {
      console.error('Failed to load overview counts', e);
    }
  },

  // ==================== GAME 1: DIALOGUES ====================

  async loadGame1() {
    try {
      const res = await fetch('/api/admin/games/1', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      document.getElementById('badge-game1').textContent = items.length;

      const tbody = document.getElementById('tbody-game1');
      if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 2rem;">No dialogue challenges entered yet. Click "Add Dialogue Challenge" above.</td></tr>`;
        return;
      }

      tbody.innerHTML = items.map((item, idx) => `
        <tr>
          <td><b>${idx + 1}</b></td>
          <td><b style="color: #fbbf24;">${this.escapeHtml(item.movie_name)}</b></td>
          <td style="max-width: 250px; font-size: 0.85rem;">${this.escapeHtml(item.dialogue1_hard)}</td>
          <td style="max-width: 250px; font-size: 0.85rem;">${this.escapeHtml(item.dialogue2_medium)}</td>
          <td style="max-width: 250px; font-size: 0.85rem;">${this.escapeHtml(item.dialogue3_easy)}</td>
          <td>
            <div class="action-btns">
              <button class="btn btn-secondary btn-sm" onclick="admin.editG1(${item.id})">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="admin.deleteG1(${item.id})">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load Game 1', e);
    }
  },

  openModalG1(item = null) {
    document.getElementById('form-g1').reset();
    document.getElementById('g1-id').value = item ? item.id : '';
    document.getElementById('modal-g1-title').textContent = item ? 'Edit Dialogue Challenge' : 'Add Dialogue Challenge';

    if (item) {
      document.getElementById('g1-movie').value = item.movie_name;
      document.getElementById('g1-d1').value = item.dialogue1_hard;
      document.getElementById('g1-d2').value = item.dialogue2_medium;
      document.getElementById('g1-d3').value = item.dialogue3_easy;
    }
    this.openModal('modal-g1');
  },

  async editG1(id) {
    try {
      const res = await fetch('/api/admin/games/1', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      const item = items.find(i => i.id === id);
      if (item) this.openModalG1(item);
    } catch (e) {
      alert('Failed to retrieve item');
    }
  },

  async submitG1(e) {
    e.preventDefault();
    const id = document.getElementById('g1-id').value;
    const body = {
      movie_name: document.getElementById('g1-movie').value.trim(),
      dialogue1_hard: document.getElementById('g1-d1').value.trim(),
      dialogue2_medium: document.getElementById('g1-d2').value.trim(),
      dialogue3_easy: document.getElementById('g1-d3').value.trim()
    };

    const url = id ? `/api/admin/games/1/${id}` : '/api/admin/games/1';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        this.closeModal('modal-g1');
        this.loadGame1();
        this.loadOverview();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save');
      }
    } catch (e) {
      alert('Network error while saving');
    }
  },

  async deleteG1(id) {
    if (!confirm('Are you sure you want to delete this challenge?')) return;
    try {
      const res = await fetch(`/api/admin/games/1/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        this.loadGame1();
        this.loadOverview();
      }
    } catch (e) {
      alert('Delete failed');
    }
  },

  // ==================== GAME 2: LYRICS DARE ====================

  async loadGame2() {
    try {
      const res = await fetch('/api/admin/games/2', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      document.getElementById('badge-game2').textContent = items.length;

      const tbody = document.getElementById('tbody-game2');
      if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">No song challenges entered yet. Click "Add Song Challenge" above.</td></tr>`;
        return;
      }

      tbody.innerHTML = items.map((item, idx) => `
        <tr>
          <td><b>${idx + 1}</b></td>
          <td>
            <b style="color: #f472b6;">${this.escapeHtml(item.song_name)}</b>
            ${item.movie_name ? `<br><span style="font-size: 0.78rem; color: var(--text-secondary);">${this.escapeHtml(item.movie_name)}</span>` : ''}
          </td>
          <td style="max-width: 250px; font-size: 0.85rem;">${this.escapeHtml(item.blanked_lyrics)}</td>
          <td>
            <span class="nav-badge" style="background: ${item.music_source_type === 'youtube' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(56, 189, 248, 0.2)'}; color: ${item.music_source_type === 'youtube' ? '#f87171' : '#38bdf8'};">
              ${item.music_source_type === 'youtube' ? 'YouTube' : 'Audio File'}
            </span>
          </td>
          <td style="font-size: 0.82rem;">${item.start_seconds}s - ${item.end_seconds ? item.end_seconds + 's' : 'Full'}</td>
          <td><span style="font-weight: 700; color: #fbbf24;">${item.timer_seconds}s</span></td>
          <td>
            <div class="action-btns">
              <button class="btn btn-secondary btn-sm" onclick="admin.editG2(${item.id})">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="admin.deleteG2(${item.id})">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load Game 2', e);
    }
  },

  openModalG2(item = null) {
    document.getElementById('form-g2').reset();
    document.getElementById('g2-id').value = item ? item.id : '';
    document.getElementById('modal-g2-title').textContent = item ? 'Edit Lyrics Dare Challenge' : 'Add Lyrics Dare Challenge';
    document.getElementById('g2-audio-preview').style.display = 'none';
    this.g2SelectedBlanks.clear();

    if (item) {
      document.getElementById('g2-song').value = item.song_name;
      document.getElementById('g2-movie').value = item.movie_name || '';
      document.getElementById('g2-original-lyrics').value = item.original_lyrics;
      document.getElementById('g2-blanked-lyrics').value = item.blanked_lyrics;

      if (item.music_source_type === 'youtube') {
        document.getElementById('source-yt').checked = true;
        document.getElementById('g2-yt-url').value = item.music_source_url || '';
      } else {
        document.getElementById('source-upload').checked = true;
        document.getElementById('g2-uploaded-url').value = item.music_source_url || '';
        document.getElementById('g2-original-filename').value = item.original_filename || '';
        if (item.music_source_url) {
          document.getElementById('g2-modal-audio').src = item.music_source_url;
          document.getElementById('g2-audio-preview').style.display = 'flex';
        }
      }

      document.getElementById('g2-start').value = item.start_seconds || 0;
      document.getElementById('g2-end').value = item.end_seconds || '';
      document.getElementById('g2-timer').value = item.timer_seconds || 30;
      document.getElementById('g2-dare').value = item.dare_text || 'Apply flour on the face';

      this.updateInteractiveBlankSelector();
    } else {
      document.getElementById('source-upload').checked = true;
      document.getElementById('g2-dare').value = 'Apply flour on the face';
      document.getElementById('g2-words-container').innerHTML = '<span style="color: var(--text-muted); font-size: 0.85rem;">Type or paste original lyrics above to select blanks.</span>';
    }

    this.toggleMusicSource();
    this.openModal('modal-g2');
  },

  async editG2(id) {
    try {
      const res = await fetch('/api/admin/games/2', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      const item = items.find(i => i.id === id);
      if (item) this.openModalG2(item);
    } catch (e) {
      alert('Failed to retrieve item');
    }
  },

  toggleMusicSource() {
    const isYt = document.getElementById('source-yt').checked;
    document.getElementById('g2-youtube-section').style.display = isYt ? 'block' : 'none';
    document.getElementById('g2-upload-section').style.display = isYt ? 'none' : 'block';
  },

  async handleAudioUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('audio', file);

    const preview = document.getElementById('g2-audio-preview');
    const audioEl = document.getElementById('g2-modal-audio');

    try {
      const res = await fetch('/api/admin/upload-audio', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${this.token}` },
        body: formData
      });
      const data = await res.json();

      if (res.ok && data.fileUrl) {
        document.getElementById('g2-uploaded-url').value = data.fileUrl;
        document.getElementById('g2-original-filename').value = data.originalName;
        audioEl.src = data.fileUrl;
        preview.style.display = 'flex';
      } else {
        alert(data.error || 'Audio upload failed');
      }
    } catch (err) {
      alert('Network error while uploading audio file');
    }
  },

  // Interactive Blank Selector for Game 2
  updateInteractiveBlankSelector() {
    const original = document.getElementById('g2-original-lyrics').value;
    const container = document.getElementById('g2-words-container');
    if (!original.trim()) {
      container.innerHTML = '<span style="color: var(--text-muted); font-size: 0.85rem;">Type or paste original lyrics above to select blanks.</span>';
      return;
    }

    // Split words while preserving token indices
    const tokens = original.split(/(\s+)/);
    container.innerHTML = '';

    tokens.forEach((token, idx) => {
      if (token.trim().length === 0) {
        // Whitespace or newline
        if (token.includes('\n')) {
          container.appendChild(document.createElement('br'));
        } else {
          container.appendChild(document.createTextNode(' '));
        }
      } else {
        const span = document.createElement('span');
        span.className = 'selector-word' + (this.g2SelectedBlanks.has(idx) ? ' blanked' : '');
        span.textContent = token;
        span.onclick = () => this.toggleWordBlank(idx, token);
        container.appendChild(span);
      }
    });

    this.syncBlankedLyricsTextarea();
  },

  toggleWordBlank(tokenIdx, word) {
    if (this.g2SelectedBlanks.has(tokenIdx)) {
      this.g2SelectedBlanks.delete(tokenIdx);
    } else {
      this.g2SelectedBlanks.add(tokenIdx);
    }
    this.updateInteractiveBlankSelector();
  },

  syncBlankedLyricsTextarea() {
    const original = document.getElementById('g2-original-lyrics').value;
    const tokens = original.split(/(\s+)/);
    const blankWords = [];

    const blankedTokens = tokens.map((token, idx) => {
      if (this.g2SelectedBlanks.has(idx)) {
        blankWords.push(token);
        return `[${token}]`;
      }
      return token;
    });

    document.getElementById('g2-blanked-lyrics').value = blankedTokens.join('');
  },

  async submitG2(e) {
    e.preventDefault();
    const id = document.getElementById('g2-id').value;
    const isYt = document.getElementById('source-yt').checked;

    const originalLyrics = document.getElementById('g2-original-lyrics').value.trim();
    const blankedLyrics = document.getElementById('g2-blanked-lyrics').value.trim();

    // Extract blank words inside [ ]
    const blankWordsMatches = blankedLyrics.match(/\[([^\]]+)\]/g) || [];
    const blankWords = blankWordsMatches.map(m => m.slice(1, -1).trim());

    const body = {
      song_name: document.getElementById('g2-song').value.trim(),
      movie_name: document.getElementById('g2-movie').value.trim(),
      original_lyrics: originalLyrics,
      blanked_lyrics: blankedLyrics,
      blank_words: JSON.stringify(blankWords),
      music_source_type: isYt ? 'youtube' : 'upload',
      music_source_url: isYt ? document.getElementById('g2-yt-url').value.trim() : document.getElementById('g2-uploaded-url').value,
      original_filename: isYt ? '' : document.getElementById('g2-original-filename').value,
      start_seconds: Number(document.getElementById('g2-start').value) || 0,
      end_seconds: document.getElementById('g2-end').value ? Number(document.getElementById('g2-end').value) : null,
      timer_seconds: Number(document.getElementById('g2-timer').value) || 30,
      dare_text: document.getElementById('g2-dare').value.trim() || 'Apply flour on the face'
    };

    if (body.music_source_type === 'youtube' && !body.music_source_url) {
      alert('Please enter a valid YouTube video link');
      return;
    }

    const url = id ? `/api/admin/games/2/${id}` : '/api/admin/games/2';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        this.closeModal('modal-g2');
        this.loadGame2();
        this.loadOverview();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save');
      }
    } catch (e) {
      alert('Network error while saving');
    }
  },

  async deleteG2(id) {
    if (!confirm('Are you sure you want to delete this song challenge?')) return;
    try {
      const res = await fetch(`/api/admin/games/2/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        this.loadGame2();
        this.loadOverview();
      }
    } catch (e) {
      alert('Delete failed');
    }
  },

  // ==================== GAME 3: MISMATCH DIALOGUE ====================

  async loadGame3() {
    try {
      const res = await fetch('/api/admin/games/3', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      document.getElementById('badge-game3').textContent = items.length;

      const tbody = document.getElementById('tbody-game3');
      if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 2rem;">No mismatch dialogue challenges entered yet. Click "Add Mismatch Challenge" above.</td></tr>`;
        return;
      }

      tbody.innerHTML = items.map((item, idx) => `
        <tr>
          <td><b>${idx + 1}</b></td>
          <td style="max-width: 450px; font-size: 0.95rem;">${this.escapeHtml(item.dialogue)}</td>
          <td><b style="color: #8b5cf6;">${item.movie_name ? this.escapeHtml(item.movie_name) : '-'}</b></td>
          <td>
            <div class="action-btns">
              <button class="btn btn-secondary btn-sm" onclick="admin.editG3(${item.id})">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="admin.deleteG3(${item.id})">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load Game 3', e);
    }
  },

  openModalG3(item = null) {
    document.getElementById('form-g3').reset();
    document.getElementById('g3-id').value = item ? item.id : '';
    document.getElementById('modal-g3-title').textContent = item ? 'Edit Mismatch Challenge' : 'Add Mismatch Challenge';

    if (item) {
      document.getElementById('g3-dialogue').value = item.dialogue;
      document.getElementById('g3-movie').value = item.movie_name || '';
    }
    this.openModal('modal-g3');
  },

  async editG3(id) {
    try {
      const res = await fetch('/api/admin/games/3', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      const item = items.find(i => i.id === id);
      if (item) this.openModalG3(item);
    } catch (e) {
      alert('Failed to retrieve item');
    }
  },

  async submitG3(e) {
    e.preventDefault();
    const id = document.getElementById('g3-id').value;
    const body = {
      dialogue: document.getElementById('g3-dialogue').value.trim(),
      movie_name: document.getElementById('g3-movie').value.trim()
    };

    const url = id ? `/api/admin/games/3/${id}` : '/api/admin/games/3';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        this.closeModal('modal-g3');
        this.loadGame3();
        this.loadOverview();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save');
      }
    } catch (e) {
      alert('Network error while saving');
    }
  },

  async deleteG3(id) {
    if (!confirm('Are you sure you want to delete this dialogue challenge?')) return;
    try {
      const res = await fetch(`/api/admin/games/3/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        this.loadGame3();
        this.loadOverview();
      }
    } catch (e) {
      alert('Delete failed');
    }
  },

  // ==================== GAME 4: ALPHABET & ACTOR ====================

  async loadGame4() {
    try {
      const res = await fetch('/api/admin/games/4', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      document.getElementById('badge-game4').textContent = items.length;

      const tbody = document.getElementById('tbody-game4');
      if (items.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 2rem;">No alphabet challenges entered yet. Click "Add Alphabet Challenge" above.</td></tr>`;
        return;
      }

      tbody.innerHTML = items.map((item) => `
        <tr>
          <td><span class="nav-badge" style="font-size: 1.1rem; font-weight: 800; background: #fbbf24; color: #0b0f19;">${item.alphabet}</span></td>
          <td><span class="nav-badge" style="background: rgba(6, 182, 212, 0.2); color: #06b6d4;">${this.escapeHtml(item.category)}</span></td>
          <td><b style="color: #fff; font-size: 1rem;">${this.escapeHtml(item.person_name)}</b></td>
          <td style="max-width: 320px; font-size: 0.85rem; color: #fbbf24;">${this.escapeHtml(item.valid_movies)}</td>
          <td>
            <div class="action-btns">
              <button class="btn btn-secondary btn-sm" onclick="admin.editG4(${item.id})">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="admin.deleteG4(${item.id})">Delete</button>
            </div>
          </td>
        </tr>
      `).join('');
    } catch (e) {
      console.error('Failed to load Game 4', e);
    }
  },

  openModalG4(item = null) {
    document.getElementById('form-g4').reset();
    document.getElementById('g4-id').value = item ? item.id : '';
    document.getElementById('modal-g4-title').textContent = item ? 'Edit Alphabet Challenge' : 'Add Alphabet Challenge';

    if (item) {
      document.getElementById('g4-alphabet').value = item.alphabet;
      document.getElementById('g4-category').value = item.category;
      document.getElementById('g4-person').value = item.person_name;
      document.getElementById('g4-movies').value = item.valid_movies;
    }
    this.openModal('modal-g4');
  },

  async editG4(id) {
    try {
      const res = await fetch('/api/admin/games/4', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const items = await res.json();
      const item = items.find(i => i.id === id);
      if (item) this.openModalG4(item);
    } catch (e) {
      alert('Failed to retrieve item');
    }
  },

  async submitG4(e) {
    e.preventDefault();
    const id = document.getElementById('g4-id').value;
    const body = {
      alphabet: document.getElementById('g4-alphabet').value.trim().toUpperCase().charAt(0),
      category: document.getElementById('g4-category').value,
      person_name: document.getElementById('g4-person').value.trim(),
      valid_movies: document.getElementById('g4-movies').value.trim()
    };

    const url = id ? `/api/admin/games/4/${id}` : '/api/admin/games/4';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.token}`
        },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        this.closeModal('modal-g4');
        this.loadGame4();
        this.loadOverview();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save');
      }
    } catch (e) {
      alert('Network error while saving');
    }
  },

  async deleteG4(id) {
    if (!confirm('Are you sure you want to delete this challenge?')) return;
    try {
      const res = await fetch(`/api/admin/games/4/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      if (res.ok) {
        this.loadGame4();
        this.loadOverview();
      }
    } catch (e) {
      alert('Delete failed');
    }
  },

  // ==================== BACKUP & RESTORE ====================

  async exportData() {
    try {
      const res = await fetch('/api/admin/export', {
        headers: { 'Authorization': `Bearer ${this.token}` }
      });
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fun_night_tamil_games_backup_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Failed to export data');
    }
  },

  async importData(mode) {
    const fileInput = document.getElementById('import-file');
    const file = fileInput.files[0];
    if (!file) {
      alert('Please select a JSON backup file first.');
      return;
    }

    if (mode === 'replace' && !confirm('WARNING: This will replace all current challenge questions in the database with the file content. Are you sure?')) {
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        parsed.mode = mode;

        const res = await fetch('/api/admin/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
          },
          body: JSON.stringify(parsed)
        });
        const result = await res.json();

        if (res.ok) {
          alert(`Successfully imported ${result.importedCount} challenges!`);
          fileInput.value = '';
          this.loadOverview();
        } else {
          alert(result.error || 'Import failed');
        }
      } catch (err) {
        alert('Invalid JSON file format');
      }
    };
    reader.readAsText(file);
  },

  // ==================== UTILITIES ====================

  openModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('active');
      document.body.classList.add('modal-open');
      const body = el.querySelector('.modal-body');
      if (body) body.scrollTop = 0;
    }
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('active');
    }
    if (!document.querySelector('.modal-backdrop.active')) {
      document.body.classList.remove('modal-open');
    }
  },

  escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  admin.init();
});
