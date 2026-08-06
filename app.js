const $ = (q) => document.querySelector(q);
const state = JSON.parse(localStorage.getItem('serbian-progress') || '{"known":[],"completed":[],"attempts":0}');
let deck = [...WORDS];
let cardIndex = 0;
let sessionMaterial = [...WORDS];
let audioContext;
let sessionTimers = [];
const save = () => localStorage.setItem('serbian-progress', JSON.stringify(state));

function showView(name) {
  document.querySelectorAll('.view').forEach((view) => view.hidden = true);
  document.querySelectorAll('nav button').forEach((button) => button.classList.toggle('nav-active', button.dataset.view === name));
  $(`#${name}View`).hidden = false;
  if (name === 'cards') renderCard();
  if (name === 'progress') renderProgress();
  scrollTo({ top: 0, behavior: 'smooth' });
}

function renderLessons(filter = 'Все') {
  const list = filter === 'Все' ? LESSONS : LESSONS.filter((lesson) => lesson.level === filter);
  $('#lessonGrid').innerHTML = list.map((lesson) => `<article class="lesson ${state.completed.includes(lesson.id) ? 'done' : ''}" data-id="${lesson.id}"><span>${lesson.number}</span><small>${lesson.level}</small><h3>${lesson.title}</h3><p>${lesson.description}</p><b>${lesson.duration} мин →</b></article>`).join('');
  document.querySelectorAll('.lesson').forEach((card) => card.onclick = () => openLesson(card.dataset.id));
}

function openLesson(id) {
  const lesson = LESSONS.find((item) => item.id === id);
  showView('lesson');
  $('#lessonContent').innerHTML = `<div class="lesson-title"><small>УРОК ${lesson.number} · ${lesson.level}</small><h1>${lesson.title}</h1><p>${lesson.description}</p></div>${lesson.sections.map((section) => `<article class="theory"><h2>${section.heading}</h2>${section.body}</article>`).join('')}<div class="lesson-words"><h2>Слова урока</h2>${WORDS.filter((word) => lesson.words.includes(word.id)).map(wordRow).join('')}</div><button class="primary complete">${state.completed.includes(id) ? 'Урок пройден ✓' : 'Отметить пройденным'}</button>`;
  $('.complete').onclick = () => { if (!state.completed.includes(id)) state.completed.push(id); save(); openLesson(id); };
}

function wordRow(word) {
  return `<div class="word-row"><div><b>${word.cyr}</b><span>${word.lat}</span></div><div class="accent">${word.cyrAccent} · ${word.latAccent}</div><strong>${word.ru}</strong></div>`;
}

function renderCard() {
  const word = deck[cardIndex % deck.length];
  const script = document.querySelector('[name=script]:checked').value;
  $('#cardCount').textContent = `${cardIndex + 1} / ${deck.length}`;
  $('#cardCategory').textContent = word.category;
  $('#cardWord').textContent = script === 'cyr' ? word.cyr : script === 'lat' ? word.lat : `${word.cyr} · ${word.lat}`;
  $('#cardAccent').textContent = script === 'cyr' ? word.cyrAccent : script === 'lat' ? word.latAccent : `${word.cyrAccent} · ${word.latAccent}`;
  $('#cardAnswer').innerHTML = `<strong>${word.ru}</strong>${word.note ? `<p>${word.note}</p>` : ''}`;
  $('#cardAnswer').hidden = true; $('#rating').hidden = true; $('#revealBtn').hidden = false;
}

function rate(kind) {
  const word = deck[cardIndex % deck.length];
  state.attempts += 1;
  if (kind === 'know' && !state.known.includes(word.id)) state.known.push(word.id);
  if (kind === 'again') deck.splice(Math.min(cardIndex + 2, deck.length), 0, word);
  cardIndex = (cardIndex + 1) % deck.length; save(); renderCard();
}

function renderProgress() {
  $('#knownStat').textContent = state.known.length; $('#lessonStat').textContent = state.completed.length; $('#attemptStat').textContent = state.attempts;
}

