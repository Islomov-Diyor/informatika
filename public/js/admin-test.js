let questionCount = 0;

function addQuestion() {
  const idx = questionCount++;
  const container = document.getElementById('questions-container');
  const div = document.createElement('div');
  div.className = 'bg-white rounded-2xl border border-gray-100 shadow-sm p-6';
  div.id = `question-${idx}`;
  div.innerHTML = `
    <div class="flex items-center justify-between mb-4">
      <h3 class="font-semibold text-gray-800 text-sm">Savol ${idx + 1}</h3>
      <button type="button" onclick="removeQuestion(${idx})" class="text-red-400 hover:text-red-600 text-xs">O'chirish</button>
    </div>
    <div class="space-y-4">
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-1.5">Savol matni *</label>
        <input type="text" name="questions[${idx}][questionText]" required
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Savol yozing..." />
      </div>
      <div>
        <label class="block text-xs font-medium text-gray-600 mb-1.5">Ball</label>
        <input type="number" name="questions[${idx}][points]" value="1" min="1"
          class="w-24 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
      </div>
      <div>
        <div class="flex items-center justify-between mb-2">
          <label class="block text-xs font-medium text-gray-600">Javob variantlari (to'g'ri javobni belgilang)</label>
          <button type="button" onclick="addOption(${idx})" class="text-xs text-indigo-600 hover:underline">+ Variant</button>
        </div>
        <div id="options-${idx}" class="space-y-2"></div>
      </div>
    </div>
  `;
  container.appendChild(div);
  // Add 4 default options
  for (let i = 0; i < 4; i++) addOption(idx);
}

function addOption(qIdx) {
  const container = document.getElementById(`options-${qIdx}`);
  const optIdx = container.children.length;
  const div = document.createElement('div');
  div.className = 'flex items-center gap-3';
  div.innerHTML = `
    <input type="radio" name="questions[${qIdx}][correctOption]" value="${optIdx}"
      class="w-4 h-4 text-indigo-600 cursor-pointer" />
    <input type="text" name="questions[${qIdx}][options][${optIdx}][text]" required
      placeholder="Variant ${optIdx + 1}"
      class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
  `;
  container.appendChild(div);
}

function removeQuestion(idx) {
  const el = document.getElementById(`question-${idx}`);
  if (el) el.remove();
}

// Add first question by default
document.addEventListener('DOMContentLoaded', () => {
  addQuestion();
});
