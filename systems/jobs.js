// Phase 3: 6 Legale Berufe mit Gehalt/Beförderung & Kurse (Education)
export const JOBS = {
  doctor: { id: "doctor", name: "Arzt", salary: 350, perk: "Gratis/schnellere Heilung" },
  lawyer: { id: "lawyer", name: "Anwalt", salary: 420, perk: "-40% Kaution im Knast" },
  hacker: { id: "hacker", name: "IT-Security / Hacker", salary: 460, perk: "+5% Crime-Erfolg" },
  mechanic: { id: "mechanic", name: "Mechaniker", salary: 320, perk: "-30% Tuning-Kosten" },
  advisor: { id: "advisor", name: "Finanzberater", salary: 480, perk: "+50% Bank-Zinsen" },
  bouncer: { id: "bouncer", name: "Türsteher", salary: 300, perk: "+15% Defense-Bonus" }
};

export const COURSES = [
  { id: "edu_finance", name: "BWL & Geldwäsche", cost: 2500, perk: "+10% passives Einkommen" },
  { id: "edu_combat", name: "Taktisches Schießen", cost: 3200, perk: "+10% PvP-Schaden" },
  { id: "edu_cyber", name: "Kryptografie", cost: 2800, perk: "+10% Crime-XP" },
  { id: "edu_law", name: "Strafrecht-Tricks", cost: 3000, perk: "-15% Heat-Aufbau" }
];

export function renderJobsView({ container, me, onTakeJob, onWorkShift, onTakeCourse }) {
  const currentJob = me.job ? JOBS[me.job] : null;
  const completedCourses = me.courses || [];

  let html = `
    <div class="card">
      <h4>💼 Legale Berufe & Karrieren</h4>
      <p class="subtitle">Aktueller Job: <strong>${currentJob ? `${currentJob.name} (Rang ${me.jobRank || 1})` : "Arbeitslos"}</strong></p>
      ${currentJob ? `<button class="btn btn-primary btn-sm" id="btn-work-shift">Schicht arbeiten (+${Math.round(currentJob.salary * (1 + ((me.jobRank || 1) - 1) * 0.25))} €)</button>` : ""}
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
      <h4>🎓 Kurse & Weiterbildung (Education)</h4>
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
