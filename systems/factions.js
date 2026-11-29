// Eigene Gangs (OCs, Kasse, Upgrades), Häuser-Interior mit wachsenden Raum-Slots (Plantage, Drogen-Labor, Vault, etc.) & Firmen

export const GANG_COLORS = [
  { id: "red", name: "Rot", hex: "#ef4444" },
  { id: "blue", name: "Blau", hex: "#3b82f6" },
  { id: "purple", name: "Lila", hex: "#a855f7" },
  { id: "green", name: "Grün", hex: "#22c55e" },
  { id: "gold", name: "Gold", hex: "#f5c451" }
];

export const HOUSING_TIERS = [
  { id: "basement", name: "Keller-Zimmer", cost: 0, vaultCap: 25000, maxEnergy: 100, slots: 2 },
  { id: "apartment", name: "Apartment", cost: 15000, vaultCap: 150000, maxEnergy: 110, slots: 3 },
  { id: "loft", name: "City-Loft", cost: 85000, vaultCap: 750000, maxEnergy: 120, slots: 4 },
  { id: "penthouse", name: "Penthouse", cost: 450000, vaultCap: 3500000, maxEnergy: 130, slots: 5 },
  { id: "villa", name: "Luxus-Villa", cost: 2500000, vaultCap: 20000000, maxEnergy: 140, slots: 6 },
  { id: "island", name: "Privatinsel (Endgame)", cost: 50000000, vaultCap: 250000000, maxEnergy: 150, slots: 8 }
];

export const HOUSE_ROOMS = [
  { id: "vault", name: "🔒 Tresor-Raum", cost: 25000, desc: "Verdoppelt deine Tresor-Kapazität" },
  { id: "guard", name: "🛡️ Wach-Zentrale", cost: 45000, desc: "Blockt Haus-Einbrüche & -30% PvP-Verlust" },
  { id: "alarm", name: "🚨 Alarmanlage & Hunde", cost: 18000, desc: "Warnt bei Einbruch & verletzt Angreifer" },
  { id: "doctor", name: "🏥 Privat-Klinik", cost: 35000, desc: "Schnell-Heilung (+25 HP) im Haus" },
  { id: "plantation", name: "🌿 Drogen-Plantage", cost: 20000, desc: "+2 Extra-Töpfe in der Plantage" },
  { id: "irrigation", name: "💧 Auto-Bewässerung", cost: 65000, desc: "+25% Ertrag in der Plantage" },
  { id: "druglab", name: "🧪 Drogen-Labor", cost: 40000, desc: "Schaltet High-End Drogen-Rezepte frei" },
  { id: "armory", name: "🔫 Waffen-Kammer", cost: 30000, desc: "+10% Kampfkraft durch Pflege" },
  { id: "airstrip", name: "✈️ Privat-Landebahn", cost: 250000, desc: "-50% Flugkosten & -35% Flugzeit" }
];

export const DRUG_RECIPES = [
  { id: "weed", name: "Gras", plants: 3, chemicals: 1 },
  { id: "speed", name: "Speed", plants: 2, chemicals: 3 },
  { id: "ecstasy", name: "Ecstasy", plants: 3, chemicals: 4 },
  { id: "coke", name: "Koks", plants: 5, chemicals: 4 },
  { id: "xanax", name: "Xanax", plants: 4, chemicals: 6 }
];

export const COMPANIES = {
  workshop: { id: "workshop", name: "Werkstatt", cost: 25000, baseIncome: 280 },
  tech_startup: { id: "tech_startup", name: "Tech-Startup", cost: 180000, baseIncome: 1200 },
  pharma_lab: { id: "pharma_lab", name: "Pharma-Konzern", cost: 850000, baseIncome: 4500 },
  casino_club: { id: "casino_club", name: "VIP Casino-Club", cost: 3500000, baseIncome: 15000 },
  oil_empire: { id: "oil_empire", name: "Öl-Imperium", cost: 12000000, baseIncome: 45000 }
};

