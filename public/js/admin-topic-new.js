// ── State ──────────────────────────────────────────────
let topicId = null;
let pendingMaterials = []; // { title, type, file }
let pendingVideos    = []; // { title, youtubeUrl, duration }
let questionCount    = 0;

// ── Step navigation ────────────────────────────────────
function goStep(n) {
  document.querySelectorAll('.step-panel').forEach(p => p.classList.add('hidden'));
  document.getElementById('step-' + n).classList.remove('hidden');

  document.querySelectorAll('.step-dot').forEach(dot => {
    const s = parseInt(dot.dataset.step);
    const circle = dot.querySelector('span');
    if (s < n) {
      dot.className = dot.className.replace(/text-\w+-\d+/g, '').trim() + ' text-green-600';
      circle.className = 'w-7 h-7 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold';
      circle.innerHTML = '&#10003;';
    } else if (s === n) {
      dot.className = dot.className.replace(/text-\w+-\d+/g, '').trim() + ' text-indigo-600';
      circle.className = 'w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold';
      circle.textContent = s;
    } else {
      dot.className = dot.className.replace(/text-\w+-\d+/g, '').trim() + ' text-gray-400';
      circle.className = 'w-7 h-7 rounded-full bg-gray-200 text-gray-500 flex items-center justify-center text-xs font-bold';
      circle.textContent = s;
    }
  });
}

