const test = require("node:test");
const assert = require("node:assert");
const { gradeChoice, gradeClues, gradeNumber, gradeFraction } = require("../js/grade.js");

const choices = [{ text: "가", no: "가는 아니에요." }, { text: "나" }];
const cm = { value: 12, unit: "cm", hint: "힌트", misses: [[72, "최소공배수예요."]] };
const ribbon = { value: [13, 12], unit: "m", hint: "힌트", misses: [[[17, 12], "쓴 길이예요."]] };

test("보기: 고른 오답에 맞춘 설명을 준다", () => {
  assert.deepEqual(gradeChoice(choices, 0), { status: "wrong", message: "가는 아니에요." });
  assert.equal(gradeChoice(choices, 1).status, "right");
  assert.equal(gradeChoice(choices, null).status, "empty");
});

test("단서: 찾은 수와 단서가 아닌 표현 수를 알려 준다", () => {
  const clues = ["24cm", "36cm", "남김없이"];
  assert.equal(gradeClues(clues, []).status, "empty");
  assert.equal(gradeClues(clues, ["남김없이", "36cm", "24cm"]).status, "right");
  assert.deepEqual(gradeClues(clues, ["24cm", "끈"]),
    { status: "wrong", message: "필요한 단서 3개 중 1개를 찾았어요. 단서가 아닌 표현이 1개 있어요." });
  assert.deepEqual(gradeClues(clues, [...clues, "끈"]),
    { status: "wrong", message: "필요한 단서 3개를 모두 찾았어요. 단서가 아닌 표현이 1개 있어요." });
});

test("숫자: 단위, 공백, 전각 숫자를 읽는다", () => {
  for (const text of ["12", " 12 ", "12cm", "12 CM", "\uff11\uff12", "12.0"]) {
    assert.equal(gradeNumber(cm, text).status, "right", text);
  }
  assert.equal(gradeNumber({ value: 80, unit: "m²", misses: [] }, "80m²").status, "right");
  assert.equal(gradeNumber({ value: 2.8, unit: "L", misses: [] }, "2.80").status, "right");
  for (const text of ["", "  ", "열둘", "1 2 3a"]) assert.equal(gradeNumber(cm, text).status, "empty", text);
});

test("숫자: 자주 하는 실수는 따로 설명한다", () => {
  assert.deepEqual(gradeNumber(cm, "72"), { status: "wrong", message: "최소공배수예요." });
  assert.deepEqual(gradeNumber(cm, "5"), { status: "wrong", message: "힌트" });
});

test("분수: 크기가 같으면 정답이고 약분한 모양을 알려 준다", () => {
  assert.deepEqual(gradeFraction(ribbon, "1", "1", "12"), { status: "right", message: "" });
  for (const input of [["", "13", "12"], ["1", "2", "24"], ["", "26", "24"]]) {
    const result = gradeFraction(ribbon, ...input);
    assert.equal(result.status, "right");
    assert.match(result.message, /1\{1\/12\}/);
  }
});

test("분수: 빈칸과 분모 0은 틀린 횟수에 넣지 않는다", () => {
  for (const input of [["", "", ""], ["1", "1", ""], ["1", "", "12"], ["1", "1", "0"], ["a", "1", "12"]]) {
    assert.equal(gradeFraction(ribbon, ...input).status, "empty", input.join());
  }
  assert.deepEqual(gradeFraction(ribbon, "1", "5", "12"), { status: "wrong", message: "쓴 길이예요." });
  assert.equal(gradeFraction(ribbon, "2", "", "").status, "wrong");
});

test("숫자: 세 자리마다 쉼표를 찍어도 읽는다", () => {
  const won = { value: 27000, unit: "원", hint: "힌트", misses: [] };
  assert.equal(gradeNumber(won, "27,000원").status, "right");
  assert.equal(gradeNumber(won, "27,00").status, "empty");
});

test("분수: 1보다 작은 답은 대분수로 안내하지 않는다", () => {
  const half = { value: [1, 2], unit: "", hint: "힌트", misses: [] };
  assert.deepEqual(gradeFraction(half, "", "1", "2"), { status: "right", message: "" });
  const { message } = gradeFraction(half, "", "3", "6");
  assert.match(message, /\{1\/2\}/);
  assert.doesNotMatch(message, /대분수|0\{/);
});

test("분수: 기약분수를 물으면 약분하지 않은 답은 오답이다", () => {
  const answer = { value: [3, 4], unit: "", reduced: true, hint: "힌트", misses: [] };
  assert.equal(gradeFraction(answer, "", "3", "4").status, "right");
  const result = gradeFraction(answer, "", "18", "24");
  assert.equal(result.status, "wrong");
  assert.match(result.message, /약분/);
});

test("숫자: 단위가 없는 답도 읽는다", () => {
  assert.equal(gradeNumber({ value: 14, unit: "", hint: "힌트", misses: [] }, "14").status, "right");
});

test("분수: 기약분수를 물었을 때 약분된 가분수는 정답이다", () => {
  const answer = { value: [6, 5], unit: "", reduced: true, hint: "", misses: [] };
  assert.equal(gradeFraction(answer, "", "6", "5").status, "right");
  assert.equal(gradeFraction(answer, "1", "1", "5").status, "right");
  assert.equal(gradeFraction(answer, "", "12", "10").status, "wrong");
  assert.equal(gradeFraction(answer, "1", "2", "10").status, "wrong");
});
