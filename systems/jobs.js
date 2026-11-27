// Berufe mit Working Stats & Echtzeit-Kursen (30 Min. – 3 Std., laufen offline weiter)
export const JOBS = {
  doctor: { id: "doctor", name: "Arzt (Krankenhaus)", salary: 350, perk: "Gratis/schnellere Heilung + Revive", stat: "int" },
  lawyer: { id: "lawyer", name: "Anwalt", salary: 420, perk: "-40% Kaution im Knast", stat: "int" },
  hacker: { id: "hacker", name: "IT-Security / Hacker", salary: 460, perk: "+5% Crime-Erfolg", stat: "int" },
  mechanic: { id: "mechanic", name: "Mechaniker", salary: 320, perk: "-30% Tuning-Kosten", stat: "man" },
  advisor: { id: "advisor", name: "Finanzberater", salary: 480, perk: "+50% Bank-Zinsen", stat: "end" },
  bouncer: { id: "bouncer", name: "Türsteher / Armee", salary: 300, perk: "+15% Defense-Bonus", stat: "man" }
};

export const COURSES = [
  { id: "edu_bio", name: "Biologie & Medizin", cost: 2500, mins: 30, perk: "Schaltet Hospital-Revive frei" },
  { id: "edu_sport", name: "Sportwissenschaft", cost: 3000, mins: 45, perk: "+10% Gym-Gains" },
  { id: "edu_combat", name: "Waffen-Modifikation", cost: 3200, mins: 60, perk: "+10% PvP-Schaden" },
  { id: "edu_cyber", name: "Informatik & Kryptografie", cost: 2800, mins: 90, perk: "+10% Crime-XP" },
  { id: "edu_law", name: "Jura & Psychologie", cost: 3000, mins: 180, perk: "-15% Heat-Aufbau" }
];

export function renderJobsView({ container, me, onTakeJob, onWorkShift, onStartCourse, onClaimCourse }) {
  const currentJob = me.job ? JOBS[me.job] : null;
  const completedCourses = me.courses || [];
  const activeCourse = me.activeCourse || null;
  const ws = me.workingStats || { man: 10, int: 10, end: 10 };

  let activeHtml = "";
  if (activeCourse) {
    const cDef = COURSES.find((x) => x.id === activeCourse.id);
    const ready = Date.now() >= activeCourse.endsAt;
    const remMin = Math.max(0, Math.ceil((activeCourse.endsAt - Date.now()) / 60000));
    activeHtml = `
      <div class="flight-banner">
        <strong>🎓 Laufender Kurs: ${cDef?.name || activeCourse.id}</strong>
        <p class="subtitle">${ready ? "Kurs abgeschlossen! Jetzt Perk freischalten." : `Verbleibende Zeit: ~${remMin} Minuten (läuft auch offline)`}</p>
        <button class="btn btn-gold btn-sm" id="btn-claim-course" ${!ready ? "disabled" : ""}>${ready ? "Abschluss abholen!" : "Läuft noch..."}</button>
      </div>
    `;
  }

  let html = `
    <div class="card">
      <h4>💼 Legale Berufe &amp; Working Stats</h4>
      <div class="resource-chips" style="margin-bottom:0.6rem;">
        <span class="chip">Manual Labor: <strong>${ws.man}</strong></span>
        <span class="chip">Intelligence: <strong>${ws.int}</strong></span>
        <span class="chip">Endurance: <strong>${ws.end}</strong></span>
      </div>
      <p class="subtitle">Aktueller Job: <strong>${currentJob ? `${currentJob.name} (Rang ${Math.floor(me.jobRank || 1)})` : "Arbeitslos"}</strong></p>
      ${currentJob ? `<button class="btn btn-primary btn-sm" id="btn-work-shift">Schicht arbeiten (+${Math.round(currentJob.salary * (1 + ((me.jobRank || 1) - 1) * 0.25))} € &amp; +Working Stats)</button>` : ""}
      <div class="crime-grid" style="margin-top:0.75rem;">
        ${Object.values(JOBS).map((j) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${j.name}</strong><span class="badge">${j.salary} €/Schicht</span></div>
            <div class="crime-meta"><span>Perk: ${j.perk}</span></div>
            <button class="btn btn-ghost btn-sm btn-take-job" data-job="${j.id}" ${me.job === j.id ? "disabled" : ""}>${me.job === j.id ? "Aktiv" : "Annehmen"}</button>
          </div>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🎓 Echtzeit-Kurse (Education · 30 Min. – 3 Std.)</h4>
      ${activeHtml}
      <div class="crime-grid">
        ${COURSES.map((c) => {
          const done = completedCourses.includes(c.id);
          const isRunning = activeCourse?.id === c.id;
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${c.name}</strong><span class="badge">${done ? "Fertig ✅" : `${c.mins} Min. · ${c.cost} €`}</span></div>
              <div class="crime-meta"><span>${c.perk}</span></div>
              <button class="btn btn-primary btn-sm btn-start-course" data-course="${c.id}" ${done || activeCourse ? "disabled" : ""}>${done ? "Erledigt" : isRunning ? "Läuft..." : "Kurs starten"}</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector("#btn-work-shift")?.addEventListener("click", () => onWorkShift());
  container.querySelectorAll(".btn-take-job").forEach((b) => b.addEventListener("click", () => onTakeJob(b.dataset.job)));
  container.querySelectorAll(".btn-start-course").forEach((b) => b.addEventListener("click", () => onStartCourse(b.dataset.course)));
  container.querySelector("#btn-claim-course")?.addEventListener("click", () => onClaimCourse());
}
