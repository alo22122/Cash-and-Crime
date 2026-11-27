// Street-Racing, Fahrzeug-Tuning & Pink-Slip-Rennen (Gewinner bekommt das Auto des Verlierers!)
export const CARS = {
  civic: { id: "civic", name: "Street-Compact", cost: 2200, baseSpeed: 100 },
  muscle: { id: "muscle", name: "V8 Muscle", cost: 6800, baseSpeed: 135 },
  supercar: { id: "supercar", name: "Apex Supercar", cost: 24000, baseSpeed: 185 }
};

export const TUNING_PARTS = {
  engine: { id: "engine", name: "Stage-2 Motor", cost: 1400, speedBonus: 18 },
  turbo: { id: "turbo", name: "Twin-Turbo", cost: 2200, speedBonus: 26 },
  tires: { id: "tires", name: "Semi-Slicks", cost: 900, speedBonus: 12 },
  nitro: { id: "nitro", name: "Nitro-Einspritzung", cost: 1800, speedBonus: 22 }
};

export function calcCarPower(me) {
  if (!me?.car) return 0;
  const base = CARS[me.car]?.baseSpeed || 100;
  const parts = me.carParts || {};
  let bonus = 0;
  for (const [k, lvl] of Object.entries(parts)) {
    bonus += (TUNING_PARTS[k]?.speedBonus || 0) * lvl;
  }
  return base + bonus;
}

export function renderRacingView({ container, me, players, onBuyCar, onTuneCar, onRace, onPinkSlipRace }) {
  const carPower = calcCarPower(me);
  const disc = me.job === "mechanic" ? 0.7 : 1.0;

  let html = `
    <div class="card">
      <h4>🏎️ Garage &amp; Fahrzeug-Tuning</h4>
      <p class="subtitle">Aktuelles Fahrzeug: <strong>${me.car ? CARS[me.car]?.name : "Keines"}</strong> (Power: <strong>${carPower}</strong>)</p>
      <div class="crime-grid">
        ${Object.values(CARS).map((c) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${c.name}</strong><span class="badge">Speed ${c.baseSpeed}</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-car" data-car="${c.id}" ${me.car === c.id ? "disabled" : ""}>${me.car === c.id ? "Aktiv" : `Kaufen (${c.cost.toLocaleString("de-DE")} €)`}</button>
          </div>
        `).join("")}
      </div>
      ${me.car ? `
        <div class="btn-row" style="margin-top:0.75rem;">
          ${Object.values(TUNING_PARTS).map((p) => {
            const lvl = me.carParts?.[p.id] || 0;
            const cost = Math.round(p.cost * disc);
            return `<button class="btn btn-primary btn-sm btn-tune" data-part="${p.id}">${p.name} (Lvl ${lvl}) · ${cost} €</button>`;
          }).join("")}
        </div>
      ` : ""}
    </div>

    <div class="card">
      <h4>🏁 Street-Races &amp; Pink-Slip-Duelle</h4>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" id="btn-race-npc" ${!me.car ? "disabled" : ""}>Untergrund-Sprint (Einsatz: 500 €)</button>
      </div>
      <div class="list-grid" style="margin-top:0.75rem;">
        ${Object.values(players || {}).filter((p) => p.uid !== me.uid && p.car).map((p) => `
          <div class="list-item">
            <div><strong>${p.name}</strong> · ${CARS[p.car]?.name} (Power ${calcCarPower(p)})</div>
            <div class="btn-row">
              <button class="btn btn-primary btn-sm btn-race-pvp" data-uid="${p.uid}" ${!me.car ? "disabled" : ""}>Geld-Rennen (1.000 €)</button>
              <button class="btn btn-danger btn-sm btn-race-pink" data-uid="${p.uid}" ${!me.car ? "disabled" : ""}>🔥 Pink-Slip (um's Auto!)</button>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-buy-car").forEach((b) => b.addEventListener("click", () => onBuyCar(b.dataset.car)));
  container.querySelectorAll(".btn-tune").forEach((b) => b.addEventListener("click", () => onTuneCar(b.dataset.part)));
  container.querySelector("#btn-race-npc")?.addEventListener("click", () => onRace(null));
  container.querySelectorAll(".btn-race-pvp").forEach((b) => b.addEventListener("click", () => onRace(b.dataset.uid)));
  container.querySelectorAll(".btn-race-pink").forEach((b) => b.addEventListener("click", () => onPinkSlipRace(b.dataset.uid)));
}
