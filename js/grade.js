// 채점 결과: { status: "right" | "wrong" | "empty", message }
// "empty"는 아직 답하지 않은 것으로 보고 틀린 횟수에 넣지 않습니다.
function gradeChoice(choices, index) {
  if (index === null) return { status: "empty", message: "하나를 고른 다음 확인을 눌러 주세요." };
  const picked = choices[index];
  return picked.no ? { status: "wrong", message: picked.no } : { status: "right", message: "" };
}

function gradeClues(clues, marked) {
  if (!marked.length) return { status: "empty", message: "문제에서 점선이 있는 표현을 눌러 주세요." };
  const found = clues.filter((clue) => marked.includes(clue)).length;
  const extra = marked.length - found;
  if (found === clues.length && !extra) return { status: "right", message: "" };
  const count = found === clues.length
    ? `필요한 단서 ${clues.length}개를 모두 찾았어요.`
    : `필요한 단서 ${clues.length}개 중 ${found}개를 찾았어요.`;
  return { status: "wrong", message: count + (extra ? ` 단서가 아닌 표현이 ${extra}개 있어요.` : "") };
}

const tidy = (text) => text.normalize("NFKC").trim().toLowerCase();

function gradeNumber(answer, text) {
  let input = tidy(text);
  const unit = tidy(answer.unit);
  if (input.endsWith(unit)) input = input.slice(0, input.length - unit.length).trim();
  if (/^\d{1,3}(,\d{3})+$/.test(input)) input = input.replaceAll(",", "");
  if (!/^\d+(\.\d+)?$/.test(input)) return { status: "empty", message: "답을 숫자로 써 주세요." };
  return judge(answer, (value) => value === Number(input));
}

function gradeFraction(answer, wholeText, topText, bottomText) {
  const [whole, top, bottom] = [wholeText, topText, bottomText].map(tidy);
  const onlyWhole = whole && !top && !bottom;
  if (![whole || "0", top, bottom].every((part) => /^\d+$/.test(part)) && !(onlyWhole && /^\d+$/.test(whole))) {
    return { status: "empty", message: "분자와 분모를 모두 숫자로 써 주세요." };
  }
  const n = Number(top), d = onlyWhole ? 1 : Number(bottom);
  if (d === 0) return { status: "empty", message: "분모에는 0을 쓸 수 없어요. 분모를 다시 써 주세요." };
  const result = judge(answer, ([vn, vd]) => (Number(whole) * d + n) * vd === vn * d);
  const [vn, vd] = answer.value;
  const fullWhole = Math.floor(vn / vd), fullTop = vn % vd;
  if (result.status === "right" && (n !== fullTop || d !== vd)) {
    if (answer.reduced && d !== vd) return { status: "wrong", message: "크기는 맞지만 더 약분할 수 있어요. 기약분수로 써 보세요." };
    result.message = `크기가 같은 답이에요. (${fullWhole ? `약분한 대분수: ${fullWhole}` : "약분한 분수: "}{${fullTop}/${vd}}${answer.unit})`;
  }
  return result;
}

function judge(answer, matches) {
  if (matches(answer.value)) return { status: "right", message: "" };
  const miss = answer.misses.find(([value]) => matches(value));
  return { status: "wrong", message: miss ? miss[1] : answer.hint };
}

if (typeof module !== "undefined") module.exports = { gradeChoice, gradeClues, gradeNumber, gradeFraction };
