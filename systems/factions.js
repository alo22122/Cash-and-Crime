// Phase 3: Kartelle, eigene Syndikate, Stadtviertel-Eroberung, Immobilien-Vaults & Firmen (Lvl 1–5)
export const FACTIONS = {
  red_dragon: { id: "red_dragon", name: "Red Dragon Kartell", perk: "+10% Schmuggel-Gewinn" },
  iron_syndicate: { id: "iron_syndicate", name: "Iron Syndicate", perk: "+10% Kampf-Power" }
};

export const DISTRICTS = [
  { id: "harbor", name: "Hafen", bonus: "+150 €/Tick" },
  { id: "bank_district", name: "Bankenviertel", bonus: "+300 €/Tick" },
  { id: "industrial", name: "Industriegebiet", bonus: "+200 €/Tick" },
  { id: "blackmarket", name: "Schwarzmarkt", bonus: "+250 €/Tick" }
];

export const HOUSING_TIERS = [
  { id: "basement", name: "Keller-Zimmer", cost: 0, vaultCap: 5000 },
  { id: "apartment", name: "Apartment", cost: 8000, vaultCap: 25000 },
  { id: "penthouse", name: "Penthouse", cost: 45000, vaultCap: 150000 },
  { id: "villa", name: "Villa", cost: 250000, vaultCap: 1000000 },
  { id: "island", name: "Privatinsel", cost: 10000000, vaultCap: 50000000 }
];

export const COMPANIES = {
  workshop: { id: "workshop", name: "Werkstatt", cost: 6000, baseIncome: 220, launder: 500 },
  tech_startup: { id: "tech_startup", name: "Tech-Startup", cost: 18000, baseIncome: 650, launder: 1500 },
  pharma_lab: { id: "pharma_lab", name: "Pharma-Labor", cost: 42000, baseIncome: 1500, launder: 3500 },
  casino_club: { id: "casino_club", name: "Casino-Club", cost: 95000, baseIncome: 3400, launder: 8000 }
};

export function renderFactionsAndEmpireView({
  container,
  me,
  onJoinFaction,
  onCaptureDistrict,
  onBuyHousing,
  onVaultTransfer,
  onBuyCompany,
  onUpgradeCompany
}) {
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];

  let html = `
    <div class="card">
      <h4>🏴‍☠️ Kartelle & Stadtviertel</h4>
      <p class="subtitle">Dein Kartell: <strong>${me.faction ? (FACTIONS[me.faction]?.name || me.faction) : "Keines"}</strong></p>
      <div class="btn-row">
        ${Object.values(FACTIONS).map((f) => `
          <button class="btn btn-ghost btn-sm btn-join-fac" data-fac="${f.id}" ${me.faction === f.id ? "disabled" : ""}>${f.name} (${f.perk})</button>
        `).join("")}
      </div>
      <div class="crime-grid" style="margin-top:0.75rem;">
        ${DISTRICTS.map((d) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${d.name}</strong><span class="badge">${d.bonus}</span></div>
            <button class="btn btn-primary btn-sm btn-cap-dist" data-dist="${d.id}" ${!me.faction ? "disabled" : ""}>Erobern (2.500 €)</button>
          </div>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏰 Immobilien & Tresor (Vault: ${(me.vault || 0).toLocaleString("de-DE")} / ${house.vaultCap.toLocaleString("de-DE")} €)</h4>
      <p class="subtitle">Aktuell: <strong>${house.name}</strong></p>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" id="btn-vault-dep">1.000 € in Tresor</button>
        <button class="btn btn-ghost btn-sm" id="btn-vault-wd">1.000 € aus Tresor</button>
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        ${HOUSING_TIERS.map((h) => `
          <button class="btn btn-ghost btn-sm btn-buy-house" data-house="${h.id}" ${house.id === h.id ? "disabled" : ""}>${h.name} (${h.cost.toLocaleString("de-DE")} €)</button>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏢 Firmen (Level 1–5) — Passives Einkommen & Geldwäsche</h4>
      <div class="crime-grid">
        ${Object.values(COMPANIES).map((c) => {
          const lvl = me.companies?.[c.id] || 0;
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${c.name}</strong><span class="badge">Lvl ${lvl}/5</span></div>
              <div class="crime-meta"><span>+${c.baseIncome * Math.max(1, lvl)} €/Tick</span><span>Wäscht ${c.launder * Math.max(1, lvl)} €</span></div>
              ${lvl === 0
                ? `<button class="btn btn-primary btn-sm btn-buy-comp" data-comp="${c.id}">Gründen (${c.cost.toLocaleString("de-DE")} €)</button>`
                : `<button class="btn btn-ghost btn-sm btn-upg-comp" data-comp="${c.id}" ${lvl >= 5 ? "disabled" : ""}>Upgrade (${(c.cost * lvl).toLocaleString("de-DE")} €)</button>`}
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-join-fac").forEach((b) => b.addEventListener("click", () => onJoinFaction(b.dataset.fac)));
  container.querySelectorAll(".btn-cap-dist").forEach((b) => b.addEventListener("click", () => onCaptureDistrict(b.dataset.dist)));
  container.querySelector("#btn-vault-dep")?.addEventListener("click", () => onVaultTransfer(1000));
  container.querySelector("#btn-vault-wd")?.addEventListener("click", () => onVaultTransfer(-1000));
  container.querySelectorAll(".btn-buy-house").forEach((b) => b.addEventListener("click", () => onBuyHousing(b.dataset.house)));
  container.querySelectorAll(".btn-buy-comp").forEach((b) => b.addEventListener("click", () => onBuyCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-upg-comp").forEach((b) => b.addEventListener("click", () => onUpgradeCompany(b.dataset.comp)));
}
