// Фишки, как у переводчика PaydaDosh (своя реализация): перевод по предложениям с «✓ верно» и «✎ поправить»,
// словарь по нажатию на слово, субтитры .srt/.vtt, текст с фото.
//   node test/paydadosh-features.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

// разметка и обработчики на месте
for (const id of ["sents", "ok-btn", "photo", "photo-file", "subs", "subs-file"]) assert.ok(html.includes(`id="${id}"`), id);
for (const fn of ["renderSentences", "confirmOk", "pieceDict", "parseSubs", "loadTesseract"]) assert.ok(html.includes(`function ${fn}(`), fn);
// Tesseract — с точной версией и только по нажатию (не грузится вместе со страницей)
assert.ok(/tesseract\.js@\d+\.\d+\.\d+\//.test(html), "версия tesseract.js закреплена");
assert.ok(!/<script[^>]+tesseract/.test(html), "tesseract не в <script> страницы");

// чистые функции: деление на предложения и разбор субтитров
const grab = (name) => new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`).exec(html)[0];
const ctx = {}; vm.createContext(ctx);
vm.runInContext(grab("splitSentences") + "\n" + grab("parseSubs"), ctx);
assert.deepStrictEqual([...ctx.splitSentences("Доброе утро! Как дела?\nЯ дома.")], ["Доброе утро!", "Как дела?", "Я дома."]);
assert.deepStrictEqual([...ctx.splitSentences("Один. ...")], ["Один."]);
const cues = ctx.parseSubs("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.000\nДоброе\nутро!\n\n2\n00:00:03.000 --> 00:00:04.000\nПривет\n");
assert.strictEqual(cues.length, 3);
assert.deepStrictEqual([...cues[0].text], []); // заголовок WEBVTT — без реплики
assert.deepStrictEqual([...cues[1].head], ["1", "00:00:01.000 --> 00:00:02.000"]);
assert.deepStrictEqual([...cues[1].text], ["Доброе", "утро!"]);

// сервер: «верно» сохраняется отдельно, verified не ставит
const T = require("../api/translate.js");
const mem = {};
T._setStore({ async get(k) { return mem[k] === undefined ? null : JSON.parse(JSON.stringify(mem[k])); }, async setJSON(k, v) { mem[k] = JSON.parse(JSON.stringify(v)); } });
const call = (body) => new Promise((ok) => { const res = { code: 200, status(c) { this.code = c; return this; }, json(o) { ok({ code: this.code, ...o }); } }; T({ method: "POST", body }, res); });
(async () => {
  let r = await call({ action: "confirm", text: "Я дома", translation: "Со цӀагӀа ва", source: "ru", target: "inh" });
  assert.strictEqual(r.code, 200); assert.strictEqual(r.count, 1);
  assert.strictEqual(mem.confirms[0].translation, "Со цӀагӀа ва");
  assert.ok(!("verified" in mem.confirms[0]));
  r = await call({ action: "confirm", text: "Я дома", translation: "", source: "ru", target: "inh" });
  assert.strictEqual(r.code, 400);
  console.log("ok: по предложениям ✓/✎, словарь по слову, субтитры, фото");
})().catch((e) => { console.error(e); process.exit(1); });
