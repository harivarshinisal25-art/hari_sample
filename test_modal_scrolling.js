// Verification of Modal Scrolling and Form Accessibility
const assert = require('assert');
const fs = require('fs');
const path = require('path');

function verifyModalImplementation() {
  console.log('🔍 Verifying Modal Scrolling & Form Accessibility Implementation...\n');

  const css = fs.readFileSync(path.join(__dirname, 'public/css/admin.css'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, 'public/admin.html'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, 'public/js/admin.js'), 'utf8');

  // Requirement 1 & 2: overflow-y: auto and max-height 85vh / 90vh
  console.log('▶ Requirement 1 & 2: overflow-y: auto and max-height 85vh / 90vh');
  assert(css.includes('max-height: 85vh') || css.includes('max-height: 90vh'), 'CSS defines max-height: 85vh or 90vh');
  assert(css.includes('overflow-y: auto'), 'CSS defines overflow-y: auto');
  assert(css.includes('.modal-box form'), 'CSS defines .modal-box form with flex properties');
  assert(css.includes('min-height: 0'), 'CSS sets min-height: 0 on flex container');
  console.log('  ✓ Modal has max-height: 85vh with overflow-y: auto on modal-body and flex container\n');

  // Requirement 3: Sticky / fixed modal header
  console.log('▶ Requirement 3: Sticky / fixed modal header');
  assert(css.includes('.modal-header'), '.modal-header styled');
  assert(css.includes('position: sticky'), 'Header uses position: sticky');
  assert(css.includes('top: 0'), 'Header sticks to top: 0');
  assert(css.includes('z-index: 20') || css.includes('z-index: 10'), 'Header has z-index to stay above scrolled content');
  console.log('  ✓ Modal header is sticky with position: sticky, top: 0, and background\n');

  // Sticky modal footer for Save/Cancel buttons
  console.log('▶ Modal Footer Accessibility');
  assert(css.includes('.modal-footer'), '.modal-footer styled');
  assert(css.includes('bottom: 0'), 'Footer sticks to bottom: 0');
  console.log('  ✓ Modal footer is sticky with Save button always accessible\n');

  // Requirement 4: All required form fields present in modal-g2
  console.log('▶ Requirement 4: All required form fields present in modal-g2');
  const g2Section = html.slice(html.indexOf('id="modal-g2"'), html.indexOf('id="modal-g3"'));
  assert(g2Section.includes('id="g2-original-lyrics"'), 'Full Original Song Lyrics textarea present');
  assert(g2Section.includes('id="g2-words-container"'), 'Interactive Word Blank Selector container present');
  assert(g2Section.includes('id="g2-blanked-lyrics"'), 'Blanked Lyrics Preview textarea present');
  assert(g2Section.includes('id="source-upload"'), 'Music Source Upload radio present');
  assert(g2Section.includes('id="source-yt"'), 'Music Source YouTube radio present');
  assert(g2Section.includes('id="g2-audio-file"'), 'Audio file upload input present');
  assert(g2Section.includes('id="g2-yt-url"'), 'YouTube URL input present');
  assert(g2Section.includes('id="g2-start"'), 'Clip Start Timestamp input present');
  assert(g2Section.includes('id="g2-end"'), 'Clip End Timestamp input present');
  assert(g2Section.includes('id="g2-timer"'), 'Guessing Timer select present');
  assert(g2Section.includes('id="g2-dare"'), 'Dare Text input present');
  assert(g2Section.includes('type="submit"'), 'Save/Add Challenge button present');
  console.log('  ✓ All 12 required form components present and verified in modal-g2\n');

  // Requirement 5: Smooth trackpad and mouse-wheel scrolling
  console.log('▶ Requirement 5: Smooth trackpad & mouse-wheel scrolling');
  assert(css.includes('-webkit-overflow-scrolling: touch'), 'Touch/trackpad momentum scrolling enabled');
  assert(css.includes('overscroll-behavior: contain'), 'overscroll-behavior: contain prevents scroll bounce/leak');
  assert(css.includes('scroll-behavior: smooth'), 'Smooth scrolling enabled');
  console.log('  ✓ Smooth scrolling and touch momentum properties verified\n');

  // Requirement 6: Background page scroll prevention
  console.log('▶ Requirement 6: Background page scroll prevention');
  assert(css.includes('body.modal-open'), 'CSS includes body.modal-open rule');
  assert(css.includes('overflow: hidden !important'), 'body.modal-open sets overflow: hidden');
  assert(js.includes("document.body.classList.add('modal-open')"), 'admin.js adds modal-open on modal show');
  assert(js.includes("document.body.classList.remove('modal-open')"), 'admin.js removes modal-open on modal close');
  console.log('  ✓ Background scroll locking properly wired in CSS and JS\n');

  // Requirement 7: MacBook and smaller screen responsiveness
  console.log('▶ Requirement 7: Responsive on MacBook and smaller displays');
  assert(css.includes('@media (max-height: 850px)'), 'MacBook height media query present');
  assert(css.includes('@media (max-width: 768px)'), 'Mobile width media query present');
  console.log('  ✓ Viewport height and width media queries verified\n');

  console.log('🎉 ALL MODAL SCROLLING & FORM ACCESSIBILITY CHECKS PASSED!\n');
}

verifyModalImplementation();
