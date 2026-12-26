const test = require("node:test");
const assert = require("node:assert");
const { UNITS } = require("../data/grade5.js");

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
