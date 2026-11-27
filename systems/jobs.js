// Berufe mit Working Stats (Manual Labor, Intelligence, Endurance) & Bildung (Education)
export const JOBS = {
  doctor: { id: "doctor", name: "Arzt (Krankenhaus)", salary: 350, perk: "Gratis/schnellere Heilung", stat: "int" },
  lawyer: { id: "lawyer", name: "Anwalt", salary: 420, perk: "-40% Kaution im Knast", stat: "int" },
  hacker: { id: "hacker", name: "IT-Security / Hacker", salary: 460, perk: "+5% Crime-Erfolg", stat: "int" },
  mechanic: { id: "mechanic", name: "Mechaniker", salary: 320, perk: "-30% Tuning-Kosten", stat: "man" },
  advisor: { id: "advisor", name: "Finanzberater", salary: 480, perk: "+50% Bank-Zinsen", stat: "end" },
  bouncer: { id: "bouncer", name: "Türsteher / Armee", salary: 300, perk: "+15% Defense-Bonus", stat: "man" }
};

export const COURSES = [
  { id: "edu_bio", name: "Biologie & Medizin", cost: 2500, perk: "+15% Med-Heilung & Blutabnahme" },
  { id: "edu_sport", name: "Sportwissenschaft", cost: 3000, perk: "+10% Gym-Gains" },
  { id: "edu_combat", name: "Waffen-Modifikation", cost: 3200, perk: "+10% PvP-Schaden" },
  { id: "edu_cyber", name: "Informatik & Kryptografie", cost: 2800, perk: "+10% Crime-XP" },
  { id: "edu_law", name: "Jura & Psychologie", cost: 3000, perk: "-15% Heat-Aufbau" }
];

export function renderJobsView({ container, me, onTakeJob, onWorkShift, onTakeCourse }) {
  const currentJob = me.job ? JOBS[me.job] : null;
  const completedCourses = me.courses || [];
  const ws = me.workingStats || { man: 10, int: 10, end: 10 };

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
      <h4>🎓 Bildung &amp; Kurse (Education)</h4>
      <div class="crime-grid">
        ${COURSES.map((c) => {
          const done = completedCourses.includes(c.id);
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${c.name}</strong><span class="badge">${done ? "Abgeschlossen" : `${c.cost} €`}</span></div>
              <div class="crime-meta"><span>${c.perk}</span></div>
              <button class="btn btn-primary btn-sm btn-take-course" data-course="${c.id}" ${done ? "disabled" : ""}>${done ? "Erledigt" : "Absolvieren"}</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelector("#btn-work-shift")?.addEventListener("click", () => onWorkShift());
  container.querySelectorAll(".btn-take-job").forEach((b) => b.addEventListener("click", () => onTakeJob(b.dataset.job)));
  container.querySelectorAll(".btn-take-course").forEach((b) => b.addEventListener("click", () => onTakeCourse(b.dataset.course)));
}