// ── Step 1: Save basic topic info ──────────────────────
async function saveStep1() {
  const title = document.getElementById('f-title').value.trim();
  if (!title) { showError('Mavzu nomi kiritilishi shart'); return; }

  const btn = document.getElementById('btn-step1-save');
  btn.disabled = true;
  showOverlay('Mavzu saqlanmoqda...');
  try {
    const res = await fetch('/api/topics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      credentials: 'include',
      body: JSON.stringify({
        title,
        description: document.getElementById('f-description').value.trim(),
        subject:     document.getElementById('f-subject').value.trim(),
        order:       parseInt(document.getElementById('f-order').value) || 0,
        isPublished: document.getElementById('f-published').checked
      })
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch(_) {
      throw new Error('Server HTML qaytardi. Sessiya tugagan bo\'lishi mumkin.');
    }
    if (!res.ok) throw new Error(data.error || 'Server xatosi ' + res.status);
    topicId = data._id;
    hideOverlay();
    goStep(2);
  } catch (e) {
    hideOverlay();
    btn.disabled = false;
    console.error('saveStep1 error:', e);
    if (e.message && (e.message.includes('Sessiya') || e.message.includes('HTML'))) {
      showError('Sessiya muddati tugadi. Login sahifasiga o\'tilmoqda...');
      setTimeout(() => { window.location.href = '/login'; }, 1500);
    } else {
      showError('Xatolik: ' + (e.message || 'Server bilan aloqa yo\'q'));
    }
  }
}

// ── Step 2: Materials ──────────────────────────────────
function addMaterial() {
  const title = document.getElementById('mat-title').value.trim();
  const type  = document.getElementById('mat-type').value;
  const file  = document.getElementById('mat-file').files[0];

  if (!title) { showError('Material sarlavhasi kiritilishi shart'); return; }
  if (!file)  { showError('Fayl tanlanishi shart'); return; }

  pendingMaterials.push({ title, type, file });
  renderMatList();

  document.getElementById('mat-title').value = '';
  document.getElementById('mat-file').value  = '';
}

function renderMatList() {
  const list  = document.getElementById('mat-list');
  const empty = document.getElementById('mat-empty');
  empty.classList.toggle('hidden', pendingMaterials.length > 0);
  list.innerHTML = pendingMaterials.map((m, i) => `
    <div class="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 text-sm">
      <div class="flex items-center gap-3 min-w-0">
        <span class="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-medium whitespace-nowrap">
          ${typeLabel(m.type)}
        </span>
        <span class="font-medium text-gray-700 truncate">${m.title}</span>
        <span class="text-xs text-gray-400 whitespace-nowrap">${m.file.name}</span>
      </div>
      <button onclick="removeMat(${i})" class="text-red-400 hover:text-red-600 ml-3 flex-shrink-0">&#x2715;</button>
    </div>
  `).join('');
}

function removeMat(i) {
  pendingMaterials.splice(i, 1);
  renderMatList();
}

function typeLabel(t) {
  return { lecture: "Ma'ruza", syllabus: 'Fan dasturi', lab: 'Laboratoriya', other: 'Amaliy' }[t] || t;
}

async function uploadMaterials() {
  if (!topicId) { showError('Mavzu saqlanmagan. Birinchi bosqichdan boshlang.'); return; }
  if (pendingMaterials.length === 0) { goStep(3); return; }

  showOverlay('Materiallar yuklanmoqda (0/' + pendingMaterials.length + ')...');
  let uploaded = 0;
  for (const mat of pendingMaterials) {
    const fd = new FormData();
    fd.append('title', mat.title);
    fd.append('type',  mat.type);
    fd.append('file',  mat.file);
    try {
      const res = await fetch('/api/topics/' + topicId + '/materials', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        credentials: 'include',
        body: fd
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch(_) { throw new Error('Server xatosi (HTML response)'); }
      if (!res.ok) throw new Error(data.error || 'Xatolik');
    } catch (e) {
      hideOverlay();
      console.error('uploadMaterials error:', e);
      showError('"' + mat.title + '" yuklab bo\'lmadi: ' + e.message);
      return;
    }
    uploaded++;
    document.getElementById('saving-msg').textContent =
      'Materiallar yuklanmoqda (' + uploaded + '/' + pendingMaterials.length + ')...';
  }
  hideOverlay();
  goStep(3);
}

// ── Step 3: Videos ─────────────────────────────────────
function addVideo() {
  const title    = document.getElementById('vid-title').value.trim();
  const url      = document.getElementById('vid-url').value.trim();
  const duration = document.getElementById('vid-duration').value.trim();

  if (!title) { showError('Video sarlavhasi kiritilishi shart'); return; }
  if (!url)   { showError('YouTube URL kiritilishi shart'); return; }

  pendingVideos.push({ title, youtubeUrl: url, duration });
  renderVidList();

  document.getElementById('vid-title').value    = '';
  document.getElementById('vid-url').value      = '';
  document.getElementById('vid-duration').value = '';
}

function renderVidList() {
  const list  = document.getElementById('vid-list');
  const empty = document.getElementById('vid-empty');
  empty.classList.toggle('hidden', pendingVideos.length > 0);
  list.innerHTML = pendingVideos.map((v, i) => `
    <div class="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 text-sm">
      <div class="min-w-0">
        <p class="font-medium text-gray-700 truncate">${v.title}</p>
        <p class="text-xs text-gray-400 truncate">${v.youtubeUrl}${v.duration ? ' · ' + v.duration : ''}</p>
      </div>
      <button onclick="removeVid(${i})" class="text-red-400 hover:text-red-600 ml-3 flex-shrink-0">&#x2715;</button>
    </div>
  `).join('');
}

function removeVid(i) {
  pendingVideos.splice(i, 1);
  renderVidList();
}

async function uploadVideos() {
  if (!topicId) { showError('Mavzu saqlanmagan. Birinchi bosqichdan boshlang.'); return; }
  if (pendingVideos.length === 0) { goStep(4); return; }

  showOverlay('Videolar saqlanmoqda (0/' + pendingVideos.length + ')...');
  let saved = 0;
  for (const vid of pendingVideos) {
    try {
      const res = await fetch('/api/topics/' + topicId + '/videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest'
        },
        credentials: 'include',
        body: JSON.stringify(vid)
      });
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch(_) { throw new Error('Server xatosi (HTML response)'); }
      if (!res.ok) throw new Error(data.error || 'Xatolik');
    } catch (e) {
      hideOverlay();
      console.error('uploadVideos error:', e);
      showError('"' + vid.title + '" saqlab bo\'lmadi: ' + e.message);
      return;
    }
    saved++;
    document.getElementById('saving-msg').textContent =
      'Videolar saqlanmoqda (' + saved + '/' + pendingVideos.length + ')...';
  }
  hideOverlay();
  goStep(4);
}

