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
    (9 - 3) * 9, [6, 5], // (8 + 4) ÷ (1 + 2 + 3 + 4)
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
    Number((4n * 10n ** 80n) / 15n % 10n), Number((3n * 10n ** 301n * 2n + 11n) / 22n % 10n),
  ],
  "5-leap-9": [
    Number(String(only(range(1000, 9999).filter((n) => hidden("가나가다 다라가라나", `${n} ${n * 2}`)))[0])[0]),
    ...only(range(10000, 99999).filter((n) => hidden("㉠㉡㉢㉣㉣ ㉢㉢㉤㉤㉣㉣", `${n} ${n * 2}`))),
    ...only(pairs(range(4000, 4999), range(500, 599), "4B3D 5C8 A475")).map(([a, b]) => Number(String(a + b)[0]) + Number(String(a)[1])),
    ...only(pairs(range(7000, 7999).filter((n) => /7.$/.test(n)), range(3000, 3999), "7A7A 3D7C BBBAA")).map(([a, b]) => Number(String(a)[1]) + Number(String(b)[1])),
    ...only(range(100, 999).filter((n) => hidden("가3나 다다다5", `${n} ${n * 7}`))).map((n) => digits(n) - 3 + Number(String(n * 7)[0])),
    ...only(range(1000, 9999).filter((n) => !String(n).includes("0") && hidden("가나다라 라8라56", `${n} ${n * 9}`))).map(digits),
    ...only(range(40, 49).filter((q) => /^.8.$/.test(q * 13) && /^..$/.test(q * 13 - 520))).map((q) => (q * 13) / 10),
    ...only(range(30, 39).flatMap((d) => range(100, 999).filter((q) => {
      const [a, b, c] = [...String(q)].map(Number);
      const first = Math.floor((d * q) / 10) - a * d * 10;
      return hidden("3라 가나다 마바사바 36 16사 1나나 바마바 바마바", [d, q, d * q, a * d, first, b * d, (first - b * d) * 10 + (d * q) % 10, c * d].join(" "));
    }))).map((q) => q / 10),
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