export function getHouseMaxEnergy(me) {
  const tier = HOUSING_TIERS.find((h) => h.id === (me?.housing || "basement")) || HOUSING_TIERS[0];
  return tier.maxEnergy + (me?.gangUpgrades?.energy ? 5 : 0);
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
  onHarvestPlantation,
  onCraftDrug,
  onHouseHeal,
  onVaultTransfer,
  onBuyCompany,
  onUpgradeCompany,
  onHireCompanyNpc,
  onInviteClassmateCompany
}) {
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];
  const vaultCap = house.vaultCap * (me.houseUpgrades?.vault ? 2 : 1);
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);

  const installedRooms = HOUSE_ROOMS.filter((r) => Boolean(me.houseUpgrades?.[r.id]));
  const availableRooms = HOUSE_ROOMS.filter((r) => !me.houseUpgrades?.[r.id]);
  const usedSlots = installedRooms.length;
  const maxSlots = house.slots;

  const gangMap = {};
  for (const p of Object.values(players || {})) {
    if (p.gangName) {
      if (!gangMap[p.gangName]) gangMap[p.gangName] = { name: p.gangName, color: p.gangColor || "#ef4444", members: [], warPoints: 0 };
      gangMap[p.gangName].members.push(p.name);
      gangMap[p.gangName].warPoints += (p.gangWarPoints || 0);
    }
  }
  const existingGangs = Object.values(gangMap).sort((a, b) => b.warPoints - a.warPoints);

  let html = `
    <div class="card">
      <h4>⚔️ Gang-Krieg-Arena (Territorium-Krieg)</h4>
      <p class="subtitle">Jeder PvP-Sieg gegen ein Mitglied einer rivalisierenden Gang bringt <strong>+10 Kriegs-Punkte</strong> &amp; <strong>+2.500 €</strong> in deine Gang-Kasse!</p>
      <div class="list-grid" style="margin-top:8px">
        ${existingGangs.length ? existingGangs.map((g, idx) => `
          <div class="list-item">
            <div>
              <strong>#${idx + 1} <span style="color:${g.color}">${g.name}</span></strong>
              <span class="muted" style="font-size:0.82rem">(${g.members.length} Mitglieder)</span>
            </div>
            <span class="badge" style="color:#f5c451">🔥 ${g.warPoints} Kriegs-Punkte</span>
          </div>
        `).join("") : `<p class="muted">Noch keine Gangs gegründet.</p>`}
      </div>
    </div>

    <div class="card">
      <h4>🏴‍☠️ Clan-Hauptquartier &amp; Verwaltung</h4>
      <p class="subtitle">Aktueller Clan: <strong style="color:${me.gangColor || "#f5c451"}">${me.gangName || "Kein Clan"}</strong></p>
      ${me.gangName
        ? (() => {
            let gMeta = { level: 1, xp: 0, perks: {} };
            try { gMeta = JSON.parse(localStorage.getItem(`cc_gang_meta_${me.gangName}`) || "null") || { level: 1, xp: 0, perks: {} }; } catch {}
            gMeta.perks = gMeta.perks || {};
            const gNextXp = gMeta.level * 250;
            const gPct = Math.min(100, Math.round((gMeta.xp / gNextXp) * 100));
            let gChat = [];
            try { gChat = JSON.parse(localStorage.getItem(`cc_gang_chat_${me.gangName}`) || "[]"); } catch {}
            let gArmory = [];
            try {
              const raw = JSON.parse(localStorage.getItem(`cc_gang_armory_list_${me.gangName}`) || "[]");
              gArmory = Array.isArray(raw) ? raw : [];
            } catch {}

            const clanMembers = Object.values(players || {}).filter((p) => p.gangName === me.gangName);

            // Sammle alle einlagerbaren Items aus dem eigenen Inventar (Tools, Meds, Drogen, abgelegte Waffen/Rüstung)
            const depositable = [];
            for (const [id, qty] of Object.entries(me.inventory || {})) {
              if (qty > 0) depositable.push({ key: `tool:${id}`, label: `🛠️ ${id} (${qty}×)` });
            }
            for (const [id, qty] of Object.entries(me.meds || {})) {
              if (qty > 0) depositable.push({ key: `med:${id}`, label: `💊 ${id} (${qty}×)` });
            }
            for (const [id, qty] of Object.entries(me.drugs || {})) {
              if (qty > 0) depositable.push({ key: `drug:${id}`, label: `🌿 ${id} (${qty}×)` });
            }
            for (const slot of ["primary", "melee", "body", "helmet"]) {
              for (const id of (me.ownedGear?.[slot] || [])) {
                if (me.loadout?.[slot] !== id) depositable.push({ key: `gear:${slot}:${id}`, label: `🔫 ${id} (${slot})` });
              }
            }

            const CLAN_PERKS = [
              { id: "smuggle", name: "✈️ Schmuggel-Netzwerk (+10% Schmuggel-Gewinn)", cost: 15000 },
              { id: "medic", name: "🚑 Krankenwagen-Pakt (-20% Krankenhaus-Zeit)", cost: 20000 },
              { id: "tax", name: "💼 Steuer-Oase (-5% Markt/Wäsche-Gebühr)", cost: 30000 }
            ];

            return `
              <div style="margin:8px 0;padding:8px 10px;border-radius:4px;background:#0d1016;border:1px solid #262d3b">
                <div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:4px">
                  <strong>⭐ Clan-Level ${gMeta.level} (+${(gMeta.level - 1) * 5}% Team-Bonus)</strong>
                  <span class="mono">${gMeta.xp} / ${gNextXp} Clan-XP</span>
                </div>
                <div class="hud-bar"><div class="hud-bar-fill" style="width:${gPct}%;background:#f5c451"></div></div>
              </div>

              <div class="btn-row" style="margin-bottom:0.6rem;">
                <button class="btn btn-primary btn-sm" id="btn-gang-donate">1.000 € einzahlen</button>
                <button class="btn btn-primary btn-sm" id="btn-gang-donate-big">10.000 € einzahlen</button>
                <button class="btn btn-gold btn-sm" id="btn-gang-oc">🔫 Organized Crime (-10 Nerve)</button>
                <button class="btn btn-ghost btn-sm" id="btn-gang-upg-energy" ${(me.gangUpgrades?.energy) ? "disabled" : ""}>+5 Max-Energy (25.000 €)</button>
                <button class="btn btn-ghost btn-sm" id="btn-gang-upg-crime" ${(me.gangUpgrades?.crime) ? "disabled" : ""}>+8% Crime-Beute (35.000 €)</button>
                <button class="btn btn-ghost btn-sm" id="btn-gang-upg-combat" ${(me.gangUpgrades?.combat) ? "disabled" : ""}>+8% Clan-Kampf (50.000 €)</button>
                <button class="btn btn-danger btn-sm" id="btn-leave-gang">Verlassen</button>
              </div>
              <p class="subtitle">Clan-Kasse: <strong>${(me.gangBank || 0).toLocaleString("de-DE")} €</strong></p>

              <div class="two-col" style="margin-top:0.75rem;gap:0.75rem">
                <div style="padding:0.65rem;border-radius:5px;background:#0d1016;border:1px solid #262d3b">
                  <strong>👥 Clan-Mitglieder (${clanMembers.length})</strong>
                  <div class="list-grid" style="margin-top:6px;max-height:150px;overflow-y:auto">
                    ${clanMembers.map((m) => `
                      <div class="list-item" style="padding:4px 8px !important">
                        <span><strong>${m.name}</strong> (Lvl ${m.level || 1})</span>
                        <span class="badge">🔥 ${m.gangWarPoints || 0} Pkt</span>
                      </div>
                    `).join("")}
                  </div>
                </div>

                <div style="padding:0.65rem;border-radius:5px;background:#0d1016;border:1px solid #262d3b">
                  <strong>🧬 Clan-Forschung &amp; Perks</strong>
                  <div class="list-grid" style="margin-top:6px">
                    ${CLAN_PERKS.map((pk) => {
                      const has = Boolean(gMeta.perks[pk.id]);
                      return `
                        <div class="list-item" style="padding:4px 8px !important">
                          <span style="font-size:0.8rem">${pk.name}</span>
                          <button class="btn ${has ? "btn-ghost" : "btn-primary"} btn-sm btn-clan-perk" data-perk="${pk.id}" data-cost="${pk.cost}" ${has ? "disabled" : ""}>
                            ${has ? "✓ Aktiv" : `${pk.cost.toLocaleString("de-DE")} €`}
                          </button>
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              </div>

              <div style="margin-top:0.75rem;padding:0.65rem;border-radius:5px;background:#0d1016;border:1px solid #262d3b">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px">
                  <strong>📦 Clan-Inventar (Wie dein normales Inventar)</strong>
                  <div class="btn-row">
                    <select id="clan-inv-dep-sel" style="min-width:170px">
                      ${depositable.length ? depositable.map((d) => `<option value="${d.key}">${d.label}</option>`).join("") : `<option value="">Keine Items zum Einlagern</option>`}
                    </select>
                    <button class="btn btn-primary btn-sm" id="btn-clan-inv-dep" ${depositable.length ? "" : "disabled"}>Einlagern</button>
                  </div>
                </div>
                <div class="inv-list" style="max-height:180px;overflow-y:auto">
                  ${gArmory.length ? gArmory.map((it) => `
                    <div class="inv-row" style="padding:6px 10px !important">
                      <div class="inv-row-main">
                        <div class="inv-row-title">
                          <strong>${it.name}</strong>
                          <span class="badge">${it.catLabel}</span>
                          <span class="badge" style="color:#f5c451">${it.qty}×</span>
                        </div>
                      </div>
                      <button class="btn btn-gold btn-sm btn-clan-inv-wd" data-uid="${it.uid}">Nehmen (1×)</button>
                    </div>
                  `).join("") : `<p class="muted" style="font-size:0.82rem">Das Clan-Inventar ist noch leer. Lagere oben Werkzeuge, Medizin, Drogen oder Waffen ein!</p>`}
                </div>
              </div>

              <div style="margin-top:0.75rem;padding:0.65rem;border-radius:5px;background:#0d1016;border:1px solid #262d3b">
                <strong>🏴‍☠️ Schutzgeld &amp; Bezirks-Sabotage</strong>
                <p class="muted" style="font-size:0.8rem;margin:4px 0 6px">Kassiere Schutzgeld von kontrollierten Bezirken (+400 € pro Bezirk in Clan-Kasse, 5m CD) oder sabotiere rivalisierende Bezirke (-15 Energy → +500 € Beute &amp; -50 Gegner-Kontrolle).</p>
                <div class="btn-row">
                  <button class="btn btn-gold btn-sm" id="btn-gang-protection">💰 Schutzgeld eintreiben</button>
                  <button class="btn btn-danger btn-sm" id="btn-gang-sabotage">💣 Rivalen-Bezirk sabotieren (-15 Energy)</button>
                </div>
              </div>

              <div style="margin-top:0.75rem;padding:0.65rem;border-radius:5px;background:#0d1016;border:1px solid #262d3b">
                <strong>💬 Interner Clan-Chat (${me.gangName})</strong>
                <div style="max-height:110px;overflow-y:auto;margin:6px 0;font-size:0.82rem;display:flex;flex-direction:column;gap:3px">
                  ${gChat.length ? gChat.slice(0, 8).map((c) => `<div><strong style="color:${me.gangColor || "#f5c451"}">${c.name}:</strong> ${c.text}</div>`).join("") : `<span class="muted">Noch keine Clan-Nachrichten.</span>`}
                </div>
                <div class="btn-row">
                  <input id="gang-chat-inp" type="text" maxlength="120" placeholder="Nachricht an deinen Clan..." style="flex:1;min-width:160px" />
                  <button class="btn btn-primary btn-sm" id="btn-gang-chat-send">Senden</button>
                </div>
              </div>
            `;
          })()
        : `
          <div class="btn-row" style="margin-top:0.5rem;">
            <input id="new-gang-name" type="text" maxlength="20" placeholder="Clan-Name" style="flex:1;min-width:160px;" />
            <select id="new-gang-color">${GANG_COLORS.map((c) => `<option value="${c.hex}">${c.name}</option>`).join("")}</select>
            <button class="btn btn-primary btn-sm" id="btn-create-gang">Clan gründen (1.000 € · ab Lvl 4)</button>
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
      <h4>🏠 Dein Haus-Innenraum: ${house.name} (${usedSlots}/${maxSlots} Raum-Slots belegt · Max-Energy: ${house.maxEnergy})</h4>
      <p class="subtitle">Tresor: <strong>${(me.vault || 0).toLocaleString("de-DE")} / ${vaultCap.toLocaleString("de-DE")} €</strong> · Pflanzen: <strong>${me.resources?.plants || 0}g</strong> · Chemikalien: <strong>${me.resources?.chemicals || 0}L</strong></p>
      <div class="btn-row" style="margin-bottom:0.75rem;">
        <button class="btn btn-primary btn-sm" id="btn-vault-dep">1.000 € in Tresor</button>
        <button class="btn btn-ghost btn-sm" id="btn-vault-wd">1.000 € aus Tresor</button>
      </div>

      <div class="crime-grid" style="margin-bottom:0.85rem;">
        ${Array.from({ length: maxSlots }, (_, idx) => {
          const room = installedRooms[idx];
          if (room) {
            let actionBtn = "";
            if (room.id === "plantation") {
              actionBtn = `<button class="btn btn-primary btn-sm" id="btn-harvest-plant">🌿 Ernten (-5 Energy)</button>`;
            } else if (room.id === "doctor") {
              actionBtn = `<button class="btn btn-primary btn-sm" id="btn-house-heal">🏥 Gratis Heilen (+25 HP)</button>`;
            }
            return `
              <div class="crime-item" style="border:1px solid #f5c451;">
                <div class="crime-top"><strong>Raum #${idx + 1}: ${room.name}</strong><span class="badge">Aktiv</span></div>
                <div class="crime-meta"><span>${room.desc}</span></div>
                ${actionBtn}
              </div>
            `;
          }
          return `
            <div class="crime-item" style="border:1px dashed rgba(255,255,255,0.2);">
              <div class="crime-top"><strong>Raum #${idx + 1}: Leer</strong><span class="badge">Freier Slot</span></div>
              <div class="crime-meta"><span>Wähle unten einen Raum zum Einbauen!</span></div>
            </div>
          `;
        }).join("")}
      </div>

      ${me.houseUpgrades?.druglab ? `
        <div class="card" style="background:rgba(168,85,247,0.08);border-color:rgba(168,85,247,0.35);">
          <h4>🧪 Drogen-Labor (Pflanzen + Chemikalien → Drogen craften)</h4>
          <div class="btn-row">
            ${DRUG_RECIPES.map((r) => {
              const ok = (me.resources?.plants || 0) >= r.plants && (me.resources?.chemicals || 0) >= r.chemicals;
              return `<button class="btn btn-gold btn-sm btn-craft-drug" data-id="${r.id}" ${!ok ? "disabled" : ""}>${r.name} (${r.plants}g Pfl. + ${r.chemicals}L Chem.)</button>`;
            }).join("")}
          </div>
        </div>
      ` : ""}

      <h4 style="margin-top:0.5rem;">🔨 Räume einbauen (Freie Slots: ${Math.max(0, maxSlots - usedSlots)})</h4>
      <div class="btn-row" style="margin-bottom:0.85rem;">
        ${availableRooms.map((r) => `
          <button class="btn btn-gold btn-sm btn-house-upg" data-id="${r.id}" ${usedSlots >= maxSlots ? "disabled" : ""}>➕ ${r.name} (${r.cost.toLocaleString("de-DE")} €)</button>
        `).join("")}
      </div>

      <h4>🏡 Größeres Haus kaufen (Mehr Raum-Slots &amp; Max-Energy!)</h4>
      <div class="crime-grid">
        ${HOUSING_TIERS.map((h) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${h.name}</strong><span class="badge">${h.slots} Slots · ${h.maxEnergy} Energy</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-house" data-house="${h.id}" ${house.id === h.id ? "disabled" : ""}>${house.id === h.id ? "Bewohnt" : `${h.cost.toLocaleString("de-DE")} €`}</button>
          </div>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏢 Firmen (Lvl 1–5) — NPCs &amp; Mitschüler anstellen</h4>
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
          <button class="btn btn-gold btn-sm" id="btn-hire-classmate">Mitschüler anwerben (1.000 €)</button>
        </div>
      ` : ""}

      <div style="margin-top:1rem;padding-top:0.75rem;border-top:1px solid rgba(255,255,255,0.08)">
        <h4>📋 Spieler-Firmen-Jobbörse &amp; Produktion</h4>
        <p class="subtitle">Firmenbesitzer zahlen Gehalt pro Schicht — Mitarbeiter produzieren Waren direkt fürs Lager des Chefs!</p>
        ${Object.values(me.companies || {}).some((v) => v > 0) ? `
          <div class="btn-row" style="margin:0.5rem 0;">
            <select id="comp-job-prod">
              <option value="steelPlates">Stahlplatten (2×/Schicht)</option>
              <option value="microchips">Mikrochips (2×/Schicht)</option>
              <option value="standard">Standard-Munition (5×/Schicht)</option>
              <option value="bandage">Bandagen (3×/Schicht)</option>
            </select>
            <input id="comp-job-salary" type="number" min="150" step="50" value="600" style="width:110px" placeholder="Gehalt €" />
            <button class="btn btn-primary btn-sm" id="btn-post-comp-job">Stelle ausschreiben</button>
          </div>
        ` : ""}
        <div class="list-grid" id="comp-jobs-list" style="margin-top:6px">
          ${(() => {
            let jobs = [];
            try { jobs = JSON.parse(localStorage.getItem("cc_company_jobs") || "[]"); } catch { jobs = []; }
            if (!jobs.length) return `<p class="muted">Keine offenen Spieler-Firmen-Jobs.</p>`;
            return jobs.map((j) => `
              <div class="list-item">
                <div>
                  <strong>🏢 ${j.ownerName}s Firma</strong> — Produziert <strong>${j.prodName}</strong>
                  <span class="badge" style="color:#4ade80">Gehalt: ${j.salary.toLocaleString("de-DE")} €/Schicht</span>
                </div>
                <button class="btn btn-gold btn-sm btn-work-comp-job" data-id="${j.id}">💼 Schicht arbeiten (-10 En)</button>
              </div>
            `).join("");
          })()}
        </div>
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
  container.querySelector("#btn-gang-donate-big")?.addEventListener("click", () => onGangDonate(10000));
  container.querySelector("#btn-gang-oc")?.addEventListener("click", () => onStartOrganizedCrime());
  container.querySelector("#btn-gang-upg-energy")?.addEventListener("click", () => onBuyGangUpgrade("energy", 25000));
  container.querySelector("#btn-gang-upg-crime")?.addEventListener("click", () => onBuyGangUpgrade("crime", 35000));
  container.querySelector("#btn-gang-upg-combat")?.addEventListener("click", () => onBuyGangUpgrade("combat", 50000));
  container.querySelectorAll(".btn-join-gang").forEach((b) => b.addEventListener("click", () => onJoinGang(b.dataset.name, b.dataset.color)));
  container.querySelector("#btn-vault-dep")?.addEventListener("click", () => onVaultTransfer(1000));
  container.querySelector("#btn-vault-wd")?.addEventListener("click", () => onVaultTransfer(-1000));
  container.querySelectorAll(".btn-buy-house").forEach((b) => b.addEventListener("click", () => onBuyHousing(b.dataset.house)));
  container.querySelectorAll(".btn-house-upg").forEach((b) => b.addEventListener("click", () => onBuyHouseUpgrade(b.dataset.id)));
  container.querySelector("#btn-harvest-plant")?.addEventListener("click", () => onHarvestPlantation());
  container.querySelector("#btn-house-heal")?.addEventListener("click", () => onHouseHeal());
  container.querySelectorAll(".btn-craft-drug").forEach((b) => b.addEventListener("click", () => onCraftDrug(b.dataset.id)));
  container.querySelectorAll(".btn-buy-comp").forEach((b) => b.addEventListener("click", () => onBuyCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-upg-comp").forEach((b) => b.addEventListener("click", () => onUpgradeCompany(b.dataset.comp)));
  container.querySelectorAll(".btn-hire-npc").forEach((b) => b.addEventListener("click", () => onHireCompanyNpc(b.dataset.comp)));
  container.querySelector("#btn-hire-classmate")?.addEventListener("click", () => {
    const uid = container.querySelector("#hire-classmate-uid")?.value;
    if (uid) onInviteClassmateCompany(uid);
  });
  container.querySelector("#btn-post-comp-job")?.addEventListener("click", () => {
    const prodEl = container.querySelector("#comp-job-prod");
    const salEl = container.querySelector("#comp-job-salary");
    if (!prodEl || !salEl) return;
    const prod = prodEl.value;
    const prodName = prodEl.options[prodEl.selectedIndex]?.text || prod;
    const salary = Math.max(150, Math.round(Number(salEl.value || 600)));
    let jobs = [];
    try { jobs = JSON.parse(localStorage.getItem("cc_company_jobs") || "[]"); } catch { jobs = []; }
    jobs.unshift({ id: `cj_${Date.now()}`, ownerUid: me.uid, ownerName: me.name, prod, prodName, salary });
    localStorage.setItem("cc_company_jobs", JSON.stringify(jobs.slice(0, 12)));
    renderFactionsAndEmpireView({
      container, me, players, onCreateGang, onJoinGang, onLeaveGang, onGangDonate, onBuyGangUpgrade,
      onStartOrganizedCrime, onBuyHousing, onBuyHouseUpgrade, onHarvestPlantation, onCraftDrug, onHouseHeal,
      onVaultTransfer, onBuyCompany, onUpgradeCompany, onHireCompanyNpc, onInviteClassmateCompany
    });
  });
  container.querySelectorAll(".btn-work-comp-job").forEach((b) => {
    b.addEventListener("click", () => {
      let jobs = [];
      try { jobs = JSON.parse(localStorage.getItem("cc_company_jobs") || "[]"); } catch { jobs = []; }
      const job = jobs.find((x) => x.id === b.dataset.id);
      if (job && window.__ccWorkCompanyJob) window.__ccWorkCompanyJob(job);
    });
  });

  container.querySelectorAll(".btn-clan-perk").forEach((b) => {
    b.addEventListener("click", () => window.__ccGangAction?.("buy_perk", { perkId: b.dataset.perk, cost: Number(b.dataset.cost || 0) }));
  });
  container.querySelector("#btn-clan-inv-dep")?.addEventListener("click", () => {
    const key = container.querySelector("#clan-inv-dep-sel")?.value;
    if (key) window.__ccGangAction?.("clan_inv_dep", { key });
  });
  container.querySelectorAll(".btn-clan-inv-wd").forEach((b) => {
    b.addEventListener("click", () => window.__ccGangAction?.("clan_inv_wd", { uid: b.dataset.uid }));
  });
  container.querySelector("#btn-gang-protection")?.addEventListener("click", () => window.__ccGangAction?.("collect_protection"));
  container.querySelector("#btn-gang-sabotage")?.addEventListener("click", () => window.__ccGangAction?.("sabotage_district"));
  const sendGangChat = () => {
    const inp = container.querySelector("#gang-chat-inp");
    const txt = inp?.value?.trim();
    if (!txt || !me.gangName) return;
    let gChat = [];
    try { gChat = JSON.parse(localStorage.getItem(`cc_gang_chat_${me.gangName}`) || "[]"); } catch {}
    gChat.unshift({ name: me.name, text: txt, at: Date.now() });
    localStorage.setItem(`cc_gang_chat_${me.gangName}`, JSON.stringify(gChat.slice(0, 20)));
    renderFactionsAndEmpireView({
      container, me, players, onCreateGang, onJoinGang, onLeaveGang, onGangDonate, onBuyGangUpgrade,
      onStartOrganizedCrime, onBuyHousing, onBuyHouseUpgrade, onHarvestPlantation, onCraftDrug, onHouseHeal,
      onVaultTransfer, onBuyCompany, onUpgradeCompany, onHireCompanyNpc, onInviteClassmateCompany
    });
  };
  container.querySelector("#btn-gang-chat-send")?.addEventListener("click", sendGangChat);
  container.querySelector("#gang-chat-inp")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); sendGangChat(); }
  });
}
