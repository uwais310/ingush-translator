// Текст с фото (Tesseract, модель «rus»): буква Ӏ приходит как 1, !, \, Т, П, «гп1», «щӀ».
// Строки ниже — настоящий вывод Tesseract.js 5.1.1 на снимках ингушских слов из phrases.json (шрифты DejaVu).
//   node test/ocr-palochka.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const grab = (name) => new RegExp("function " + name + "\\(s\\) \\{[\\s\\S]*?\\n\\}").exec(html)[0];
const ctx = {};
vm.createContext(ctx);
vm.runInContext(/const LOOK = [^\n]*\n/.exec(html)[0].replace("const ", "var ") + /const PAL_RE = [^\n]*\n/.exec(html)[0].replace("const ", "var ") + grab("fixPalochka") + "\n" + grab("fixOcrPalochka"), ctx);
assert.ok(/text = fixOcrPalochka\(text\)/.test(html), "фото: для ингушского текста работает fixOcrPalochka");

const expected = "хӀама тӀа дӀа Ӏа цӀи Ӏаьржа гӀа оагӀув кӀай гӀулакх чӀоагӀа зӀамига цӀагӀа маӀан бӀарг йоӀ воӀ тӀехьа".split(" ");
const ocr = {
  sans: "х!1ама т1а д1а 1а ци 1аьржа г1а\nоаг!1ув к1ай г1улакх ч1оаг1а з1амига\nщаг!1а ма!ан б1арг йо! во! т1ехьа\n",
  serif: "хТама тТа д1а Та щи Таьржа гТа\nоагТув кТай гТулакх чПоагТа з1амига\nщТагТа маТан бТарг йо! во! т1ехьа\n",
  small: "х!ама та д1а Та щи Т1аьржа г1а\nоап\\ув к1ай Пулакх ч\\оаг!а з1амига\nщ!аг!а ма!ан б1арг йо! во! т1ехьа\n",
};
const right = (t) => t.trim().split(/\s+/).filter((w, i) => w === expected[i]).length;
let before = 0, after = 0;
for (const t of Object.values(ocr)) { before += right(ctx.fixPalochka(t)); after += right(ctx.fixOcrPalochka(t)); }
assert.ok(after >= 42, `слов с Ӏ верно после правки: ${after} из ${expected.length * 3}`);
assert.ok(after > before + 15, `правка помогает: было ${before}, стало ${after}`);
assert.strictEqual(ctx.fixOcrPalochka("Кхоана лоамаш гп1оргда вай."), "Кхоана лоамаш гӀоргда вай.");
assert.strictEqual(ctx.fixOcrPalochka("щТагТа"), "цӀагӀа");
// конец предложения и обычный русский текст не трогаем
assert.strictEqual(ctx.fixOcrPalochka("Салам! Как дела? Это щётка."), "Салам! Как дела? Это щётка.");
assert.strictEqual(ctx.fixOcrPalochka("Мы в Москве. Тамара пришла"), "Мы в Москве. Тамара пришла");
console.log(`ok: Ӏ на фото — верно ${after} из ${expected.length * 3} слов (было ${before})`);
