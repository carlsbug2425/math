for (const unit of UNITS) {
  const question = format(unit.question.replace(/\[(.+?)\]/g, "<mark>$1</mark>"));
  document.getElementById(`semester-${unit.semester}`).insertAdjacentHTML("beforeend", `
    <li><a href="unit.html?id=${unit.id}">
      <span class="unit-name">${unit.no}. ${unit.name}</span>
      <span class="question">${question}</span>
    </a></li>`);
}
