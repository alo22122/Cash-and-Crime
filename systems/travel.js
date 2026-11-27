// Phase 3+5: Weltreise & Schmuggel (6 Länder, Level-Anforderung 3–7 & -15 Energy)
import { COUNTRIES, DRUGS, LOOT_ITEMS, INTERMEDIATES } from "../data/catalog.js";
import { getSkillLevel } from "./skills.js";

export const COUNTRY_REQ_LEVEL = {
  mexico: 3,
  switzerland: 4,
  colombia: 5,
  japan: 5,
  cayman: 6,
  dubai: 7
};

export function renderTravelView({ container, me, onFlyAndSmuggle }) {
  const playerLevel = me?.level || 1;
  const smugLvl = getSkillLevel(me, "smuggling");

  let html = `<div class="card"><h4>✈️ Flughafen & Schmuggel (Dein Level: ${playerLevel} · Schmuggeln-Skill: Lvl ${smugLvl})</h4><p class="subtitle">Fliege ins Ausland (-15 Energy), kaufe günstige Spezialwaren und bringe sie am Zoll vorbei. Ab Spieler-Level 3 freigeschaltet!</p><div class="crime-grid">`;

  for (const c of Object.values(COUNTRIES)) {
    const reqLvl = COUNTRY_REQ_LEVEL[c.id] || 3;
    const unlocked = playerLevel >= reqLvl;
    const specName =
      DRUGS[c.specialty]?.name ||
      LOOT_ITEMS[c.specialty]?.name ||
      INTERMEDIATES[c.specialty]?.name ||
      c.specialty;

    html += `
      <div class="crime-item ${!unlocked ? "disabled" : ""}">
        <div class="crime-top"><strong>${c.name}</strong><span class="badge">${c.flightCost} € Flug</span></div>
        <div class="crime-meta">
          <span class="${unlocked ? "ok" : "err"}">${unlocked ? `Ab Lvl ${reqLvl}` : `🔒 Ab Level ${reqLvl}`}</span>
          <span>Spezialität: ${specName}</span>
          <span>Zoll-Risiko: ${Math.max(2, Math.round((c.customsRisk - (smugLvl - 1) * 0.015) * 100))}%</span>
        </div>
        <button class="btn btn-primary btn-sm btn-fly" data-country="${c.id}" ${!unlocked ? "disabled" : ""}>
          ${!unlocked ? `🔒 Ab Level ${reqLvl}` : "Fliegen & Schmuggeln (-15 Energy)"}
        </button>
      </div>
    `;
  }

  html += `</div></div>`;
  container.innerHTML = html;

  container.querySelectorAll(".btn-fly").forEach((b) => {
    b.addEventListener("click", () => onFlyAndSmuggle(b.dataset.country));
  });
}
