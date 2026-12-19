// Переносит статьи, которых НЕТ в core-slugs.txt, из src/content/docs в папку-архив.
// Ничего не удаляет: файлы просто перемещаются (их можно вернуть обратно).
//
// Запуск из папки проекта:
//   node prune-to-core.mjs            — только показать, что будет перенесено (ничего не трогает)
//   node prune-to-core.mjs --go       — перенести на самом деле
//   node prune-to-core.mjs --go --archive "D:\lada-archive"   — свой путь архива
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const GO = args.includes('--go');
const ai = args.indexOf('--archive');
const DOCS = path.resolve('src/content/docs');
const ARCHIVE = path.resolve(ai >= 0 && args[ai + 1] ? args[ai + 1] : '../lada-archive');
const LIST = path.resolve('core-slugs.txt');

if (!fs.existsSync(DOCS)) { console.error('Нет папки', DOCS, '— запускайте из корня проекта'); process.exit(1); }
if (!fs.existsSync(LIST)) { console.error('Нет файла core-slugs.txt рядом со скриптом'); process.exit(1); }
if (ARCHIVE.startsWith(DOCS)) { console.error('Архив не должен лежать внутри src/content/docs'); process.exit(1); }

const keep = new Set(fs.readFileSync(LIST, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean));
const files = fs.readdirSync(DOCS).filter(f => f.endsWith('.md'));
const toMove = files.filter(f => !keep.has(f.replace(/\.md$/, '')));
const present = new Set(files.map(f => f.replace(/\.md$/, '')));
const missing = [...keep].filter(s => !present.has(s));

console.log(`Статей в папке: ${files.length}`);
console.log(`В списке «ядра»: ${keep.size} (из них найдено в папке: ${keep.size - missing.length})`);
console.log(`Останется: ${files.length - toMove.length}`);
console.log(`Будет перенесено в архив: ${toMove.length}`);
if (missing.length) console.log(`Не найдено файлов из списка: ${missing.length} (примеры: ${missing.slice(0, 5).join(', ')})`);

if (!GO) { console.log('\nЭто пробный запуск. Для переноса добавьте --go'); process.exit(0); }
if (keep.size - missing.length < 100) { console.error('Слишком мало файлов ядра найдено — остановлено для безопасности'); process.exit(1); }

fs.mkdirSync(ARCHIVE, { recursive: true });
let n = 0;
for (const f of toMove) {
  fs.renameSync(path.join(DOCS, f), path.join(ARCHIVE, f));
  if (++n % 2000 === 0) console.log('...перенесено', n);
}
console.log(`Готово. Перенесено: ${n}. Архив: ${ARCHIVE}`);