// ── Step 4: Test ───────────────────────────────────────
function addTestQuestion() {
  const idx = questionCount++;
  const container = document.getElementById('questions-container');
  const div = document.createElement('div');
  div.className = 'bg-gray-50 rounded-xl border border-gray-200 p-5';
  div.id = 'q-block-' + idx;
  div.innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <h4 class="text-sm font-semibold text-gray-700">Savol ${idx + 1}</h4>
      <button type="button" onclick="removeQ(${idx})" class="text-xs text-red-400 hover:text-red-600">O'chirish</button>
    </div>
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-1">Savol matni *</label>
        <input type="text" id="q-text-${idx}" placeholder="Savol yozing..."
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-1">Ball</label>
        <input type="number" id="q-pts-${idx}" value="1" min="1"
          class="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-2">Javob variantlari (to'g'risini belgilang)</label>
        <div id="opts-${idx}" class="space-y-2">
          ${[0,1,2,3].map(o => `
            <div class="flex items-center gap-3">
              <input type="radio" name="correct-${idx}" value="${o}" class="w-4 h-4 text-indigo-600 cursor-pointer" />
              <input type="text" id="opt-${idx}-${o}" placeholder="Variant ${o+1}"
                class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
  container.appendChild(div);
}

function removeQ(idx) {
  const el = document.getElementById('q-block-' + idx);
  if (el) el.remove();
}

function collectTest() {
  const title     = document.getElementById('test-title').value.trim();
  const timeLimit = parseInt(document.getElementById('test-timelimit').value) || 0;
  const passing   = parseInt(document.getElementById('test-passing').value) || 60;

  const questions = [];
  document.querySelectorAll('[id^="q-block-"]').forEach(block => {
    const idx       = block.id.replace('q-block-', '');
    const qText     = document.getElementById('q-text-' + idx) && document.getElementById('q-text-' + idx).value.trim();
    const points    = parseInt(document.getElementById('q-pts-' + idx) && document.getElementById('q-pts-' + idx).value) || 1;
    const radioSel  = block.querySelector('input[name="correct-' + idx + '"]:checked');
    const correct   = radioSel ? parseInt(radioSel.value) : 0;
    const options   = [0,1,2,3].map(o => ({
      text: (document.getElementById('opt-' + idx + '-' + o) && document.getElementById('opt-' + idx + '-' + o).value.trim()) || ''
    }));
    if (qText) questions.push({ questionText: qText, points, correctOption: correct, options });
  });

  return { title, timeLimit, passingScore: passing, questions };
}

async function saveTest() {
  if (!topicId) { showError('Mavzu saqlanmagan. Birinchi bosqichdan boshlang.'); return; }
  const testData = collectTest();
  if (!testData.title) { showError('Test sarlavhasi kiritilishi shart'); return; }
  if (testData.questions.length === 0) { showError('Kamida 1 ta savol qo\'shilishi shart'); return; }

  showOverlay('Test saqlanmoqda...');
  try {
    const res = await fetch('/api/topics/' + topicId + '/tests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
      },
      credentials: 'include',
      body: JSON.stringify(testData)
    });
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch(_) { throw new Error('Server xatosi (HTML response)'); }
    if (!res.ok) throw new Error(data.error || 'Xatolik');
    hideOverlay();
    window.location.href = '/admin/topics/' + topicId;
  } catch (e) {
    hideOverlay();
    console.error('saveTest error:', e);
    showError('Xatolik: ' + e.message);
  }
}

function finishWithoutTest() {
  if (!topicId) { showError('Mavzu saqlanmagan. Birinchi bosqichdan boshlang.'); return; }
  window.location.href = '/admin/topics/' + topicId;
}

// ── Overlay helpers ────────────────────────────────────
function showOverlay(msg) {
  document.getElementById('saving-msg').textContent = msg;
  document.getElementById('saving-overlay').classList.remove('hidden');
}
function hideOverlay() {
  document.getElementById('saving-overlay').classList.add('hidden');
}

// ── Error display ──────────────────────────────────────
function showError(msg) {
  const el = document.getElementById('inline-error');
  if (el) {
    el.textContent = msg;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 5000);
  } else {
    alert(msg);
  }
}

// ── Bind button via event listener (backup for onclick) ─
document.addEventListener('DOMContentLoaded', function () {
  const btn = document.getElementById('btn-step1-save');
  if (btn) {
    btn.addEventListener('click', saveStep1);
  }
});
