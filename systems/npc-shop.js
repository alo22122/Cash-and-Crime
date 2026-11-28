// Interaktiver NPC-Shop & RPG-Inventar mit visuellen 5-Slot-Equipment-Feldern
import {
  WEAPONS_PRIMARY,
  WEAPONS_MELEE,
  WEAPONS_THROWABLE,
  ARMOR_BODY,
  ARMOR_HELMET,
  WEAPON_MODS,
  MEDS,
  DRUGS,
  TOOLS,
  LOOT_ITEMS
} from "../data/catalog.js?v=24";
import { calcBattlePower } from "./combat.js?v=24";

export const BOOSTERS = {
  energyDrink: { id: "energyDrink", name: "Energy-Drink", icon: "⚡", cost: 450, type: "energy", amount: 25, desc: "+25 Energy (2 Min. Cooldown)" },
  espresso: { id: "espresso", name: "Doppelter Espresso", icon: "☕", cost: 380, type: "nerve", amount: 8, desc: "+8 Nerve (2 Min. Cooldown)" },
  beer: { id: "beer", name: "Untergrund-Bier", icon: "🍺", cost: 650, type: "nerve", amount: 12, desc: "+12 Nerve (2 Min. Cooldown)" }
};

export const NPC_BASIC_GEAR = [
  { slot: "melee", id: "knuckles", icon: "🥊", ...WEAPONS_MELEE.knuckles },
  { slot: "melee", id: "knife", icon: "🔪", ...WEAPONS_MELEE.knife },
  { slot: "primary", id: "pistol", icon: "🔫", ...WEAPONS_PRIMARY.pistol },
  { slot: "body", id: "leather", icon: "🧥", ...ARMOR_BODY.leather },
  { slot: "helmet", id: "moto", icon: "🪖", ...ARMOR_HELMET.moto }
];

export const NPC_STARTER_TOOLS = [
  { id: "lockpick", icon: "🗝️", ...TOOLS.lockpick },
  { id: "skimmer", icon: "💳", ...TOOLS.skimmer }
];

const HOURLY_LIMIT = 3;
const BOOSTER_COOLDOWN_MS = 120000; // 2 Minuten

let shopCategory = "all";

export function getHourlyShopCount(me, itemId) {
  const curHour = Math.floor(Date.now() / (1000 * 60 * 60));
  if (me?.shopHour !== curHour) return 0;
  return me?.shopBought?.[itemId] || 0;
}

export function getBoosterCooldownSec(me) {
  if (!me?.boosterCooldownUntil) return 0;
  return Math.max(0, Math.ceil((me.boosterCooldownUntil - Date.now()) / 1000));
}

function getGearDef(slot, id) {
  if (!id) return null;
  if (slot === "primary") return WEAPONS_PRIMARY[id] || null;
  if (slot === "melee") return WEAPONS_MELEE[id] || null;
  if (slot === "throwable") return WEAPONS_THROWABLE[id] || null;
  if (slot === "body") return ARMOR_BODY[id] || null;
  if (slot === "helmet") return ARMOR_HELMET[id] || null;
  return null;
}

const SLOT_META = [
  { key: "primary", label: "Primärwaffe", icon: "🔫", statLabel: "DMG" },
  { key: "melee", label: "Nahkampf", icon: "🔪", statLabel: "DMG" },
  { key: "throwable", label: "Wurfwaffe", icon: "💣", statLabel: "DMG" },
  { key: "body", label: "Körperrüstung", icon: "🦺", statLabel: "DEF" },
  { key: "helmet", label: "Helm", icon: "🪖", statLabel: "DEF" }
];

