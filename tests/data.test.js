const test = require("node:test");
const assert = require("node:assert");
const { GRADE5 } = require("../data/grade5.js");
const { GRADE6 } = require("../data/grade6.js");
const { LEAP5 } = require("../data/leap5.js");

const UNITS = [...GRADE5, ...GRADE6, ...LEAP5];

const count = (from, to, fits = () => true) => Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(fits).length;
const up = (n, unit) => Math.ceil(n / unit) * unit;
const down = (n, unit) => Math.floor(n / unit) * unit;
const round = (n, unit) => down(n + unit / 2, unit);
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const sum = (list) => list.reduce((a, b) => a + b, 0);
const divisors = (n) => range(1, n).filter((d) => n % d === 0);
const arrange = (cards, size) => (size ? [...cards].flatMap((card, i) => arrange(cards.slice(0, i) + cards.slice(i + 1), size - 1).map((rest) => card + rest)) : [""]);
const only = (list) => { assert.equal(list.length, 1, `답이 하나여야 한다: ${list}`); return list; };
// 식의 _마다 네 기호를 모두 넣어 { 기호, 값 }을 구한다.
const fill = (text, used = []) => (text.includes("_")
  ? ["+", "-", "*", "/"].flatMap((sign) => fill(text.replace("_", sign), [...used, sign]))
  : [{ used: used.map((sign) => ({ "+": "+", "-": "−", "*": "×", "/": "÷" })[sign]).join(", "), value: Function(`return ${text}`)() }]);
const near = (a, b) => Math.abs(a - b) < 1e-9;
const signs = (text, value) => fill(text).filter((f) => near(f.value, value)).map((f) => f.used);
const balance = (left, right) => fill(left).flatMap((l) => fill(right).filter((r) => near(l.value, r.value)).map((r) => `왼쪽 ${l.used} / 오른쪽 ${r.used}`));

// 글자로 가린 식에 맞는지 본다. 같은 글자는 같은 숫자, 다른 글자는 다른 숫자여야 한다.
const hidden = (pattern, text) => {
  const digit = {};
  return pattern.length === text.length
    && [...pattern].every((c, i) => (/[\d. ]/.test(c) ? c === text[i] : (digit[c] ??= text[i]) === text[i]))
    && new Set(Object.values(digit)).size === Object.keys(digit).length;
};
const pairs = (left, right, pattern) => left.flatMap((a) => right.filter((b) => hidden(pattern, `${a} ${b} ${a + b}`)).map((b) => [a, b]));
const digits = (n) => sum([...String(n)].map(Number));

const choose = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));
// 선분 [x1, y1, x2, y2]로 된 그림에서 평행한 두 쌍의 선분으로 둘러싸인 평행사변형을 센다.
const parallelograms = (lines) => {
  const cross = (a, b) => (a[2] - a[0]) * (b[3] - b[1]) - (a[3] - a[1]) * (b[2] - b[0]);
  const meet = (a, b) => {
    const gap = [a[0], a[1], b[0], b[1]];
    const [s, t] = [cross(gap, b) / cross(a, b), cross(gap, a) / cross(a, b)];
    return [s, t].every((v) => v >= -1e-9 && v <= 1 + 1e-9);
  };
  const parallel = choose(lines).filter(([a, b]) => near(cross(a, b), 0));
  return choose(parallel).filter(([p, q]) => !near(cross(p[0], q[0]), 0) && p.every((a) => q.every((b) => meet(a, b)))).length;
};
const frame = (width) => [[0, 0, width, 0], [0, 1, width, 1], [0, 0, 0, 1], [width, 0, width, 1]];

