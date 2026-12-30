"use strict";
// The first find belongs to the sender's story, even in the album and on a second visit.
const Tea = (() => {
  const husband = (s) => s.to === "husband";
  const label = (i, s = data) => (i === 0 && husband(s) ? "чашку" : finds[i]);
  const porcelain = (
    full = true,
  ) => `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 42 39" shape-rendering="crispEdges">
  <g fill="#512838">
    <path d="M1 30h39v4h-5v2H8v-2H3v-2H1z"/>
    <path d="M4 13h3v-2h22v2h3v2h6v2h2v7h-3v2h-6v2h-3v3h-5v2H12v-2H8v-3H6v-5H4zm28 6v5h3v-2h2v-3z" fill-rule="evenodd"/>
  </g>
  <path fill="#d78a51" d="M31 17h6v1h-5v6h-2v-6h1zM4 31h33v2h-5v2H10v-2H4z"/>
  <path fill="#ffedb9" d="M6 31h29v2H6zM5 15h25v7h-2v5h-3v2h-3v2H13v-2H9v-3H7v-4H5z"/>
  <path fill="#c88668" d="M25 19h5v4h-2v4h-3v2h-4v1h-8v-1h5v-2h5v-2h2z"/>
  <path fill="#ffca70" d="M6 14h23v4H6zM8 12h19v2H8z"/>
  <path fill="${full ? "#95362a" : "#e8af83"}" d="M7 15h21v2H7zM10 14h15v1H10z"/>
  <path fill="#fff7db" d="M10 15h6v1h-6zm-2 4h3v6H8z"/>
  <path fill="#c63f45" d="M14 21h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z"/>
  <path fill="#ffefb5" d="M9 29h15v1H9z"/>
  <g fill="white" opacity=".94" class="vapour"><path d="M13 10h-2V7H9V4h2V2h2v3h-2v2h2zm8 0h-2V8h-2V5h2V2h2V0h2v3h-2v3h-2v1h2zm6-1h-2V7h-1V5h2v2h1z"/></g></svg>`;
  const cup = porcelain(),
    cupIcon = '<span class="item porcelain">' + cup + "</span>";
  const token = (i, s = data) => (i === 0 && husband(s) ? cupIcon : item(i));
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(cup);
  const kettle = `<svg class="kettle" viewBox="0 0 108 80" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="none" stroke="#432332" stroke-width="10" d="M36 40L28 25H16L9 35v14l9 10h17"/>
  <path fill="none" stroke="#f8c575" stroke-width="5" d="M36 40L28 25H16L9 35v14l9 10h17"/>
  <path fill="#442338" d="M23 33h4v-5h7v-9h9v-4h5v-4h-3V5h5V3h9v2h3v7h-4v3h7v4h10v9h5v8h4v-4h4V21h17v6h-4v12h-4v7h-5v6h-8v8h-4v5h-7v6h-5v5H39v-4h-7v-6h-6v-7h-5v-8h-2V39h4z"/>
  <path fill="#1e454d" d="M26 34h5v-4h44v5h5v9h5v-6h5V25h10v2h-3v11h-4v7h-5v4h-8v9h-5v5h-7v7H37v-6h-7v-7h-4v-8h-3v-8h3z"/>
  <path fill="#347270" d="M25 39h4v-5h6v-4h29v5h6v20h-5v6H38v-4h-8v-6h-5zM91 28h5v6h-3v5h-5v4h-3v-4h3v-4h3z"/>
  <path fill="#579f90" d="M30 39h5v-5h7v-3h12v5H44v4h-8v8h-6zM38 20h30v5H38z"/>
  <path fill="#ffc469" d="M38 22h32v3H38zM34 26h41v3H34zM40 17h24v3H40zM51 12h4v6h-4zM48 6h11v5H48zM25 46h53v2H25zM33 62h41v3H33zM38 68h32v3H38zM90 23h13v3H90z"/>
  <path fill="#fff4b7" d="M50 6h5v2h-5zM38 22h17v2H38zM35 37h6v3h-6v4h-4v-4h4zM37 68h15v2H37z"/>
  <path fill="#f3a552" d="M27 50h6v4h-6zm15 0h5v5h-5zm17 0h5v5h-5zm13 0h5v4h-5z"/>
  <g fill="#ffdd90"><path d="M36 47h3v4h3v4h-3v3h-3v-3h-3v-4h3zm16-4h3v5h4v6h-4v5h-3v-5h-4v-6h4zm15 4h3v4h3v4h-3v3h-3v-3h-3v-4h3z"/></g></svg>`;
  const herbs = [
    [
      "Мята",
      "с мятой",
      '<path fill="#276249" d="M3 5h8v3h5v6h2V9h5V7h7v10h-4v4h-8v5h-4v-6H7v-4H3z"/><path fill="#7dac44" d="M4 6h6v3h4v5H8v-2H4zm16 5h4V9h5v4h-5v4h-6v-4h2z"/><path fill="#c6d968" d="M8 9h3v3H8zm16 2h3v2h-3z"/>',
    ],
    [
      "Лимон",
      "с лимоном",
      '<path fill="#914432" d="M9 3h12v3h4v4h3v11h-3v4h-5v2H9v-3H5v-4H3V9h3V6h3z"/><circle fill="#ffae25" cx="15.5" cy="15" r="11.5"/><circle fill="#fff6ae" cx="15.5" cy="15" r="9.5"/><circle fill="#ffce30" cx="15.5" cy="15" r="8"/><path stroke="#fffad7" stroke-width="2" d="M7 15h17M15 7v16M9 9l13 13M9 21 21 9"/>',
    ],
    [
      "Ягоды",
      "с ягодами",
      '<path fill="#306348" d="M4 6h9v3h3V6h5V4h6v7H17v4h-3v-4H7z"/><path fill="#94b946" d="M7 7h6v2H7zm11 1h5V6h3v3h-8z"/><path fill="#841e3f" d="M6 11h7v3h4v-2h9v3h3v7h-4v3h-6v2h-8v-4H6v-3H3v-6h3z"/><path fill="#e6434f" d="M5 14h8v5H5zm13 1h8v5h-8zm-6 4h6v6h-6z"/><path fill="#ffa48d" d="M6 14h3v2H6zm14 1h3v2h-3zm-7 5h3v2h-3z"/>',
    ],
  ];
  function game({ root, stage, hint, done, later }) {
    root.classList.add("teaTime");
    const symbol = (i) =>
      '<svg viewBox="0 0 32 30" shape-rendering="crispEdges" aria-hidden="true">' + herbs[i][2] + "</svg>";
    stage.innerHTML =
      '<div class="teaTray">' +
      kettle +
      '<span class="teaStream"></span><span class="teaCup">' +
      porcelain(false) +
      '</span><span class="teaLeaf"></span></div><div class="teaBar">' +
      herbs
        .map(([name], i) => '<button type="button" aria-pressed="false">' + symbol(i) + name + "</button>")
        .join("") +
      '</div><button class="act-action pour" type="button" disabled>Налить чай</button>';
    let choice = null;
    const pour = stage.querySelector(".pour"),
      mug = stage.querySelector(".teaCup"),
      leaf = stage.querySelector(".teaLeaf");
    const buttons = stage.querySelectorAll(".teaBar button");
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          choice = i;
          buttons.forEach((x) => x.setAttribute("aria-pressed", x === b));
          leaf.innerHTML = symbol(i);
          hint("Чай " + herbs[i][1] + ". Нальём?");
          rustle(950, 0.1, 0.09);
          pour.disabled = false;
        }),
    );
    pour.onclick = () => {
      if (choice === null || pour.disabled) return;
      pour.disabled = true;
      buttons.forEach((b) => (b.disabled = true));
      root.classList.add("brewing");
      rustle(375, 0.64, 0.14);
      later(() => {
        mug.innerHTML = cup;
        root.classList.add("teaReady");
        done("Для тебя, " + data.husband + ".", 680);
      }, 1080);
    };
  }
  return { game, husband, label, token, image };
})();