export function renderNpcShopAndInventoryView({
  container,
  me,
  section = "all",
  onBuyBooster,
  onUseBooster,
  onSellBoosterMarket,
  onBuyBasicGear,
  onBuyShopMed,
  onBuyShopTool,
  onEquipGear,
  onUnequipGear,
  onSellGearMarket,
  onUseMed,
  onUseDrug
}) {
  const cdSec = getBoosterCooldownSec(me);
  const eq = me.loadout || {};
  const totalMoney = Math.round((me.cash || 0) + (me.bank || 0));

  // Sammle alle besessenen Ausrüstungsgegenstände (inkl. aktuell ausgerüstete)
  const ownedGear = {
    primary: new Set(me.ownedGear?.primary || []),
    melee: new Set(me.ownedGear?.melee || []),
    throwable: new Set(me.ownedGear?.throwable || []),
    body: new Set(me.ownedGear?.body || []),
    helmet: new Set(me.ownedGear?.helmet || [])
  };
  for (const s of SLOT_META) {
    if (eq[s.key]) ownedGear[s.key].add(eq[s.key]);
  }

  let html = "";

  if (section === "all" || section === "shop") {
    const showBoosters = shopCategory === "all" || shopCategory === "boosters";
    const showGear = shopCategory === "all" || shopCategory === "gear";
    const showMeds = shopCategory === "all" || shopCategory === "meds";
    const showTools = shopCategory === "all" || shopCategory === "tools";

    html += `
      <div class="torn-section-header">
        <h2>🛒 Neon-City NPC-Shop</h2>
        <p>Kaufe Booster, Einsteiger-Ausrüstung, Medizin und Werkzeuge. Verfügbares Geld: <strong class="mono" style="color:#4ade80">${totalMoney.toLocaleString("de-DE")} €</strong> (Bargeld + Bank).</p>
      </div>

      <div class="craft-filter-row" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        ${[
          ["all", "Alles"],
          ["boosters", "⚡ Booster"],
          ["gear", "🔫 Waffen & Rüstung"],
          ["meds", "💊 Medizin"],
          ["tools", "🛠️ Werkzeuge"]
        ].map(([k, lbl]) => `
          <button type="button" class="btn btn-sm ${shopCategory === k ? "btn-primary" : "btn-ghost"} shop-cat-btn" data-cat="${k}">${lbl}</button>
        `).join("")}
      </div>
    `;

    if (showBoosters) {
      html += `
        <div class="card">
          <div class="card-head">
            <h4>⚡ Energy- &amp; Nerve-Booster (Limit: ${HOURLY_LIMIT}/Stunde)</h4>
            <span class="badge">Sofort im Rucksack</span>
          </div>
          <div class="crime-grid" style="margin-top:8px">
            ${Object.values(BOOSTERS).map((b) => {
              const bought = getHourlyShopCount(me, b.id);
              const left = Math.max(0, HOURLY_LIMIT - bought);
              const inBag = me.boosters?.[b.id] || 0;
              return `
                <div class="crime-item ${left === 0 ? "disabled" : ""}">
                  <div class="crime-top"><strong>${b.icon} ${b.name}</strong><span class="badge">${b.cost} €</span></div>
                  <div class="crime-meta"><span>${b.desc}</span><span>Im Besitz: ${inBag}× · Vorrat: ${left}/${HOURLY_LIMIT}</span></div>
                  <button class="btn btn-primary btn-sm btn-buy-booster" data-id="${b.id}" ${left === 0 ? "disabled" : ""}>
                    ${left === 0 ? "Stunden-Limit erreicht" : `Kaufen (${b.cost} €)`}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    if (showGear) {
      html += `
        <div class="card">
          <div class="card-head">
            <h4>🔫 Einsteiger-Waffen &amp; Schutzkleidung</h4>
            <span class="badge">Wird direkt ausgerüstet</span>
          </div>
          <p class="muted" style="font-size:0.82rem;margin-bottom:8px">High-End-Waffen (AK-47, Taktische Weste) kannst du im Arsenal kaufen oder an der <strong>Werkbank</strong> selbst bauen!</p>
          <div class="crime-grid">
            ${NPC_BASIC_GEAR.map((g) => {
              const isEquipped = eq[g.slot] === g.id;
              const isOwned = ownedGear[g.slot]?.has(g.id);
              return `
                <div class="crime-item" style="${isEquipped ? "border-color:rgba(34,197,94,0.55)" : ""}">
                  <div class="crime-top">
                    <strong>${g.icon} ${g.name}</strong>
                    <span class="badge">${isEquipped ? "✓ Ausgerüstet" : isOwned ? "✓ Im Besitz" : `${g.cost} €`}</span>
                  </div>
                  <div class="crime-meta">
                    <span>Slot: ${SLOT_META.find((s) => s.key === g.slot)?.label || g.slot}</span>
                    <span>${g.dmg ? `DMG ${g.dmg} · ACC ${g.acc || 80}%` : `DEF +${g.def}`}</span>
                  </div>
                  <button class="btn ${isOwned ? "btn-ghost" : "btn-primary"} btn-sm btn-buy-basic" data-slot="${g.slot}" data-id="${g.id}" ${isEquipped ? "disabled" : ""}>
                    ${isEquipped ? "Bereits angelegt" : isOwned ? "Aus Inventar anlegen" : `Kaufen (${g.cost} €)`}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    if (showMeds) {
      html += `
        <div class="card">
          <div class="card-head">
            <h4>💊 Apotheke &amp; Medizin</h4>
            <span class="badge">Heilt HP &amp; verkürzt Krankenhaus</span>
          </div>
          <div class="crime-grid" style="margin-top:8px">
            ${Object.values(MEDS).map((m) => {
              const owned = me.meds?.[m.id] || 0;
              return `
                <div class="crime-item">
                  <div class="crime-top"><strong>💊 ${m.name}</strong><span class="badge">${m.cost} €</span></div>
                  <div class="crime-meta"><span>+${m.heal} HP · -${m.reduceSec || 0}s Klinik</span><span>Im Besitz: ${owned}×</span></div>
                  <button class="btn btn-primary btn-sm btn-buy-shop-med" data-id="${m.id}">Kaufen (${m.cost} €)</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    if (showTools) {
      html += `
        <div class="card">
          <div class="card-head">
            <h4>🛠️ Starter-Werkzeuge für Verbrechen</h4>
            <span class="badge">Für Einbrüche &amp; Skimming</span>
          </div>
          <div class="crime-grid" style="margin-top:8px">
            ${NPC_STARTER_TOOLS.map((t) => {
              const owned = me.inventory?.[t.id] || 0;
              return `
                <div class="crime-item">
                  <div class="crime-top"><strong>${t.icon} ${t.name}</strong><span class="badge">${t.cost} €</span></div>
                  <div class="crime-meta"><span>${t.desc}</span><span>Im Besitz: ${owned}×</span></div>
                  <button class="btn btn-primary btn-sm btn-buy-shop-tool" data-id="${t.id}">Kaufen (${t.cost} €)</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }
  }

  if (section === "all" || section === "inventory") {
    const activeMods = Object.entries(me.weaponMods || {}).filter(([, v]) => v).map(([k]) => WEAPON_MODS[k]?.name || k);
    const ownedTools = Object.entries(me.inventory || {}).filter(([, v]) => v > 0);
    const ownedLoot = Object.entries(me.loot || {}).filter(([, v]) => v > 0);
    const ownedMeds = Object.entries(me.meds || {}).filter(([, v]) => v > 0);
    const ownedDrugs = Object.entries(me.drugs || {}).filter(([, v]) => v > 0);

    html += `
      <div class="torn-section-header">
        <h2>🎒 Dein Inventar &amp; Ausrüstungs-Slots</h2>
        <p>Hier siehst du auf einen Blick, <strong>was du gerade angelegt hast</strong>, und kannst jederzeit Waffen, Rüstung, Booster, Medizin und Werkzeuge verwalten.</p>
      </div>

      <div class="card">
        <div class="card-head">
          <h4>🎯 Aktive Ausrüstungs-Slots (5 Slots)</h4>
          <span class="badge">⚔️ Kampfkraft: ${calcBattlePower(me)}</span>
        </div>
        ${activeMods.length ? `<div class="muted" style="font-size:0.82rem;margin-bottom:8px">🔧 Aktive Waffen-Mods: <strong>${activeMods.join(", ")}</strong></div>` : ""}
        <div class="equip-slots-grid">
          ${SLOT_META.map((s) => {
            const itemId = eq[s.key];
            const item = getGearDef(s.key, itemId);
            const statVal = item ? (item.dmg ? `DMG ${item.dmg}` : `DEF +${item.def}`) : "Leer";
            return `
              <div class="equip-slot-card ${item ? "equipped" : "empty"}">
                <div class="equip-slot-head">
                  <span class="muted" style="font-size:0.74rem;text-transform:uppercase;letter-spacing:0.05em">${s.icon} ${s.label}</span>
                  ${item ? `<span class="badge" style="color:#4ade80">${statVal}</span>` : `<span class="badge">Leer</span>`}
                </div>
                <div class="equip-slot-name">${item ? item.name : "Nichts ausgerüstet"}</div>
                ${item ? `
                  <button type="button" class="btn btn-ghost btn-sm btn-unequip-slot" data-slot="${s.key}" style="margin-top:6px">Ablegen</button>
                ` : `
                  <div class="muted" style="font-size:0.75rem;margin-top:6px">Im Shop/Arsenal anlegen</div>
                `}
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <h4>🛡️ Dein Ausrüstungs-Schrank (Besessene Waffen &amp; Rüstung)</h4>
        <div class="crime-grid" style="margin-top:8px">
          ${(() => {
            const cards = [];
            for (const s of SLOT_META) {
              for (const id of ownedGear[s.key]) {
                const def = getGearDef(s.key, id);
                if (!def) continue;
                const isEq = eq[s.key] === id;
                cards.push(`
                  <div class="crime-item" style="${isEq ? "border-color:rgba(34,197,94,0.55)" : ""}">
                    <div class="crime-top"><strong>${s.icon} ${def.name}</strong><span class="badge">${isEq ? "✓ Angelegt" : s.label}</span></div>
                    <div class="crime-meta"><span>${def.dmg ? `DMG ${def.dmg}` : `DEF +${def.def}`}</span></div>
                    <div class="btn-row">
                      <button class="btn ${isEq ? "btn-ghost" : "btn-primary"} btn-sm btn-equip-owned" data-slot="${s.key}" data-id="${id}" ${isEq ? "disabled" : ""}>
                        ${isEq ? "Aktiv" : "Ausrüsten"}
                      </button>
                      ${!isEq ? `<button class="btn btn-gold btn-sm btn-sell-gear-market" data-slot="${s.key}" data-id="${id}">💰 Auf Markt (${Math.round((def.cost || 1000) * 1.1).toLocaleString("de-DE")} €)</button>` : ""}
                    </div>
                  </div>
                `);
              }
            }
            return cards.length ? cards.join("") : `<p class="muted">Noch keine Ausrüstung im Schrank. Kaufe welche im <strong>NPC-Shop</strong> oder crafte sie an der <strong>Werkbank</strong>!</p>`;
          })()}
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h4>⚡ Booster im Rucksack ${cdSec > 0 ? `<span class="badge">⏳ Cooldown: ${cdSec}s</span>` : ""}</h4>
        </div>
        <div class="crime-grid" style="margin-top:8px">
          ${Object.values(BOOSTERS).map((b) => {
            const owned = me.boosters?.[b.id] || 0;
            return `
              <div class="crime-item ${owned < 1 ? "disabled" : ""}">
                <div class="crime-top"><strong>${b.icon} ${b.name}</strong><span class="badge">${owned}×</span></div>
                <div class="crime-meta"><span>${b.desc}</span></div>
                <div class="btn-row">
                  <button class="btn btn-gold btn-sm btn-use-booster" data-id="${b.id}" ${owned < 1 || cdSec > 0 ? "disabled" : ""}>
                    ${cdSec > 0 ? `⏳ ${cdSec}s` : "Benutzen"}
                  </button>
                  <button class="btn btn-ghost btn-sm btn-sell-booster" data-id="${b.id}" ${owned < 1 ? "disabled" : ""}>
                    Markt (${Math.round(b.cost * 1.4)} €)
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <h4>💊 Medizin &amp; 🌿 Drogen</h4>
        <div class="crime-grid" style="margin-top:8px">
          ${ownedMeds.map(([id, qty]) => {
            const m = MEDS[id];
            if (!m) return "";
            return `
              <div class="crime-item">
                <div class="crime-top"><strong>💊 ${m.name}</strong><span class="badge">${qty}×</span></div>
                <div class="crime-meta"><span>+${m.heal} HP</span></div>
                <button class="btn btn-primary btn-sm btn-inv-use-med" data-id="${id}">Benutzen</button>
              </div>
            `;
          }).join("")}
          ${ownedDrugs.map(([id, qty]) => {
            const d = DRUGS[id];
            if (!d) return "";
            return `
              <div class="crime-item">
                <div class="crime-top"><strong>🌿 ${d.name}</strong><span class="badge">${qty}×</span></div>
                <div class="crime-meta"><span>Gym-Boost ${d.gymBoost}×</span></div>
                <button class="btn btn-gold btn-sm btn-inv-use-drug" data-id="${id}">Nehmen</button>
              </div>
            `;
          }).join("")}
          ${!ownedMeds.length && !ownedDrugs.length ? `<p class="muted">Keine Medizin oder Drogen im Inventar.</p>` : ""}
        </div>
      </div>

      <div class="card">
        <h4>🛠️ Werkzeuge &amp; 💎 Diebesgut</h4>
        <div class="resource-chips" style="margin-top:6px">
          ${ownedTools.map(([k, v]) => `<span class="chip">🛠️ ${TOOLS[k]?.name || k}: <strong>${v}×</strong></span>`).join("")}
          ${ownedLoot.map(([k, v]) => `<span class="chip">💎 ${LOOT_ITEMS[k]?.name || k}: <strong>${v}×</strong></span>`).join("")}
          ${!ownedTools.length && !ownedLoot.length ? `<span class="muted">Keine Werkzeuge oder Diebesgut vorhanden.</span>` : ""}
        </div>
      </div>
    `;
  }

  container.innerHTML = html;

  container.querySelectorAll(".shop-cat-btn").forEach((b) => {
    b.addEventListener("click", () => {
      shopCategory = b.dataset.cat;
      renderNpcShopAndInventoryView({
        container, me, section,
        onBuyBooster, onUseBooster, onSellBoosterMarket, onBuyBasicGear,
        onBuyShopMed, onBuyShopTool, onEquipGear, onUnequipGear, onSellGearMarket, onUseMed, onUseDrug
      });
    });
  });

  container.querySelectorAll(".btn-buy-booster").forEach((b) => b.addEventListener("click", () => onBuyBooster(b.dataset.id)));
  container.querySelectorAll(".btn-use-booster").forEach((b) => b.addEventListener("click", () => onUseBooster(b.dataset.id)));
  container.querySelectorAll(".btn-sell-booster").forEach((b) => b.addEventListener("click", () => onSellBoosterMarket(b.dataset.id)));
  container.querySelectorAll(".btn-buy-basic").forEach((b) => b.addEventListener("click", () => onBuyBasicGear(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-buy-shop-med").forEach((b) => b.addEventListener("click", () => onBuyShopMed && onBuyShopMed(b.dataset.id)));
  container.querySelectorAll(".btn-buy-shop-tool").forEach((b) => b.addEventListener("click", () => onBuyShopTool && onBuyShopTool(b.dataset.id)));
  container.querySelectorAll(".btn-equip-owned").forEach((b) => b.addEventListener("click", () => onEquipGear && onEquipGear(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-unequip-slot").forEach((b) => b.addEventListener("click", () => onUnequipGear && onUnequipGear(b.dataset.slot)));
  container.querySelectorAll(".btn-sell-gear-market").forEach((b) => b.addEventListener("click", () => onSellGearMarket && onSellGearMarket(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-inv-use-med").forEach((b) => b.addEventListener("click", () => onUseMed && onUseMed(b.dataset.id)));
  container.querySelectorAll(".btn-inv-use-drug").forEach((b) => b.addEventListener("click", () => onUseDrug && onUseDrug(b.dataset.id)));
}

export { HOURLY_LIMIT, BOOSTER_COOLDOWN_MS };
