// Phase 3: Weltreise & Schmuggel (6 Länder)
import { COUNTRIES, DRUGS, LOOT_ITEMS, INTERMEDIATES } from "../data/catalog.js";

export function renderTravelView({ container, me, onFlyAndSmuggle }) {
  let html = `<div class="card"><h4>✈️ Flughafen & Schmuggel (6 Länder)</h4><p class="subtitle">Fliege ins Ausland, kaufe günstige Spezialwaren und bringe sie am Zoll vorbei.</p><div class="crime-grid">`;

  for (const c of Object.values(COUNTRIES)) {
    const specName =
      DRUGS[c.specialty]?.name ||
      LOOT_ITEMS[c.specialty]?.name ||
      INTERMEDIATES[c.specialty]?.name ||
      c.specialty;

    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${c.name}</strong><span class="badge">${c.flightCost} € Flug</span></div>
        <div class="crime-meta">
          <span>Spezialität: ${specName}</span>
          <span>Zoll-Risiko: ${Math.round(c.customsRisk * 100)}%</span>
        </div>
        <button class="btn btn-primary btn-sm btn-fly" data-country="${c.id}">Fliegen & Schmuggel-Deal</button>
      </div>
    `;
  }

  html += `</div></div>`;
  container.innerHTML = html;

  container.querySelectorAll(".btn-fly").forEach((b) => {
    b.addEventListener("click", () => onFlyAndSmuggle(b.dataset.country));
  });
}
