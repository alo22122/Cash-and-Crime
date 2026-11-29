// Interaktives Tutorial für Cash & Crime

const STEPS = [
  {
    id: "crime",
    title: "1. Verbrechen & Werkbank freischalten",
    desc: "Begehe 2 Verbrechen unter 'Unterwelt → Verbrechen', um dein erstes Geld zu verdienen und die Werkbank & den Marktplatz freizuschalten.",
    check: (me) => (me.crimesDone || 0) >= 2
  },
  {
    id: "gather",
    title: "2. Rohstoffe sammeln",
    desc: "Gehe zu 'Wirtschaft → Rohstoffe' und baue auf dem Schrottplatz oder in der Mine erste Materialien ab.",
    check: (me) => Object.values(me.resources || {}).some((v) => v > 0)
  },
  {
    id: "gym",
    title: "3. Im Gym trainieren",
    desc: "Trainiere unter 'Kampf → Gym' einen deiner 4 Kampf-Stats, um für PvP ab Level 2 bereit zu sein.",
    check: (me) => {
      const s = me.stats || {};
      return (s.str || 10) > 10 || (s.def || 10) > 10 || (s.spd || 10) > 10 || (s.dex || 10) > 10;
    }
  },
  {
    id: "lvl2",
    title: "4. Level 2 erreichen (PvP & Gangs)",
    desc: "Sammle XP durch Verbrechen und Training bis Level 2, um PvP-Kämpfe, Arsenal und Gangs freizuschalten!",
    check: (me) => (me.level || 1) >= 2
  }
];

export function renderTutorialBanner({ container, me, onClaimTutorial }) {
  if (!me || me.tutorialDone) {
    container.innerHTML = "";
    container.classList.add("hidden");
    return;
  }

  container.classList.remove("hidden");
  const completedCount = STEPS.filter((s) => s.check(me)).length;
  const allDone = completedCount === STEPS.length;

  container.innerHTML = `
    <div class="tutorial-box">
      <div class="tutorial-head">
        <strong>🎓 Einsteiger-Leitfaden (${completedCount}/${STEPS.length} erledigt)</strong>
        ${allDone
          ? `<button class="btn btn-primary btn-sm" id="btn-claim-tutorial">Leitfaden abschließen (+500 € &amp; +50 XP!)</button>`
          : `<span class="badge">Belohnung: +500 € &amp; +50 XP</span>`}
      </div>
      <div class="tutorial-steps">
        ${STEPS.map((s) => {
          const done = s.check(me);
          return `
            <div class="tutorial-step ${done ? "done" : ""}">
              <strong>${done ? "✓" : "→"} ${s.title}</strong>
              <p>${s.desc}</p>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.querySelector("#btn-claim-tutorial")?.addEventListener("click", () => onClaimTutorial());
}
