// Eigene Gangs (mit Organized Crimes, Gang-Kasse & Upgrades), 6 Häuser-Tiers (Max-Energy 100–150 + Haus-Upgrades) & Firmen (NPCs + Mitschüler)

export const GANG_COLORS = [
  { id: "red", name: "Rot", hex: "#ef4444" },
  { id: "blue", name: "Blau", hex: "#3b82f6" },
  { id: "purple", name: "Lila", hex: "#a855f7" },
  { id: "green", name: "Grün", hex: "#22c55e" },
  { id: "gold", name: "Gold", hex: "#f5c451" }
];

export const HOUSING_TIERS = [
  { id: "basement", name: "Keller-Zimmer", cost: 0, vaultCap: 5000, maxEnergy: 100 },
  { id: "apartment", name: "Apartment", cost: 8000, vaultCap: 25000, maxEnergy: 110 },
  { id: "loft", name: "City-Loft", cost: 22000, vaultCap: 75000, maxEnergy: 120 },
  { id: "penthouse", name: "Penthouse", cost: 65000, vaultCap: 200000, maxEnergy: 130 },
  { id: "villa", name: "Luxus-Villa", cost: 250000, vaultCap: 1000000, maxEnergy: 140 },
  { id: "island", name: "Privatinsel", cost: 10000000, vaultCap: 50000000, maxEnergy: 150 }
];

export const HOUSE_UPGRADES = [
  { id: "vault", name: "Extra-Tresor (2× Vault-Kapazität)", cost: 5000 },
  { id: "guard", name: "Wachpersonal (-30% Bargeld-Verlust bei PvP)", cost: 4500 },
  { id: "doctor", name: "Haus-Arzt (+25 HP Sofort-Heilung)", cost: 6000 },
  { id: "airstrip", name: "Privat-Landebahn (Gratis & -35% Flugzeit)", cost: 18000 }
];

export const COMPANIES = {
  workshop: { id: "workshop", name: "Werkstatt", cost: 6000, baseIncome: 220, launder: 500 },
  tech_startup: { id: "tech_startup", name: "Tech-Startup", cost: 18000, baseIncome: 650, launder: 1500 },
  pharma_lab: { id: "pharma_lab", name: "Pharma-Labor", cost: 42000, baseIncome: 1500, launder: 3500 },
  casino_club: { id: "casino_club", name: "Casino-Club", cost: 95000, baseIncome: 3400, launder: 8000 }
};

export function getHouseMaxEnergy(me) {
  const tier = HOUSING_TIERS.find((h) => h.id === (me?.housing || "basement")) || HOUSING_TIERS[0];
  return tier.maxEnergy + (me?.gangUpgrades?.energy ? 10 : 0);
}