// 칸 [x, y]로 된 모양을 다룬다.
const row = (y, from, to) => range(from, to).map((x) => [x, y]);
const place = (cells) => {
  const [left, top] = [0, 1].map((k) => Math.min(...cells.map((c) => c[k])));
  return cells.map(([x, y]) => `${x - left},${y - top}`).sort().join(" ");
};
const poses = (cells) => [cells, cells.map(([x, y]) => [-x, y])].flatMap((c) => range(0, 3).map((n) => range(1, n).reduce((now) => now.map(([x, y]) => [-y, x]), c)));
const linked = (cells) => {
  const seen = [cells[0]];
  for (const [x, y] of seen) seen.push(...cells.filter((c) => !seen.includes(c) && Math.abs(c[0] - x) + Math.abs(c[1] - y) === 1));
  return seen.length === cells.length;
};
// 첫 칸이 있는 쪽을 기준으로 세어 같은 방법을 두 번 세지 않는다.
const halves = (cells) => range(0, 2 ** (cells.length - 1) - 1).map((n) => cells.map((_, i) => i === 0 || ((n >> (i - 1)) & 1) === 1))
  .map((mine) => [cells.filter((_, i) => mine[i]), cells.filter((_, i) => !mine[i])])
  .filter(([a, b]) => a.length === b.length && linked(a) && linked(b) && poses(a).some((c) => place(c) === place(b))).length;
const tiles = (cells, piece) => cells.length === 0 || poses(piece).some((pose) => pose.some(([px, py]) => {
  const put = pose.map(([x, y]) => `${x - px + cells[0][0]},${y - py + cells[0][1]}`);
  const rest = cells.filter((c) => !put.includes(String(c)));
  return cells.length - rest.length === piece.length && tiles(rest, piece);
}));
// 한 변이 4인 정사각형을 자른 선을 반 바퀴 돌려도 그대로이면 두 조각이 합동이다.
const turned = (cut) => String(cut) === String(cut.map(([x, y]) => [4 - x, 4 - y]).reverse());

// 점 4개로 된 사각형을 두 대각선으로 센다. 한가운데가 같으면 평행사변형, 길이도 같으면 직사각형, 수직이면 정사각형이다.
const quads = (points, fits) => choose(choose(points)).filter(([[a, b], [c, d]]) => {
  const [p, q] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]];
  return a[0] + b[0] === c[0] + d[0] && a[1] + b[1] === c[1] + d[1] && p[0] * q[1] !== p[1] * q[0] && fits(p, q);
}).length;
const sameLength = (p, q) => p[0] ** 2 + p[1] ** 2 === q[0] ** 2 + q[1] ** 2;
const board = range(0, 2).flatMap((y) => row(y, 0, 2));
// 점을 이은 글자가 세로나 가로로 접어 겹치는지 본다. 선분의 양 끝은 순서가 없다.
const folds = (lines) => {
  const shape = (flip) => lines.map(([a, b]) => [flip(a), flip(b)].map(String).sort().join(" ")).sort().join("/");
  return [([x, y]) => [2 - x, y], ([x, y]) => [x, 2 - y]].some((flip) => shape(flip) === shape((c) => c));
};
// 켜진 자리: 위, 왼쪽 위, 오른쪽 위, 가운데, 왼쪽 아래, 오른쪽 아래, 아래
const LED = { 0: "1110111", 1: "0010010", 2: "1011101", 3: "1011011", 4: "0111010", 5: "1101011", 6: "1101111", 7: "1010010", 8: "1111111", 9: "1111011" };
const mirror = (n) => Object.keys(LED).find((k) => LED[k] === [0, 2, 1, 3, 5, 4, 6].map((i) => LED[n][i]).join(""));

