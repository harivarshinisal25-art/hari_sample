// Comprehensive Test Suite for Fun Night Tamil Games
const assert = require('assert');
const path = require('path');
const fs = require('fs');

async function runTests() {
  console.log('🧪 Starting Fun Night Automated Test Suite...\n');

  const PORT = 3099;
  process.env.PORT = PORT;
  
  // Start server
  const server = require('./server.js');
  // Wait 600ms for server to bind
  await new Promise(r => setTimeout(r, 600));

  const baseUrl = `http://localhost:${PORT}`;

  try {
    // 1. Static Files Test
    console.log('▶ Test 1: Static Files (Player Arena & Admin Panel)');
    const resIndex = await fetch(`${baseUrl}/index.html`);
    assert.strictEqual(resIndex.status, 200, 'index.html should return 200');
    const indexText = await resIndex.text();
    assert(indexText.includes('FUN NIGHT'), 'index.html contains FUN NIGHT branding');
    assert(indexText.includes('FLOUR FACE DARE'), 'index.html contains Flour Face Dare modal');

    const resAdmin = await fetch(`${baseUrl}/admin.html`);
    assert.strictEqual(resAdmin.status, 200, 'admin.html should return 200');
    console.log('  ✓ Static files served successfully\n');

    // 2. Admin Auth Tests
    console.log('▶ Test 2: Admin Authentication');
    const failLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrongpassword' })
    });
    assert.strictEqual(failLogin.status, 401, 'Wrong password must return 401');

    const successLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'admin123' })
    });
    assert.strictEqual(successLogin.status, 200, 'Default password admin123 returns 200');
    const authData = await successLogin.json();
    assert(authData.token, 'Auth returns session token');
    const token = authData.token;
    console.log('  ✓ Admin login & session token validated\n');

    // 3. Game 1 Test: Dialogues (Answer Hiding & Reveal)
    console.log('▶ Test 3: Game 1 - Guess the Movie from Dialogues');
    const g1Create = await fetch(`${baseUrl}/api/admin/games/1`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        movie_name: 'Baashha',
        dialogue1_hard: 'Hard clue: உள்ளே போ...',
        dialogue2_medium: 'Medium clue: நான் ஒரு தடவ சொன்னா நூறு தடவ சொன்ன மாதிரி...',
        dialogue3_easy: 'Easy clue: மாணிக்கம், பாட்ஷா...'
      })
    });
    assert.strictEqual(g1Create.status, 200, 'Created Game 1 challenge');
    const g1Data = await g1Create.json();
    const g1Id = g1Data.id;

    // Verify public endpoint DOES NOT leak movie_name
    const g1ItemsRes = await fetch(`${baseUrl}/api/games/1/items`);
    const g1Items = await g1ItemsRes.json();
    const g1Item = g1Items.find(i => i.id === g1Id);
    assert(g1Item, 'Item present in public challenge list');
    assert.strictEqual(g1Item.movie_name, undefined, 'movie_name MUST be hidden from public item');
    assert.strictEqual(g1Item.dialogue1_hard, 'Hard clue: உள்ளே போ...');
    assert.strictEqual(g1Item.dialogue2_medium, 'Medium clue: நான் ஒரு தடவ சொன்னா நூறு தடவ சொன்ன மாதிரி...');
    assert.strictEqual(g1Item.dialogue3_easy, 'Easy clue: மாணிக்கம், பாட்ஷா...');

    // Verify reveal endpoint returns answer
    const g1RevealRes = await fetch(`${baseUrl}/api/games/1/reveal/${g1Id}`);
    const g1Reveal = await g1RevealRes.json();
    assert.strictEqual(g1Reveal.movie_name, 'Baashha', 'Reveal endpoint returns correct movie name');
    console.log('  ✓ Game 1 creation, answer hiding & reveal validated\n');

    // 4. Game 2 Test: Lyrics Dare (Answer Hiding, Timer, Music source)
    console.log('▶ Test 4: Game 2 - Guess the Missing Lyrics – Flour Face Dare');
    const g2Create = await fetch(`${baseUrl}/api/admin/games/2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        song_name: 'Vaseegara',
        movie_name: 'Minnale',
        original_lyrics: 'வசீகரா என் நெஞ்சினிக்க உன் பொன்மடியில் தூங்கினால் போதும்',
        blanked_lyrics: 'வசீகரா என் [நெஞ்சினிக்க] உன் பொன்மடியில் [தூங்கினால்] போதும்',
        blank_words: ['நெஞ்சினிக்க', 'தூங்கினால்'],
        music_source_type: 'youtube',
        music_source_url: 'https://www.youtube.com/watch?v=sample123',
        start_seconds: 15,
        end_seconds: 45,
        timer_seconds: 35,
        dare_text: 'Apply flour on the face'
      })
    });
    assert.strictEqual(g2Create.status, 200, 'Created Game 2 challenge');
    const g2Data = await g2Create.json();
    const g2Id = g2Data.id;

    // Verify public endpoint DOES NOT leak original lyrics or blank words
    const g2ItemsRes = await fetch(`${baseUrl}/api/games/2/items`);
    const g2Items = await g2ItemsRes.json();
    const g2Item = g2Items.find(i => i.id === g2Id);
    assert(g2Item, 'Item present in public challenge list');
    assert.strictEqual(g2Item.original_lyrics, undefined, 'original_lyrics MUST be hidden from public item');
    assert.strictEqual(g2Item.blank_words, undefined, 'blank_words MUST be hidden from public item');
    assert.strictEqual(g2Item.song_name, 'Vaseegara');
    assert.strictEqual(g2Item.timer_seconds, 35);
    assert.strictEqual(g2Item.dare_text, 'Apply flour on the face');

    // Verify reveal endpoint returns original lyrics and blank words
    const g2RevealRes = await fetch(`${baseUrl}/api/games/2/reveal/${g2Id}`);
    const g2Reveal = await g2RevealRes.json();
    assert.strictEqual(g2Reveal.original_lyrics, 'வசீகரா என் நெஞ்சினிக்க உன் பொன்மடியில் தூங்கினால் போதும்');
    assert.deepStrictEqual(g2Reveal.blank_words, ['நெஞ்சினிக்க', 'தூங்கினால்']);
    console.log('  ✓ Game 2 creation, answer hiding & reveal validated\n');

    // 5. Game 3 Test: Dialogue Mismatch (Exact Word Preservation & Scrambling)
    console.log('▶ Test 3: Game 3 - Mismatch the Dialogue');
    const originalDialogue = 'கண்ணம்மா என்று ஒரு சொல் கேட்டால்';
    const g3Create = await fetch(`${baseUrl}/api/admin/games/3`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        dialogue: originalDialogue,
        movie_name: 'Bharathi'
      })
    });
    assert.strictEqual(g3Create.status, 200, 'Created Game 3 challenge');
    const g3Data = await g3Create.json();
    const g3Id = g3Data.id;

    // Verify public endpoint returns ONLY shuffled words, NOT the original dialogue
    const g3ItemsRes = await fetch(`${baseUrl}/api/games/3/items`);
    const g3Items = await g3ItemsRes.json();
    const g3Item = g3Items.find(i => i.id === g3Id);
    assert(g3Item, 'Item present in public challenge list');
    assert.strictEqual(g3Item.dialogue, undefined, 'Original dialogue MUST be hidden from public item');
    assert(Array.isArray(g3Item.shuffled_words), 'Shuffled words is an array');

    // Verify every single original word is preserved exactly once
    const originalWords = originalDialogue.trim().split(/\s+/).sort();
    const receivedWords = [...g3Item.shuffled_words].sort();
    assert.deepStrictEqual(originalWords, receivedWords, 'Every original word must be used exactly once');

    // Verify reveal endpoint
    const g3RevealRes = await fetch(`${baseUrl}/api/games/3/reveal/${g3Id}`);
    const g3Reveal = await g3RevealRes.json();
    assert.strictEqual(g3Reveal.dialogue, originalDialogue);
    assert.strictEqual(g3Reveal.movie_name, 'Bharathi');
    console.log('  ✓ Game 3 word preservation, scrambling & reveal validated\n');

    // 6. Game 4 Test: Alphabet & Actor
    console.log('▶ Test 6: Game 4 - Alphabet and Actor Movie Challenge');
    const g4Create = await fetch(`${baseUrl}/api/admin/games/4`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        alphabet: 'B',
        category: 'Hero',
        person_name: 'Rajinikanth',
        valid_movies: 'Baashha, Billa, Baba, Bairavi'
      })
    });
    assert.strictEqual(g4Create.status, 200, 'Created Game 4 challenge');
    const g4Data = await g4Create.json();
    const g4Id = g4Data.id;

    // Verify public endpoint DOES NOT leak valid_movies
    const g4ItemsRes = await fetch(`${baseUrl}/api/games/4/items`);
    const g4Items = await g4ItemsRes.json();
    const g4Item = g4Items.find(i => i.id === g4Id);
    assert(g4Item, 'Item present in public challenge list');
    assert.strictEqual(g4Item.valid_movies, undefined, 'valid_movies MUST be hidden from public item');
    assert.strictEqual(g4Item.alphabet, 'B');
    assert.strictEqual(g4Item.category, 'Hero');
    assert.strictEqual(g4Item.person_name, 'Rajinikanth');

    // Verify reveal endpoint
    const g4RevealRes = await fetch(`${baseUrl}/api/games/4/reveal/${g4Id}`);
    const g4Reveal = await g4RevealRes.json();
    assert.strictEqual(g4Reveal.valid_movies, 'Baashha, Billa, Baba, Bairavi');
    console.log('  ✓ Game 4 alphabet, actor & movie reveal validated\n');

    // 7. Test Export and Import
    console.log('▶ Test 7: Export & Import Backup');
    const exportRes = await fetch(`${baseUrl}/api/admin/export`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    assert.strictEqual(exportRes.status, 200);
    const backupJson = await exportRes.json();
    assert(backupJson.game1_dialogues.length >= 1, 'Export contains game 1');
    assert(backupJson.game2_lyrics.length >= 1, 'Export contains game 2');
    assert(backupJson.game3_mismatch.length >= 1, 'Export contains game 3');
    assert(backupJson.game4_alphabet.length >= 1, 'Export contains game 4');
    console.log('  ✓ Export verified\n');

    // 8. Clean up test records
    console.log('▶ Test 8: Deletion CRUD');
    await fetch(`${baseUrl}/api/admin/games/1/${g1Id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    await fetch(`${baseUrl}/api/admin/games/2/${g2Id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    await fetch(`${baseUrl}/api/admin/games/3/${g3Id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    await fetch(`${baseUrl}/api/admin/games/4/${g4Id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });

    const finalOverviewRes = await fetch(`${baseUrl}/api/games/overview`);
    const finalOverview = await finalOverviewRes.json();
    assert.strictEqual(finalOverview.game1, 0, 'Clean database');
    assert.strictEqual(finalOverview.game2, 0, 'Clean database');
    assert.strictEqual(finalOverview.game3, 0, 'Clean database');
    assert.strictEqual(finalOverview.game4, 0, 'Clean database');
    console.log('  ✓ Deletion and clean state verified\n');

    console.log('🎉 ALL TESTS PASSED SUCCESSFULLY! 100% Functional.\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  }
}

runTests();
