const STEPS = ["구하는 것", "알고 있는 것", "푸는 방법", "식과 답"];
const params = new URLSearchParams(location.search);
const grade = params.get("id")?.startsWith("6") ? 6 : 5;
const UNITS = grade === 6 ? GRADE6 : [...GRADE5, ...LEAP5];
const home = document.getElementById("home");
const unit = UNITS.find((u) => u.id === params.get("id"));
const number = unit?.problems[params.get("p") - 1] ? Number(params.get("p")) : 1;
const workspace = document.getElementById("workspace");
let step, misses, notes;

home.href = `index.html?grade=${grade}`;
home.textContent = `${grade}학년 전체 단원`;

if (!unit) {
  document.getElementById("unit-title").textContent = "단원을 찾을 수 없어요";
  workspace.innerHTML = `<p>위의 ‘${home.textContent}’에서 다시 골라 주세요.</p>`;
} else {
  const title = unit.related ? `도약 주제 ${unit.no}. ${unit.name} (${unit.related})` : `${unit.semester}학기 ${unit.no}단원 ${unit.name}`;
  document.getElementById("unit-title").textContent = title;
  document.title = `${title} | 초등 ${grade}학년 수학 | 수학 톺아보기`;
  listProblems();
  start(unit.problems[number - 1]);
}

function listProblems() {
  document.getElementById("problems").innerHTML = unit.problems.map((problem, i) =>
    `<li><a href="${link(unit, i + 1)}"${i + 1 === number ? ' aria-current="page"' : ""}>${i + 1}. ${problem.title}${
      load(problem).length === STEPS.length ? ' <span role="img" aria-label="다 풀었어요">✓</span>' : ""}</a></li>`).join("");
}

// 통과한 단계의 기록을 이 브라우저에 저장합니다. 문제를 더 넣어도 밀리지 않게 번호 대신 제목으로 찾습니다.
// 저장 공간을 막아 둔 브라우저에서는 저장하지 않고 그대로 풉니다.
function key(problem) {
  return `math:${unit.id}/${problem.title}`;
}

function load(problem) {
  try {
    return JSON.parse(localStorage.getItem(key(problem))) ?? [];
  } catch {
    return [];
  }
}

function save(problem) {
  try {
    if (notes.length) localStorage.setItem(key(problem), JSON.stringify(notes));
    else localStorage.removeItem(key(problem));
  } catch {}
  listProblems();
}

function link({ id }, p) {
  return `unit.html?id=${id}&p=${p}`;
}

function start(problem) {
  notes = load(problem);
  step = notes.length;
  misses = 0;
  const passage = problem.passage.replace(/\[(.+?)\]|\{.+?\}/g, (match, text) => (text
    ? `<button type="button" class="clue" data-clue="${text}" aria-pressed="false">${format(text)}</button>`
    : format(match)));
  workspace.innerHTML = `
    <section class="reading" aria-label="문제">
      <p class="passage">${passage}</p>
      ${problem.figure ? `<div class="figure">${problem.figure}</div>` : ""}
    </section>
    <ol class="steps" id="steps"></ol>`;
  clues().forEach((clue) => {
    clue.onclick = () => mark(clue, clue.getAttribute("aria-pressed") !== "true");
  });
  if (step > 1) markAnswers(problem);
  render(problem);
}

function clues() {
  return [...workspace.querySelectorAll(".clue")];
}

function mark(clue, on) {
  clue.setAttribute("aria-pressed", on);
}

function markAnswers(problem) {
  clues().forEach((clue) => mark(clue, problem.clues.includes(clue.dataset.clue)));
}

function render(problem) {
  const { goal, method, answer } = problem;
  const correct = (list) => list.find((choice) => !choice.no).text;
  const done = [
    [correct(goal.choices), goal.why],
    [problem.clues.join(", "), problem.clueWhy],
    [correct(method.choices), method.why],
    [problem.expression, ""],
  ];
  const forms = [
    () => choiceList("무엇을 구하는 문제인가요?", goal.choices),
    () => "<p>문제에서 꼭 필요한 단서를 모두 눌러 형광펜을 그어 보세요.</p>",
    () => choiceList("어떤 방법으로 풀면 될까요?", method.choices),
    () => answerField(answer),
  ];
  document.getElementById("steps").innerHTML = STEPS.map((name, i) => {
    if (i < step) return `<li class="done"><h2 tabindex="-1">${name}</h2>
      <p>${format(done[i][0])}</p><p class="why">${format(`${notes[i]} ${done[i][1]}`)}</p></li>`;
    if (i > step) return `<li class="locked"><h2>${name}</h2></li>`;
    return `<li class="current" aria-current="step"><h2 tabindex="-1">${name}</h2>
      <form>${forms[i]()}<div class="feedback" role="status"></div>
        <button class="primary">확인</button>
        <button type="button" id="reveal" hidden>답 보기</button></form></li>`;
  }).join("") + (step === STEPS.length ? ending(problem) : "");

  workspace.classList.toggle("marking", step === 1);
  clues().forEach((clue) => { clue.disabled = step !== 1; });

  const form = workspace.querySelector("form");
  if (form) {
    form.onsubmit = (event) => {
      event.preventDefault();
      check(problem, form);
    };
    document.getElementById("reveal").onclick = () => next(problem, "정답을 확인했어요.");
  } else {
    document.getElementById("restart").onclick = () => {
      notes = [];
      save(problem);
      start(problem);
      focusStep();
    };
  }
}

