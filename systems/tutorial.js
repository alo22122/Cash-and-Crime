// Interaktives Tutorial für Cash & Crime

const STEPS = [
  {
    id: "crime",
    title: "Schritt 1: Dein erstes Verbrechen",
    desc: "Gehe auf '50 Verbrechen & Knast' und schließe ein Verbrechen per Skill-Check ab, um Schwarzgeld zu verdienen.",
    check: (me) => (me.crimesDone || 0) >= 1
  },
  {
    id: "gather",
    title: "Schritt 2: Rohstoffe sammeln",
    desc: "Wechsle zu 'Rohstoffe, Crafting & Krypto' und sammle mindestens 1 Rohstoff (z. B. auf dem Schrottplatz).",
    check: (me) => Object.values(me.resources || {}).some((v) => v > 0)
  },
  {
    id: "gym",
    title: "Schritt 3: Im Gym trainieren",
    desc: "Gehe auf 'Kampf, Gym & Medizin' und trainiere einen deiner 4 Battle-Stats (Strength, Defense, Speed, Dexterity).",
    check: (me) => {
      const s = me.stats || {};
      return (s.str || 10) > 10 || (s.def || 10) > 10 || (s.spd || 10) > 10 || (s.dex || 10) > 10;
    }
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
        <strong>🎓 Interaktives Tutorial (${completedCount}/${STEPS.length} erledigt)</strong>
        ${allDone
          ? `<button class="btn btn-primary btn-sm" id="btn-claim-tutorial">Tutorial abschließen (+1.000 € Bonus!)</button>`
          : `<span class="badge">Belohnung: +1.000 €</span>`}
      </div>
      <div class="tutorial-steps">
        ${STEPS.map((s) => {
          const done = s.check(me);
          return `
            <div class="tutorial-step ${done ? "done" : ""}">
              <strong>${done ? "✅" : "👉"} ${s.title}</strong>
              <p>${s.desc}</p>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.querySelector("#btn-claim-tutorial")?.addEventListener("click", () => onClaimTutorial());
}