export function renderFactionsAndEmpireView({
  container,
  me,
  players,
  onCreateGang,
  onJoinGang,
  onLeaveGang,
  onGangDonate,
  onBuyGangUpgrade,
  onStartOrganizedCrime,
  onBuyHousing,
  onBuyHouseUpgrade,
  onVaultTransfer,
  onBuyCompany,
  onUpgradeCompany,
  onHireCompanyNpc,
  onInviteClassmateCompany
}) {
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];
  const vaultCap = house.vaultCap * (me.houseUpgrades?.vault ? 2 : 1);
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);

  const gangMap = {};
  for (const p of Object.values(players || {})) {
    if (p.gangName) {
      if (!gangMap[p.gangName]) gangMap[p.gangName] = { name: p.gangName, color: p.gangColor || "#ef4444", members: [] };
      gangMap[p.gangName].members.push(p.name);
    }
  }
  const existingGangs = Object.values(gangMap);

  let html = `
    <div class="card">
      <h4>🏴‍☠️ Eigene Gang, Kasse &amp; Organized Crimes (OC)</h4>
      <p class="subtitle">Aktuelle Gang: <strong style="color:${me.gangColor || "#f5c451"}">${me.gangName || "Keine Gang"}</strong></p>
      ${me.gangName
        ? `
          <div class="btn-row" style="margin-bottom:0.6rem;">
            <button class="btn btn-primary btn-sm" id="btn-gang-donate">1.000 € in Gang-Kasse</button>
            <button class="btn btn-gold btn-sm" id="btn-gang-oc">🔫 Organized Crime starten (-10 Nerve · +2.000–5.000 € in Kasse)</button>
            <button class="btn btn-ghost btn-sm" id="btn-gang-upg-energy" ${(me.gangUpgrades?.energy) ? "disabled" : ""}>Upgrade: +10 Max-Energy (3.000 €)</button>
            <button class="btn btn-ghost btn-sm" id="btn-gang-upg-crime" ${(me.gangUpgrades?.crime) ? "disabled" : ""}>Upgrade: +10% Crime-Cash (4.000 €)</button>
            <button class="btn btn-danger btn-sm" id="btn-leave-gang">Verlassen</button>
          </div>
          <p class="subtitle">Gang-Kasse: <strong>${(me.gangBank || 0).toLocaleString("de-DE")} €</strong></p>
        `
        : `
          <div class="btn-row" style="margin-top:0.5rem;">
            <input id="new-gang-name" type="text" maxlength="20" placeholder="Gang-Name (z. B. Shadow Kings)" style="flex:1;min-width:160px;" />
            <select id="new-gang-color">${GANG_COLORS.map((c) => `<option value="${c.hex}">${c.name}</option>`).join("")}</select>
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
      <h4>🏰 Häuser (Bessere Häuser = Mehr Max-Energy!) &amp; Haus-Upgrades</h4>
      <p class="subtitle">Aktuell: <strong>${house.name}</strong> (Max-Energy: <strong>${house.maxEnergy}</strong>) · Tresor: <strong>${(me.vault || 0).toLocaleString("de-DE")} / ${vaultCap.toLocaleString("de-DE")} €</strong></p>
      <div class="btn-row" style="margin-bottom:0.6rem;">
        <button class="btn btn-primary btn-sm" id="btn-vault-dep">1.000 € in Tresor</button>
        <button class="btn btn-ghost btn-sm" id="btn-vault-wd">1.000 € aus Tresor</button>
      </div>
      <div class="crime-grid" style="margin-bottom:0.75rem;">
        ${HOUSING_TIERS.map((h) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${h.name}</strong><span class="badge">Max-Energy ${h.maxEnergy}</span></div>
            <div class="crime-meta"><span>Vault: ${h.vaultCap.toLocaleString("de-DE")} €</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-house" data-house="${h.id}" ${house.id === h.id ? "disabled" : ""}>${house.id === h.id ? "Aktiv" : `${h.cost.toLocaleString("de-DE")} €`}</button>
          </div>
        `).join("")}
      </div>
      <div class="btn-row">
        ${HOUSE_UPGRADES.map((u) => {
          const owned = Boolean(me.houseUpgrades?.[u.id]);
          return `<button class="btn btn-gold btn-sm btn-house-upg" data-id="${u.id}" ${owned ? "disabled" : ""}>${owned ? `✅ ${u.name}` : `➕ ${u.name} (${u.cost.toLocaleString("de-DE")} €)`}</button>`;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏢 Firmen (Lvl 1–5) — NPCs &amp; Mitschüler anstellen (+20% Ertrag/Mitarbeiter)</h4>
      <div class="crime-grid">
        ${Object.values(COMPANIES).map((c) => {
          const lvl = me.companies?.[c.id] || 0;
          const staff = me.companyStaff?.[c.id] || 0;
          const mult = Math.max(1, lvl) * (1 + staff * 0.2);
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${c.name}</strong><span class="badge">Lvl ${lvl}/5 · ${staff} Mitarb.</span></div>
              <div class="crime-meta"><span>+${Math.round(c.baseIncome * mult)} €/Tick</span><span>Wäscht ${Math.round(c.launder * mult)} €</span></div>
              <div class="btn-row">
                ${lvl === 0
                  ? `<button class="btn btn-primary btn-sm btn-buy-comp" data-comp="${c.id}">Gründen (${c.cost.toLocaleString("de-DE")} €)</button>`
                  : `<button class="btn btn-ghost btn-sm btn-upg-comp" data-comp="${c.id}" ${lvl >= 5 ? "disabled" : ""}>Upgrade (${(c.cost * lvl).toLocaleString("de-DE")} €)</button>
                     <button class="btn btn-primary btn-sm btn-hire-npc" data-comp="${c.id}">+NPC (1.500 €)</button>`}
              </div>
            </div>
          `;
        }).join("")}
      </div>
      ${others.length > 0 ? `
        <div class="btn-row" style="margin-top:0.75rem;">
          <select id="hire-classmate-uid">${others.map((p) => `<option value="${p.uid}">${p.name}</option>`).join("")}</select>
          <button class="btn btn-gold btn-sm" id="btn-hire-classmate">Mitschüler als Mitarbeiter anwerben (1.000 € Bonus)</button>
        </div>
      ` : ""}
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
  container.querySelector("#btn-gang-oc")?.addEventListener("click", () => onStartOrganizedCrime());
  container.querySelector("#btn-gang-upg-energy")?.addEventListener("click", () => onBuyGangUpgrade("energy", 3000));
  container.querySelector("#btn-gang-upg-crime")?.addEventListener("click", () => onBuyGangUpgrade("crime", 4000));
  container.querySelectorAll(".btn-join-gang").forEach((b) => b.addEventListener("click", () => onJoinGang(b.dataset.name, b.dataset.color)));
  container.querySelector("#btn-vault-dep")?.addEventListener("click", () => onVaultTransfer(1000));
  container.querySelector("#btn-vault-wd")?.addEventListener("click", () => onVaultTransfer(-1000));
  container.querySelectorAll(".btn-buy-house").forEach((b) => b.addEventListener("click", () => onBuyHousing(b.dataset.house)));
  container.querySelectorAll(".btn-house-upg").forEach((b) => b.addEventListener("click", () => onBuyHouseUpgrade(b.dataset.id)));
  container.querySelectorAll(".btn-buy-comp").forEach((b) => b.addEventListener("click", () => onBuyCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-upg-comp").forEach((b) => b.addEventListener("click", () => onUpgradeCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-hire-npc").forEach((b) => b.addEventListener("click", () => onHireCompanyNpc(b.dataset.comp)));
  container.querySelector("#btn-hire-classmate")?.addEventListener("click", () => {
    const uid = container.querySelector("#hire-classmate-uid")?.value;
    if (uid) onInviteClassmateCompany(uid);
  });
}
