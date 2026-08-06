import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync('index.html', 'utf8');
for (const id of ['studioView', 'sessionForm', 'focusPreset', 'inductionDuration', 'bodyScan', 'repeatSpeech', 'sessionConsent', 'immersive', 'exitSession', 'guide']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`Нет обязательного элемента #${id}`);
}

const context = {};
vm.createContext(context);
vm.runInContext(`${fs.readFileSync('content.js', 'utf8')}; ${fs.readFileSync('vocabulary-extra.js', 'utf8')}; ${fs.readFileSync('vocabulary-more.js', 'utf8')}; ${fs.readFileSync('vocabulary-medical.js', 'utf8')}; this.result = { WORDS, LESSONS };`, context);
const { WORDS, LESSONS } = context.result;
if (WORDS.length !== 270) throw new Error(`Ожидалось 270 слов, получено ${WORDS.length}`);
if (LESSONS.length !== 16) throw new Error('Ожидалось 16 грамматических тем');
if (new Set(WORDS.map((word) => word.id)).size !== WORDS.length) throw new Error('Найдены повторяющиеся идентификаторы слов');
for (const word of WORDS) {
  for (const field of ['id', 'cyr', 'lat', 'cyrAccent', 'latAccent', 'ru']) {
    if (!word[field]) throw new Error(`У ${word.id || 'слова'} отсутствует ${field}`);
  }
}
for (const lesson of LESSONS) {
  for (const id of lesson.words) if (!WORDS.some((word) => word.id === id)) throw new Error(`Неизвестное слово ${id}`);
}
console.log(`OK: ${WORDS.length} слов, ${LESSONS.length} тем, обязательный UI присутствует`);
