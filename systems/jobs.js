// 10 Berufe (teilweise mit Kurs-Pflicht!), Working Stats, -10 Energy + Skill-Check pro Schicht & Echtzeit-Kurse
export const COURSES = [
  { id: "edu_bio", name: "Biologie & Medizin", cost: 2500, mins: 30, perk: "Schaltet Arzt-Beruf & Hospital-Revive frei" },
  { id: "edu_sport", name: "Sportwissenschaft", cost: 3000, mins: 45, perk: "+10% Gym-Gains" },
  { id: "edu_combat", name: "Waffen-Modifikation", cost: 3200, mins: 60, perk: "+10% PvP-Schaden & Söldner-Job" },
  { id: "edu_cyber", name: "Informatik & Kryptografie", cost: 2800, mins: 90, perk: "Schaltet Hacker- & Börsen-Job frei" },
  { id: "edu_law", name: "Jura & Psychologie", cost: 3000, mins: 120, perk: "Schaltet Anwalt- & Detektiv-Job frei" }
];

export const JOBS = {
  bouncer: { id: "bouncer", name: "Türsteher (Starter)", salary: 300, perk: "+15% Defense", stat: "man", reqCourse: null },
  mechanic: { id: "mechanic", name: "Mechaniker (Starter)", salary: 340, perk: "-30% Tuning-Kosten", stat: "man", reqCourse: null },
  chemist: { id: "chemist", name: "Labor-Chemiker", salary: 520, perk: "+20% Drogen-Labor-Ertrag", stat: "int", reqCourse: "edu_bio" },
  doctor: { id: "doctor", name: "Klinik-Arzt", salary: 640, perk: "Gratis Heilung + Hospital-Revive", stat: "int", reqCourse: "edu_bio" },
  hacker: { id: "hacker", name: "IT-Security / Hacker", salary: 720, perk: "+5% Crime-Erfolg", stat: "int", reqCourse: "edu_cyber" },
  broker: { id: "broker", name: "Börsenmakler", salary: 850, perk: "+15% Aktien-Dividende", stat: "int", reqCourse: "edu_cyber" },
  lawyer: { id: "lawyer", name: "Strafverteidiger", salary: 780, perk: "-40% Kaution im Knast", stat: "int", reqCourse: "edu_law" },
  detective: { id: "detective", name: "Privat-Detektiv", salary: 700, perk: "Gratis Spionage", stat: "end", reqCourse: "edu_law" },
  mercenary: { id: "mercenary", name: "Söldner / Bodyguard", salary: 760, perk: "+10% PvP-Schaden", stat: "man", reqCourse: "edu_combat" },
  advisor: { id: "advisor", name: "Finanzberater", salary: 620, perk: "+50% Bank-Zinsen", stat: "end", reqCourse: "edu_sport" }
};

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
        <p class="subtitle">${ready ? "Kurs abgeschlossen!" : `Verbleibend: ~${remMin} Minuten (läuft offline weiter)`}</p>
        <button class="btn btn-gold btn-sm" id="btn-claim-course" ${!ready ? "disabled" : ""}>${ready ? "Abschluss abholen!" : "Läuft noch..."}</button>
      </div>
    `;
  }

  let html = `
    <div class="card">
      <h4>💼 10 Berufe (Bessere Jobs brauchen Kurse! · Schicht kostet -10 Energy + Skill-Check)</h4>
      <div class="resource-chips" style="margin-bottom:0.6rem;">
        <span class="chip">Manual Labor: <strong>${ws.man}</strong></span>
        <span class="chip">Intelligence: <strong>${ws.int}</strong></span>
        <span class="chip">Endurance: <strong>${ws.end}</strong></span>
      </div>
      <p class="subtitle">Aktueller Job: <strong>${currentJob ? `${currentJob.name} (Rang ${Math.floor(me.jobRank || 1)})` : "Arbeitslos"}</strong></p>
      ${currentJob ? `<button class="btn btn-primary btn-sm" id="btn-work-shift">Schicht arbeiten (-10 Energy + Skill-Check → +${Math.round(currentJob.salary * (1 + ((me.jobRank || 1) - 1) * 0.25))} €)</button>` : ""}
      <div class="crime-grid" style="margin-top:0.75rem;">
        ${Object.values(JOBS).map((j) => {
          const hasCourse = !j.reqCourse || completedCourses.includes(j.reqCourse);
          const reqName = j.reqCourse ? COURSES.find((c) => c.id === j.reqCourse)?.name : null;
          return `
            <div class="crime-item ${!hasCourse ? "disabled" : ""}">
              <div class="crime-top"><strong>${j.name}</strong><span class="badge">${j.salary} €/Schicht</span></div>
              <div class="crime-meta">
                <span>Perk: ${j.perk}</span>
                ${reqName ? `<span class="${hasCourse ? "ok" : "err"}">${hasCourse ? `✅ ${reqName}` : `🔒 Kurs: ${reqName}`}</span>` : ""}
              </div>
              <button class="btn btn-ghost btn-sm btn-take-job" data-job="${j.id}" ${me.job === j.id || !hasCourse ? "disabled" : ""}>${me.job === j.id ? "Aktiv" : !hasCourse ? "Kurs nötig" : "Annehmen"}</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🎓 Echtzeit-Kurse (Education · schalten Top-Jobs &amp; Boni frei!)</h4>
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
