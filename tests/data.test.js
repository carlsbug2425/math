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
  "5-leap-1": [count(1, 99, (n) => n >= 5 && n <= 12), count(1, 99, (n) => n > 5 && n < 12), count(1, 99, (n) => n >= 10 && n < 20)],
  "5-leap-2": [250 + 349, count(1, 999, (n) => down(n, 100) === 300), count(1, 999, (n) => up(n, 100) === 300)],
  "5-leap-3": [count(100, 999, (n) => round(n, 100) === 500 && down(n, 100) === 400), count(1000, 9999, (n) => round(n, 1000) === 3000 && up(n, 1000) === 4000)],
  "5-leap-4": [99 - 20 + 1, 99 - 20 - 1],
  "5-leap-5": [count(1, 20, (n) => n % 2 === 0), count(10, 99, (n) => n % 3 === 0), count(100, 999, (n) => n % 5 === 0)],
};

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
