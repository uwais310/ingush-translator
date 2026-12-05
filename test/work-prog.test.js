// «работать»: человек — причастие и связка по классу («Мичахьа болх беш ва хьо?» — PaydaDosh), с местом —
// «Х балха ва» («Цухана со ишколе балха вар» — я тогда работал в школе, PaydaDosh).
//   node test/work-prog.test.js
const assert = require("assert");
const T = require("../api/translate.js");
const tr = (text) => new Promise((ok) => T({ method: "POST", body: { text, source: "ru", target: "inh" } }, { status() { return this; }, json: (o) => ok(o.translation) }));
(async () => {
  const want = {
    "Мой брат работает в школе.": "Са воша ишколе балха ва.",
    "Я работал в школе.": "Со ишколе балха вар.",
    "Я работаю.": "Со болх беш ва.",
    "Мама работает в школе.": "Нана ишколе балха я.",
    "Я работала в школе.": "Со ишколе балха яр.",
    // прошедшее без места: «аз болх баьб» (PaydaDosh), эргатив существительного — из текстов
    "Отец работал.": "Дас болх баьб.",
    // «мы» + будущее «идти, ехать»: «гӀоргда вай» (PaydaDosh: «Кхоана кино гӀоргда вай»)
    "Завтра мы поедем в горы.": "Кхоана лоамаш гӀоргда вай.",
    "Пойдём завтра в кино.": "Кхоана кино гӀоргда вай.",
  };
  for (const [ru, inh] of Object.entries(want)) assert.strictEqual(await tr(ru), inh, ru);
  // не человек («Почта работает» — «болх бу почтас», с эргативом) и вопрос — не трогаем
  assert.ok(!/беш|балха/.test(await tr("Почта работает.")), await tr("Почта работает."));
  assert.ok(!/вай/.test(await tr("Мы не пойдём.")), "отрицание — без «вай»");
  const back = (text) => new Promise((ok) => T({ method: "POST", body: { text, source: "inh", target: "ru" } }, { status() { return this; }, json: (o) => ok(o.translation) }));
  assert.strictEqual(await back("Со болх беш ва."), "Я работаю.");
  assert.ok(/работает/.test(await back("Из дарбанче балха ва.")) && /в больнице/.test(await back("Из дарбанче балха ва.")), await back("Из дарбанче балха ва."));
  console.log("ok: работает → болх беш ва / ишколе балха ва");
})().catch((e) => { console.error(e); process.exit(1); });