function check(problem, form) {
  const picked = form.querySelector(":checked");
  const index = picked ? Number(picked.value) : null;
  const field = (id) => document.getElementById(id).value;
  const { answer } = problem;
  const graders = [
    () => gradeChoice(problem.goal.choices, index),
    () => gradeClues(problem.clues, clues().filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.dataset.clue)),
    () => gradeChoice(problem.method.choices, index),
    () => {
      if (answer.choices) return gradeChoice(answer.choices, index);
      if (Array.isArray(answer.value)) return gradeFraction(answer, field("whole"), field("top"), field("bottom"));
      return gradeNumber(answer, field("answer"));
    },
  ];
  const { status, message } = graders[step]();
  if (status === "right") return next(problem, `맞았어요! ${message}${step === 3 ? `<br>내가 쓴 답: ${written(answer, index, field)}` : ""}`);

  if (status === "wrong") misses += 1;
  const feedback = form.querySelector(".feedback");
  feedback.className = `feedback ${status}`;
  feedback.innerHTML = `<p>${status === "wrong" ? "<strong>다시 생각해 볼까요?</strong> " : ""}${format(message)}</p>`;
  document.getElementById("reveal").hidden = misses < 2;
}

function written(answer, index, field) {
  if (answer.choices) return answer.choices[index].text;
  if (!Array.isArray(answer.value)) return tidy(field("answer")).match(/^[\d.,]+/)[0] + answer.unit;
  const [whole, top, bottom] = ["whole", "top", "bottom"].map((id) => tidy(field(id)));
  return `${whole}${top ? `{${top}/${bottom}}` : ""}${answer.unit}`;
}

function next(problem, note) {
  if (step === 1) markAnswers(problem);
  notes[step] = note;
  save(problem);
  step += 1;
  misses = 0;
  render(problem);
  focusStep();
}

// 다음에 볼 곳으로 초점을 옮깁니다. 휴대전화에서 단서를 찾을 때는 지문이 보여야 합니다.
function focusStep() {
  const heading = workspace.querySelector(".current h2, .ending h2");
  heading.focus({ preventScroll: true });
  const passageAbove = step === 1 && matchMedia("(max-width: 820px)").matches;
  (passageAbove ? workspace : heading.parentElement).scrollIntoView({ block: passageAbove ? "start" : "nearest" });
}

function choiceList(legend, items) {
  return `<fieldset><legend>${legend}</legend>${items.map(({ text }, i) =>
    `<label class="choice"><input type="radio" name="choice" value="${i}"><span>${format(text)}</span></label>`).join("")}</fieldset>`;
}

function answerField(answer) {
  if (answer.choices) return choiceList("답을 골라 보세요.", answer.choices);
  if (Array.isArray(answer.value)) return `<p>답을 분수로 써 보세요.</p>
    <p class="answer"><input id="whole" class="whole" aria-label="자연수 부분" inputmode="numeric" autocomplete="off">
      <span class="fraction"><input id="top" aria-label="분자" inputmode="numeric" autocomplete="off"><input id="bottom" aria-label="분모" inputmode="numeric" autocomplete="off"></span>
      ${answer.unit}</p>`;
  return `<label for="answer">답을 써 보세요.</label>
    <p class="answer"><input id="answer" inputmode="decimal" autocomplete="off"> ${answer.unit}</p>`;
}

function ending(problem) {
  const nextUnit = UNITS[UNITS.indexOf(unit) + 1];
  let forward = `<a class="primary" href="${home.href}">전체 단원 보기</a>`;
  if (number < unit.problems.length) forward = `<a class="primary" href="${link(unit, number + 1)}">다음 문제 풀기</a>`;
  else if (nextUnit) forward = `<a class="primary" href="${link(nextUnit, 1)}">${nextUnit.related ? "다음 주제 풀기" : "다음 단원 풀기"}</a>`;
  return `<li class="ending"><h2 tabindex="-1">풀이 다시 보기</h2>
    ${problem.solution.map((line) => `<p>${format(line)}</p>`).join("")}
    <p class="actions">${forward}
    <button type="button" id="restart">다시 풀기</button></p></li>`;
}
