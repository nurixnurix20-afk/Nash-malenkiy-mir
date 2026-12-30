// Run from the repository root with node tests/roles.js
const { strict: assert } = require("node:assert");
const fs = require("node:fs");
const vm = require("node:vm");
const context = vm.createContext({ document: { addEventListener() {} } });
const load = (name) =>
  vm.runInContext(fs.readFileSync(name.toLowerCase() + ".js", "utf8") + "\n" + name, context);
const Letters = load("Letters"),
  Director = load("Director");
function make(to, theme) {
  const d = { to, theme, husband: "Марат", wife: "Саида" };
  return Object.assign(d, Letters.build(d));
}
const signature = (d) => (d.to === "wife" ? "Твой Марат" : "Твоя Саида");
function verify(d) {
  const wife = d.to === "wife";
  assert(d.letter.endsWith(signature(d)));
  const combined = JSON.stringify(d);
  assert(!/\{[а-я0-9]+\}/.test(combined));
  assert(!combined.includes(wife ? "Твоя Саида" : "Твой Марат"));
  if (!wife) assert.doesNotMatch(combined, /букет|для жены|любимая|твой муж/i);
  for (const [ch, gesture] of [
    wife ? "bouquet" : "tea",
    "lean",
    wife ? "umbrella" : "scarf",
    "warm",
    "hug",
  ].entries()) {
    const s = Director.scene(d, ch);
    assert.equal(s.gesture, gesture);
    assert.equal(s.giver, wife ? 0 : 1);
    assert(s.words);
    if (!wife) assert.doesNotMatch(s.words, /букет|цветы|любимая/i);
  }
  assert.equal(Director.scene({ ...d, seasonal: false }, 2).gesture, "umbrella");
  assert.equal(Director.scene({ ...d, gentle: true }, 4).gesture, "");
}
for (const to of ["husband", "wife"]) {
  const other = to === "wife" ? "husband" : "wife";
  for (const theme of [0, 1, 2, 3, 4, 5, to === "wife" ? 7 : 6]) {
    const d = make(to, theme);
    verify(d);
    const saved = d.letter;
    const undo = new Map(d.memories.map((m, i) => [i, { ...m }]));
    d.letter = Letters.alternateLetter(d);
    for (let i = 0; i < 8; i++) {
      for (let turn = 0; turn < 8; turn++) {
        d.memories[i] = Letters.another(d, i);
        verify(d);
      }
    }
    const original = Letters.update(d, { to: other }, saved, undo);
    assert(original.endsWith(signature(d)));
    assert.deepEqual([...undo.values()], structuredClone(Letters.build(d).memories));
    verify(d);
    Letters.update(d, { to });
    verify(d);
  }
}
const personal = make("wife", 3);
Object.assign(personal.memories[0], {
  title: "Заголовок",
  caption: "Только мы знаем",
  date: "2020-05-04",
  photo: "image",
  audio: "voice",
});
const kept = { ...personal.memories[0] };
personal.letter = "Авторский текст";
Letters.update(personal, { to: "husband" });
assert.deepEqual({ ...personal.memories[0] }, kept);
assert.equal(personal.letter, "Авторский текст");
const legacy = make("husband", 3);
legacy.memories[0] = make("wife", 3).memories[0];
assert.match(legacy.memories[0].caption, /букет/);
Letters.restore(legacy);
assert.equal(legacy.memories[0].title, "Чай без повода");
console.log(
  "PASS 14 recipient/occasion combinations, 896 alternate cards, scene directions, undo, migration and custom content",
);