function parseMaterial(name, text) {
  if (name.endsWith('.json')) {
    const rows = JSON.parse(text);
    if (!Array.isArray(rows)) throw new Error('JSON должен содержать массив');
    return rows.map((row, i) => ({id:`upload-${i}`, cyr:row.cyr || row.word, lat:row.lat || row.word, cyrAccent:row.cyrAccent || row.accent || row.cyr || row.word, latAccent:row.latAccent || row.accent || row.lat || row.word, ru:row.ru || row.translation})).filter(row => row.cyr && row.ru);
  }
  return text.split(/\r?\n/).filter(Boolean).map((line, i) => {
    const parts = line.includes(',') ? line.split(',') : line.split(/\s*[=;\t]\s*/);
    if (parts.length >= 4) return {id:`upload-${i}`,cyr:parts[0],lat:parts[1],cyrAccent:parts[2],latAccent:parts[2],ru:parts.slice(3).join(',')};
    if (parts.length >= 2) return {id:`upload-${i}`,cyr:parts[0],lat:parts[0],cyrAccent:parts[0],latAccent:parts[0],ru:parts.slice(1).join(' ')};
    return null;
  }).filter(Boolean);
}

function speak(text) {
  if (!$('#ttsEnabled').checked || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'sr-RS'; utterance.rate = .78;
  speechSynthesis.speak(utterance);
}

function startTone() {
  if (!$('#toneEnabled').checked) return;
  audioContext = new AudioContext();
  const gain = audioContext.createGain(); gain.gain.value = .018;
  [0, Number($('#beatFrequency').value)].forEach((offset, channel) => {
    const oscillator = audioContext.createOscillator();
    const pan = audioContext.createStereoPanner();
    oscillator.frequency.value = Number($('#carrierFrequency').value) + offset; pan.pan.value = channel ? 1 : -1;
    oscillator.connect(pan).connect(gain); oscillator.start();
  });
  gain.connect(audioContext.destination);
}

function later(fn, delay) { sessionTimers.push(setTimeout(fn, delay)); }
function stopImmersive() {
  sessionTimers.forEach((timer) => { clearTimeout(timer); clearInterval(timer); });
  sessionTimers = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  audioContext?.close(); audioContext = null;
  $('#immersive').hidden = true; document.body.style.overflow = '';
}
function startImmersive(event) {
  event.preventDefault();
  if (!$('#sessionForm').reportValidity()) return;
  sessionMaterial = sessionMaterial.slice(0, Number($('#sessionCount').value));
  if ($('#randomOrder').checked) sessionMaterial = [...sessionMaterial].sort(() => Math.random() - .5);
  $('#immersive').hidden = false; document.body.style.overflow = 'hidden';
  $('#pulse').hidden = false; $('#learningCard').hidden = true; $('#recallBox').hidden = true;
  $('#pulse').style.animationDuration = `${$('#visualPeriod').value}s`;
  startTone();
  let remaining = Number($('#inductionDuration').value);
  const preparation = [
    'Устройтесь устойчиво. Проверьте, что можете остановиться в любой момент.',
    'Смягчите взгляд и следуйте медленному движению круга.',
    'Расслабьте лоб, челюсть и плечи. Дышите без усилия.',
    'Переведите внимание к ладоням, животу и стопам.',
    'Сформулируйте цель: увидеть, услышать и затем вспомнить материал.'
  ];
  let promptIndex = 0;
  $('#sessionInstruction').textContent = preparation[0];
  if ($('#bodyScan').checked) {
    const promptTimer = setInterval(() => { promptIndex = Math.min(promptIndex + 1, preparation.length - 1); $('#sessionInstruction').textContent = preparation[promptIndex]; }, Math.max(12000, remaining * 200));
    sessionTimers.push(promptTimer);
  }
  const countdown = setInterval(() => {
    remaining -= 1; $('#sessionTimer').textContent = `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
    if (remaining <= 0) clearInterval(countdown);
  }, 1000);
  sessionTimers.push(countdown); later(() => runPresentation(0), Number($('#inductionDuration').value) * 1000);
}
function displayWord(word) {
  const script = $('#sessionScript').value;
  $('#learningWord').textContent = script === 'cyr' ? word.cyr : script === 'lat' ? word.lat : `${word.cyr} · ${word.lat}`;
  $('#learningAccent').textContent = `${word.cyrAccent} · ${word.latAccent}`;
  $('#learningTranslation').textContent = word.ru;
  speak(script === 'lat' ? word.lat : word.cyr);
}
function runPresentation(index) {
  if (index >= sessionMaterial.length) { startRecall(0); return; }
  $('#sessionPhase').textContent = 'Предъявление материала'; $('#sessionTimer').textContent = '';
  $('#pulse').hidden = true; $('#learningCard').hidden = false;
  $('#learningIndex').textContent = `${index + 1} / ${sessionMaterial.length}`;
  displayWord(sessionMaterial[index]);
  if ($('#repeatSpeech').checked) later(() => displayWord(sessionMaterial[index]), 2300);
  later(() => runPresentation(index + 1), $('#repeatSpeech').checked ? 6500 : 4500);
}
function startRecall(index) {
  if (index >= sessionMaterial.length) {
    $('#sessionPhase').textContent = 'Сессия завершена';
    $('#recallBox').innerHTML = '<h2>Готово</h2><p>Повторите материал завтра, а затем через неделю.</p><button class="primary" onclick="stopImmersive()">Вернуться</button>';
    return;
  }
  $('#learningCard').hidden = true; $('#recallBox').hidden = false; $('#sessionPhase').textContent = 'Распаковка';
  $('#recallWord').textContent = `${sessionMaterial[index].cyr} · ${sessionMaterial[index].lat}`;
  $('#recallInput').value = ''; $('#recallResult').textContent = ''; $('#recallInput').focus();
  $('#checkRecall').onclick = () => {
    const answer = $('#recallInput').value.trim().toLowerCase();
    const expected = sessionMaterial[index].ru.toLowerCase();
    const correct = answer && (expected.includes(answer) || answer.includes(expected));
    $('#recallResult').textContent = correct ? 'Верно' : `Ответ: ${sessionMaterial[index].ru}`;
    state.attempts += 1; save(); later(() => startRecall(index + 1), 1200);
  };
}

const levels = ['Все', ...new Set(LESSONS.map((lesson) => lesson.level))];
$('#filters').innerHTML = levels.map((level) => `<button class="${level === 'Все' ? 'active' : ''}">${level}</button>`).join('');
$('#filters').onclick = (event) => { if (event.target.tagName !== 'BUTTON') return; document.querySelectorAll('#filters button').forEach((b) => b.classList.remove('active')); event.target.classList.add('active'); renderLessons(event.target.textContent); };
document.querySelectorAll('nav button').forEach((button) => button.onclick = () => showView(button.dataset.view));
document.querySelectorAll('[name=script]').forEach((radio) => radio.onchange = renderCard);
$('#continueBtn').onclick = () => $('#studioView').scrollIntoView({ behavior: 'smooth' });
$('#backBtn').onclick = () => showView('learn');
$('#revealBtn').onclick = () => { $('#cardAnswer').hidden = false; $('#rating').hidden = false; $('#revealBtn').hidden = true; };
document.querySelectorAll('[data-rate]').forEach((button) => button.onclick = () => rate(button.dataset.rate));
$('#guideBtn').onclick = () => $('#guide').showModal(); $('#closeGuide').onclick = () => $('#guide').close();
$('#resetBtn').onclick = () => { if (confirm('Удалить весь сохранённый прогресс?')) { state.known = []; state.completed = []; state.attempts = 0; save(); renderProgress(); renderLessons(); } };
$('#materialFile').onchange = async (event) => {
  try {
    const file = event.target.files[0]; if (!file) return;
    const parsed = parseMaterial(file.name.toLowerCase(), await file.text());
    if (!parsed.length) throw new Error('не найдены пары');
    if (parsed.length > 10000) throw new Error('максимум 10 000 элементов');
    sessionMaterial = parsed; $('#sessionCount').max = parsed.length;
    $('#sessionCount').value = Math.min(10, parsed.length);
    $('#fileStatus').textContent = `Загружено: ${parsed.length} элементов`;
  } catch (error) { $('#fileStatus').textContent = `Ошибка: ${error.message}`; }
};
$('#beatFrequency').oninput = () => $('#beatOutput').value = $('#beatFrequency').value;
$('#carrierFrequency').oninput = () => $('#carrierOutput').value = $('#carrierFrequency').value;
$('#visualPeriod').oninput = () => { $('#visualOutput').value = $('#visualPeriod').value; $('#visualHz').value = (1 / Number($('#visualPeriod').value)).toFixed(3); };
$('#focusPreset').onchange = () => {
  const preset = $('#focusPreset').value;
  const values = preset === 'deep' ? [180, 6, 10, true] : preset === 'calm' ? [220, 10, 12, true] : [220, 10, 12, false];
  $('#carrierFrequency').value = values[0]; $('#beatFrequency').value = values[1]; $('#visualPeriod').value = values[2]; $('#toneEnabled').checked = values[3];
  $('#carrierFrequency').oninput(); $('#beatFrequency').oninput(); $('#visualPeriod').oninput();
};
$('#sessionForm').onsubmit = startImmersive; $('#exitSession').onclick = stopImmersive;
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('#immersive').hidden) stopImmersive(); });
renderLessons();
