// Phase 3+6: Eigene Gangs/Syndikate (jeder kann eine Gang gründen), Stadtviertel, Immobilien-Vaults & Firmen (Lvl 1–5)

export const GANG_COLORS = [
  { id: "red", name: "Rot", hex: "#ef4444" },
  { id: "blue", name: "Blau", hex: "#3b82f6" },
  { id: "purple", name: "Lila", hex: "#a855f7" },
  { id: "green", name: "Grün", hex: "#22c55e" },
  { id: "gold", name: "Gold", hex: "#f5c451" }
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
  players,
  onCreateGang,
  onJoinGang,
  onLeaveGang,
  onGangDonate,
  onBuyGangUpgrade,
  onBuyHousing,
  onVaultTransfer,
  onBuyCompany,
  onUpgradeCompany
}) {
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];

  // Alle existierenden Gangs aus allen Spielern sammeln
  const gangMap = {};
  for (const p of Object.values(players || {})) {
    if (p.gangName) {
      if (!gangMap[p.gangName]) {
        gangMap[p.gangName] = { name: p.gangName, color: p.gangColor || "#ef4444", members: [] };
      }
      gangMap[p.gangName].members.push(p.name);
    }
  }
  const existingGangs = Object.values(gangMap);

  let html = `
    <div class="card">
      <h4>🏴‍☠️ Eigene Gang / Syndikat gründen &amp; beitreten</h4>
      <p class="subtitle">Aktuelle Gang: <strong style="color:${me.gangColor || "#f5c451"}">${me.gangName || "Keine Gang"}</strong></p>
      ${me.gangName
        ? `
          <div class="btn-row" style="margin-bottom:0.6rem;">
            <button class="btn btn-primary btn-sm" id="btn-gang-donate">1.000 € in Gang-Kasse einzahlen</button>
            <button class="btn btn-ghost btn-sm" id="btn-gang-upg-energy" ${(me.gangUpgrades?.energy) ? "disabled" : ""}>Upgrade: +10 Max-Energy (3.000 €)</button>
            <button class="btn btn-ghost btn-sm" id="btn-gang-upg-crime" ${(me.gangUpgrades?.crime) ? "disabled" : ""}>Upgrade: +10% Crime-Cash (4.000 €)</button>
            <button class="btn btn-danger btn-sm" id="btn-leave-gang">Gang verlassen</button>
          </div>
          <p class="subtitle">Gang-Kasse: <strong>${(me.gangBank || 0).toLocaleString("de-DE")} €</strong></p>
        `
        : `
          <div class="btn-row" style="margin-top:0.5rem;">
            <input id="new-gang-name" type="text" maxlength="20" placeholder="Gang-Name (z. B. Shadow Kings)" style="flex:1;min-width:160px;" />
            <select id="new-gang-color">
              ${GANG_COLORS.map((c) => `<option value="${c.hex}">${c.name}</option>`).join("")}
            </select>
            <button class="btn btn-primary btn-sm" id="btn-create-gang">Gang gründen (1.000 €)</button>
          </div>
        `}
      ${existingGangs.length > 0 ? `
        <div class="list-grid" style="margin-top:0.75rem;">
          ${existingGangs.map((g) => `
            <div class="list-item" style="border-left:4px solid ${g.color};">
              <div><strong style="color:${g.color}">${g.name}</strong> · Mitglieder: ${g.members.join(", ")}</div>
              ${me.gangName !== g.name ? `<button class="btn btn-ghost btn-sm btn-join-gang" data-name="${g.name}" data-color="${g.color}">Beitreten</button>` : `<span class="badge">Deine Gang</span>`}
            </div>
          `).join("")}
        </div>
      ` : ""}
    </div>

    <div class="card">
      <h4>🏰 Immobilien &amp; Tresor (Vault: ${(me.vault || 0).toLocaleString("de-DE")} / ${house.vaultCap.toLocaleString("de-DE")} €)</h4>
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
      <h4>🏢 Firmen (Level 1–5) — Passives Einkommen &amp; Geldwäsche</h4>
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

  container.querySelector("#btn-create-gang")?.addEventListener("click", () => {
    const name = container.querySelector("#new-gang-name")?.value?.trim();
    const color = container.querySelector("#new-gang-color")?.value || "#ef4444";
    if (name) onCreateGang(name, color);
  });
  container.querySelector("#btn-leave-gang")?.addEventListener("click", () => onLeaveGang());
  container.querySelector("#btn-gang-donate")?.addEventListener("click", () => onGangDonate(1000));
  container.querySelector("#btn-gang-upg-energy")?.addEventListener("click", () => onBuyGangUpgrade("energy", 3000));
  container.querySelector("#btn-gang-upg-crime")?.addEventListener("click", () => onBuyGangUpgrade("crime", 4000));
  container.querySelectorAll(".btn-join-gang").forEach((b) => {
    b.addEventListener("click", () => onJoinGang(b.dataset.name, b.dataset.color));
  });
  container.querySelector("#btn-vault-dep")?.addEventListener("click", () => onVaultTransfer(1000));
  container.querySelector("#btn-vault-wd")?.addEventListener("click", () => onVaultTransfer(-1000));
  container.querySelectorAll(".btn-buy-house").forEach((b) => b.addEventListener("click", () => onBuyHousing(b.dataset.house)));
  container.querySelectorAll(".btn-buy-comp").forEach((b) => b.addEventListener("click", () => onBuyCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-upg-comp").forEach((b) => b.addEventListener("click", () => onUpgradeCompany(b.dataset.comp)));
}