// 데이터와 따로 계산한 답
const ANSWERS = {
  "5-1-1": [(12 * 5 - 8) / 4, 5000 - (900 * 3 + 1500), (12 * 4) / 6 - 3, 1500 / 5 + (1200 / 3) * 2],
  "5-1-2": [12, 36, [3, 4, 5, 6, 7, 8, 9].filter((n) => 24 % n === 0).length,
    Array.from({ length: 60 }, (_, i) => i + 1).filter((n) => n % 4 === 0 && n % 6 === 0).length],
  "5-1-3": [10 * 2 + 2, 20 + (15 - 12), (8 - 1) * 4, 84 / 12],
  "5-1-4": ["준호", [3, 4], (12 * 6) / 8, "도서관"],
  "5-1-5": [[13, 12], [11, 10], [19, 12], [17, 12]],
  "5-1-6": [((14 + 10) * 2) / 4, (12 - 2) * 8, 9 * 6 * 4, ((30 * 24) / 2) * 5, (16 * 10) / 2, ((7 + 13) * 6) / 2 / 2],
  "5-2-1": [[119.5, 120, 138, 150].filter((h) => h >= 120 && h < 150).length, Math.ceil(253 / 40),
    Math.floor(27650 / 1000) * 1000, Array.from({ length: 5000 }, (_, n) => n).find((n) => Math.round(n / 100) === 35)],
  "5-2-2": [60, [9, 2], [27, 8], (60 * 80) / 60],
  "5-2-3": [22 - 6 - 9, (5 + 8) * 2, 7 * 2, ((10 * 6) / 2) * 2],
  "5-2-4": [2.8, (15 * 4 - 23) / 10, (25 * 12 * 4) / 1000, 10000 - 3200 * 2.5],
  "5-2-5": [20 * 2 + 15 * 2 + 10 * 4 + 25, (7 + 5 + 4) * 4, 96 / 12, 1 + 3 + 4 + 6, "면 다"],
  "5-2-6": [87 * 5 - 85 * 4, (30 + 45 + 28 + 37) / 4, "~아닐 것 같다", [1, 2]],
  "6-1-1": [[7, 4], [2, 9], [7, 5], [1, 2]],
  "6-1-2": [6 * 3, (9 - 1) * 2, 5 * 6 + 8 * 3, 4 * 5 * 10],
  "6-1-3": [84 / 6 / 10, 324 / 4 / 100, 26 / 8, 126 / (7 - 1) / 10],
  "6-1-4": [`${25 - 12} : 12`, 13 / 20 > 16 / 25 ? "민지" : "준호", (15000 * 80) / 100, (30 / (120 + 30)) * 100],
  "6-1-5": [(200 * 35) / 100, (18 / 20) * 100, (500 * 30) / 100 - (400 * 25) / 100, (20 * 14) / 40],
  "6-1-6": [(12 / 2) * (8 / 2) * (6 / 2), Math.round(Math.cbrt(9 * 4 * 6)), (10 * 6 + 10 * 5 + 6 * 5) * 2, 20 * 15 * 4, (200 / 50) * (200 / 50) * (300 / 50)],
  "6-2-1": [6 / 2, (6 * 4) / 3, [6, 5], [21, 5]],
  "6-2-2": [20 - (3 + 2 + 1 + 1 + 2), 27 - (3 + 1 + 2 + 2 + 1 + 1 + 1), Math.max(1, 2) + Math.max(3, 1) + Math.max(2, 1), (5 + 3 + 1) * 15],
  "6-2-3": [36 / 4, 420 / 35, (234 - 50 * 4) / 10, Math.round((74 / 26) * 10) / 10],
  "6-2-4": [(350 / 5) * 2, "3 : 2", (56 / 7) * 4, ((45 / 9) * 5) * ((45 / 9) * 4)],
  "6-2-5": [(50 * 314 * 4) / 100, 1860 / 31, (10 * 10 * 314) / 100, 3 * (8 * 8 - 5 * 5), 50 * 2 + 40 * 3],
  "6-2-6": [5 * 2 * 3 * 12, 6 * 2, 14, 10 * 2 + 6 * 2],
  "5-leap-1": [
    ...[["12345678", (a, b) => a - b], ["3467", (a, b) => a + b]].map(([cards, join]) => {
      const products = arrange(cards, 4).map(([a, b, c, d]) => `${a}${b}` * `${c}${d}`);
      return join(Math.max(...products), Math.min(...products));
    }),
    ...["4025", "1234567"].map((cards) => Math.max(...arrange(cards, 4).filter(([a]) => a !== "0").map(([a, b, c, d]) => `${a}${b}${c}` * d))),
    [79, 15], // 2와 2/3 + 2와 3/5
    ...[arrange("23589", 4).map(([a, b, c, d]) => Number(`${a}${b}`) + Number(`${c}${d}`))].map((sums) => Math.max(...sums) - Math.min(...sums)),
    arrange("1358", 4).filter((n) => n.at(-1) % 2 === 1).length,
    arrange("12369", 3).filter((n) => n.at(-1) % 2 === 0).length,
  ],
  "5-leap-2": [
    count(1, 99, (n) => n >= 5 && n <= 12), count(1, 99, (n) => n > 5 && n < 12), count(1, 99, (n) => n >= 10 && n < 20),
    250 + 349, count(1, 999, (n) => down(n, 100) === 300), count(1, 999, (n) => up(n, 100) === 300),
    count(1, 9999, (n) => round(n, 100) === 3400),
    count(100, 999, (n) => round(n, 100) === 500 && down(n, 100) === 400), count(1000, 9999, (n) => round(n, 1000) === 3000 && up(n, 1000) === 4000),
    count(1, 9999, (n) => round(n, 100) === 800 && up(n, 10) === 800),
    99 - 20 + 1, 99 - 20 - 1,
    count(1, 20, (n) => n % 2 === 0), count(10, 99, (n) => n % 3 === 0), count(100, 999, (n) => n % 5 === 0),
  ],
  "5-leap-3": [
    divisors(48).length, divisors(84).at(-3), sum(divisors(45)), divisors(120).filter((n) => n < 10).length, divisors(60).filter((n) => n >= 12).length,
    sum(divisors(54).filter((n) => 72 % n === 0 && n % 2 === 0)), divisors(30).filter((n) => divisors(n).length === 4).length,
    range(1, 999).map((n) => divisors(26).filter((d) => n % d === 0)).find((common) => common.length === 4).at(-1),
    count(10, 99, (n) => divisors(81).filter((d) => n % d === 0).length === 3),
  ],
  "5-leap-4": [
    range(10, 99).filter((n) => n % 4 === 3 && n % 9 === 8).at(-1),
    range(1, 999).filter((n) => n % 7 === 2 && n % 10 === 5).sort((a, b) => Math.abs(a - 200) - Math.abs(b - 200))[0],
    range(100, 999).find((n) => n % 4 === 1 && n % 6 === 3 && n % 7 === 4),
    ...[range(1, 999).find((n) => n % 18 === 0 && n % 30 === 0)].map((n) => n / 18 + n / 30),
    (24 * 5) / 3,
    count(100, 999, (n) => n % 12 === 0 && n % 20 === 0), count(151, 899, (n) => n % 15 === 0 && n % 50 === 0),
    range(10, 99).filter((n) => (n * 8) % 12 === 0 && (n * 8) % 20 === 0).at(-1),
    ...[range(100, 999).filter((n) => n % 4 === 0 && n % 13 === 0)].map((list) => list[0] + list.at(-1)),
  ],
  "5-leap-5": [
    range(0, 9).filter((n) => `61${n}48` % 3 === 0).at(-1),
    ...only(range(0, 9).filter((n) => `3${n}58` % 9 === 0)),
    `나눌 수 ${4682573 % 2 ? "없" : "있"}어요. 일의 자리 숫자 3이 홀수이기 때문이에요.`,
    `나눌 수 ${593416 % 8 ? "없" : "있"}어요. 끝의 세 자리 수 416이 8의 배수이기 때문이에요.`,
    ...only(range(0, 9).filter((n) => `743${n}` % 6 === 0)),
    ...[range(0, 9).map((n) => Number(`371${n}6`)).filter((n) => n % 4 === 0)].map((list) => list.at(-1) - list[0]),
    sum(range(1, 9).filter((a) => range(0, 9).some((b) => `${a}214${b}` % 24 === 0))),
    sum(range(1, 9).filter((a) => range(0, 9).some((b) => `${a}36${b}` % 36 === 0))),
  ],
  "5-leap-6": [
    ...only(signs("3+4+5+6_7_2", 52)), ...only(signs("2*3_4+5_6+7_8", 96)),
    "예린",
    ...only(balance("84_(1/3)_4", "2_9_6")), ...only(balance("20_8_3", "(1/4)_36_6")),
    (9 - 3) * 9,
    "나은", "다온",
  ],
  "5-leap-7": [
    count(1, 99, (n) => n * 3 * 5 * 6 < 8 * 5 * 18), range(1, 99).filter((n) => n * 4 * 15 < 34 * 20).at(-1), count(1, 99, (n) => n * 2 * 6 < 19 * 8),
    sum(range(1, 99).filter((n) => n * 3 > 9 && n * 12 < 10 * 9)),
    [sum(range(1, 15).filter((n) => n * 4 > 15 && n * 3 < 30 && n % 3 && n % 5)), 15],
    count(1, 99, (n) => 6 * 8 > 3 * n && 6 * 7 < 5 * n), range(1, 99).filter((n) => 12 * 11 > 4 * n && 12 * 7 < 6 * n).at(-1),
    [7 * 3 - 4, 12 * 3 + 5], (12 * 4) / 3 + (5 * 4 - 7),
  ],
  "5-leap-8": [
    (7 + sum(range(1, 24))) % 25, (16 * 27 * 35 + 4815 + 250) % 24, sum(range(40, 50).map((n) => (n * n) % 3)),
    ...only(range(1, 99).filter((n) => Math.floor((n * 24 + 34) / 12) === (n * 24 + 34) % 12)),
    count(1, 9999, (n) => Math.floor(n / 28) === n % 28),
    (14 * 15) / 21, (24 * 10) / 15,
  ],
  "5-leap-9": [
    ...only(pairs(range(10, 99), range(20, 29), "가8 2나 75")).map(([a, b]) => Math.floor(a / 10) + (b % 10)),
    ...only(pairs(range(100, 199), [385], "1B7 385 A5C")).map(([b]) => digits(b + 385) - 5 + digits(b) - 8),
    ...only(pairs(range(70, 79), range(10, 99), "7A A9 1B5")).map(([a, b]) => (a % 10) + Math.floor((a + b - 100) / 10)),
    ...only(range(100, 999).filter((n) => hidden("㉠5㉡ 7㉢6", `${n} ${n * 2}`))),
    ...only(range(20, 29).filter((n) => hidden("2가 나2", `${n} ${n * 4}`))).map((n) => (n % 10) + Math.floor((n * 4) / 10)),
    ...only(range(10, 99).filter((n) => hidden("가7 1나나", `${n} ${n * 3}`))).map((n) => n / 10),
    ...only(range(10, 19).filter((n) => /^.4$/.test(n * 6))).map((n) => n * 6),
    ...only(range(20, 29).filter((n) => hidden("2가 가나다", `${n} ${n * 6}`))).map((n) => n * 6),
  ],
  "5-leap-10": [
    parallelograms([...frame(5), ...range(1, 4).map((x) => [x, 0, x, 1])]),
    parallelograms([...frame(38), ...range(0, 3).map((i) => [4 + 8 * i, 1, 10 + 8 * i, 0])]),
    ...only(Object.entries({ 가: [[0, 0], [4, 4]], 나: [[3, 0], [2, 4]], 다: [[3, 0], [1, 4]], 라: [[3, 0], [3, 2], [1, 2], [1, 4]] }).filter(([, cut]) => !turned(cut)).map(([name]) => name)),
    // 한가운데에서 나가는 선 6개 중 2개로 자른다.
    sum(range(0, 5).map((a) => count(a + 1, 5, (b) => b - a === 3))),
    (14 + 12 + 10) / 2,
    ...only(Object.entries({ 가: [...row(0, 0, 1), ...row(1, 0, 1)], 나: row(0, 0, 2), 다: [[0, 0], ...row(1, 0, 1)] })
      .filter(([, piece]) => piece.length * 4 === 12 && tiles([...row(0, 0, 1), ...row(1, 0, 1), ...row(2, 0, 3), ...row(3, 0, 3)], piece)).map(([name]) => name)),
    halves([...row(0, 0, 3), ...row(1, 1, 4)]),
    parallelograms([...frame(3), ...range(0, 2).flatMap((x) => [[x, 1, x + 1, 0], [x, 0, x + 1, 1]])]),
  ],
  "5-leap-11": [
    quads(board, (p, q) => sameLength(p, q) && p[0] * q[0] + p[1] * q[1] === 0),
    Object.values({
      E: [[[0, 0], [2, 0]], [[0, 0], [0, 2]], [[0, 1], [1, 1]], [[0, 2], [2, 2]]], H: [[[0, 0], [0, 2]], [[2, 0], [2, 2]], [[0, 1], [2, 1]]],
      N: [[[0, 0], [0, 2]], [[0, 0], [2, 2]], [[2, 0], [2, 2]]], T: [[[0, 0], [2, 0]], [[1, 0], [1, 2]]], Z: [[[0, 0], [2, 0]], [[2, 0], [0, 2]], [[0, 2], [2, 2]]],
      M: [[[0, 0], [0, 2]], [[0, 0], [1, 1]], [[1, 1], [2, 0]], [[2, 0], [2, 2]]], F: [[[0, 0], [2, 0]], [[0, 0], [0, 2]], [[0, 1], [1, 1]]],
    }).filter(folds).length,
    quads([...row(0, 1, 3), ...row(1, 0, 4)], () => true),
    choose(row(0, 0, 2)).length * choose(row(1, 0, 2)).length,
    ...[[[-3, -2], [-3, -1], [-2, -1], [-1, -1], [-1, 0]]].flatMap((half) => only(Object.entries({ 가: ([x, y]) => [-1 - x, y], 나: ([x, y]) => [x + 3, y], 다: ([x, y]) => [-1 - x, -1 - y] })
      .filter(([, move]) => [[...half, ...half.map(move)]].every((all) => String(all.map(([x, y]) => [-1 - x, -1 - y]).sort()) === String([...all].sort()))).map(([name]) => name))),
    // 이웃한 칸이 없는 변을 센다.
    ...[[...row(0, -1, 0), ...row(1, -2, 1), ...row(2, -3, 2), ...row(3, -1, 0)].map(String)].map((cells) => sum(cells.map((c) => c.split(",").map(Number))
      .map(([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter((next) => !cells.includes(String(next))).length))),
    quads(board, sameLength),
    Number([..."528"].reverse().map(mirror).join("")),
  ],
};

test("한 단원에 제목이 같은 문제가 없다 (풀이 기록을 제목으로 저장한다)", () => {
  for (const unit of UNITS) {
    const titles = unit.problems.map((problem) => problem.title);
    assert.equal(new Set(titles).size, titles.length, unit.id);
  }
});

test("모든 단원에 정해진 수의 문제가 있다", () => {
  assert.deepEqual(UNITS.map((u) => [u.id, u.problems.length]), Object.entries(ANSWERS).map(([id, list]) => [id, list.length]));
});

for (const { id, problems } of UNITS) {
  problems.forEach((problem, i) => {
    test(`${id} ${i + 1}번 ${problem.title}`, () => {
      const correct = (list) => list.filter((c) => !c.no);
      assert.ok(problem.title);
      for (const step of [problem.goal, problem.method]) {
        assert.equal(step.choices.length, 3);
        assert.equal(correct(step.choices).length, 1);
        assert.ok(step.why);
      }
      const marks = [...problem.passage.matchAll(/\[(.+?)\]/g)].map((m) => m[1]);
      assert.equal(new Set(marks).size, marks.length, "같은 표현이 두 번 나오면 안 된다");
      for (const clue of problem.clues) assert.ok(marks.includes(clue), clue);
      assert.ok(marks.length > problem.clues.length, "단서가 아닌 표현도 있어야 한다");
      assert.ok(problem.clueWhy && problem.expression && problem.solution.length);

      const { answer } = problem;
      const expected = ANSWERS[id][i];
      if (answer.choices) assert.deepEqual(correct(answer.choices).map((c) => c.text), [expected]);
      else {
        assert.deepEqual(answer.value, expected);
        assert.ok(answer.hint);
        for (const [value] of answer.misses) {
          const size = (v) => (Array.isArray(v) ? v[0] / v[1] : v);
          assert.notEqual(size(value), size(answer.value));
        }
      }
    });
  });
}
