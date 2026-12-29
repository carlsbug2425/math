const grade = new URLSearchParams(location.search).get("grade") === "6" ? 6 : 5;
const UNITS = grade === 6 ? GRADE6 : [...GRADE5, ...LEAP5];
document.getElementById("title").textContent = `초등 ${grade}학년 수학`;
document.title = `초등 ${grade}학년 수학 | 수학 톺아보기`;
document.querySelector(`.grades a[href$="grade=${grade}"]`).setAttribute("aria-current", "page");
document.getElementById("leap").hidden = grade === 6;

for (const unit of UNITS) {
  const question = format(unit.question.replace(/\[(.+?)\]/g, "<mark>$1</mark>"));
  document.getElementById(`semester-${unit.semester}`).insertAdjacentHTML("beforeend", `
    <li><a href="unit.html?id=${unit.id}">
      <span class="unit-name">${unit.no}. ${unit.name}${unit.related ? ` (${unit.related})` : ""}</span>
      <span class="question">${question}</span>
    </a></li>`);
}
