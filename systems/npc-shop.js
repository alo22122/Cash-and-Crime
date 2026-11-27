// Phase 7: NPC Basic-Shop (stündliches Limit) & Torn-Inventar (Booster mit 2-Min-Cooldown & Handel)
import { WEAPONS_PRIMARY, WEAPONS_MELEE, ARMOR_BODY, ARMOR_HELMET, TOOLS, LOOT_ITEMS } from "../data/catalog.js";

export const BOOSTERS = {
  energyDrink: { id: "energyDrink", name: "Energy-Drink", cost: 450, type: "energy", amount: 25, desc: "+25 Energy (2 Min. Cooldown)" },
  espresso: { id: "espresso", name: "Doppelter Espresso", cost: 380, type: "nerve", amount: 8, desc: "+8 Nerve (2 Min. Cooldown)" },
  beer: { id: "beer", name: "Untergrund-Bier", cost: 650, type: "nerve", amount: 12, desc: "+12 Nerve (2 Min. Cooldown)" }
};

export const NPC_BASIC_GEAR = [
  { slot: "melee", id: "knuckles", ...WEAPONS_MELEE.knuckles },
  { slot: "melee", id: "knife", ...WEAPONS_MELEE.knife },
  { slot: "primary", id: "pistol", ...WEAPONS_PRIMARY.pistol },
  { slot: "body", id: "leather", ...ARMOR_BODY.leather },
  { slot: "helmet", id: "moto", ...ARMOR_HELMET.moto }
];

const HOURLY_LIMIT = 3;
const BOOSTER_COOLDOWN_MS = 120000; // 2 Minuten

export function getHourlyShopCount(me, itemId) {
  const curHour = Math.floor(Date.now() / (1000 * 60 * 60));
  if (me?.shopHour !== curHour) return 0;
  return me?.shopBought?.[itemId] || 0;
}

export function getBoosterCooldownSec(me) {
  if (!me?.boosterCooldownUntil) return 0;
  return Math.max(0, Math.ceil((me.boosterCooldownUntil - Date.now()) / 1000));
}

export function renderNpcShopAndInventoryView({
  container,
  me,
  onBuyBooster,
  onUseBooster,
  onSellBoosterMarket,
  onBuyBasicGear
}) {
  const cdSec = getBoosterCooldownSec(me);

  let html = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert der NPC-Shop &amp; dein Stadt-Inventar?</strong>
      <span>Der NPC-Kiosk verkauft <b>Booster</b> (max. ${HOURLY_LIMIT}× pro Stunde/Spieler) und <b>Basic-Waffen/Rüstungen</b>. High-End-Gear gibt es nur per Crafting oder Auktion! Booster haben einen <b>2-Minuten-Cooldown</b> und können auch auf dem Marktplatz verkauft werden.</span>
    </div>

    <div class="card">
      <h4>🥤 NPC-Kiosk: Energy- &amp; Nerve-Booster (Limit: ${HOURLY_LIMIT}/Stunde)</h4>
      <div class="crime-grid">
        ${Object.values(BOOSTERS).map((b) => {
          const bought = getHourlyShopCount(me, b.id);
          const left = Math.max(0, HOURLY_LIMIT - bought);
          return `
            <div class="crime-item ${left === 0 ? "disabled" : ""}">
              <div class="crime-top"><strong>${b.name}</strong><span class="badge">${b.cost} €</span></div>
              <div class="crime-meta"><span>${b.desc}</span><span>Vorrat: ${left}/${HOURLY_LIMIT} diese Std.</span></div>
              <button class="btn btn-primary btn-sm btn-buy-booster" data-id="${b.id}" ${left === 0 ? "disabled" : ""}>
                ${left === 0 ? "Stunden-Limit erreicht" : `Kaufen (${b.cost} €)`}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🎒 Dein Stadt-Inventar &amp; Booster ${cdSec > 0 ? `<span class="badge">⏳ Cooldown: ${cdSec}s</span>` : ""}</h4>
      <div class="crime-grid">
        ${Object.values(BOOSTERS).map((b) => {
          const owned = me.boosters?.[b.id] || 0;
          return `
            <div class="crime-item ${owned < 1 ? "disabled" : ""}">
              <div class="crime-top"><strong>${b.name}</strong><span class="badge">${owned}× im Rucksack</span></div>
              <div class="crime-meta"><span>${b.desc}</span></div>
              <div class="btn-row">
                <button class="btn btn-gold btn-sm btn-use-booster" data-id="${b.id}" ${owned < 1 || cdSec > 0 ? "disabled" : ""}>
                  ${cdSec > 0 ? `⏳ ${cdSec}s` : "Benutzen"}
                </button>
                <button class="btn btn-ghost btn-sm btn-sell-booster" data-id="${b.id}" ${owned < 1 ? "disabled" : ""}>
                  Auf Markt (${Math.round(b.cost * 1.4)} €)
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
      <div class="resource-chips" style="margin-top:0.75rem;">
        ${Object.entries(me.inventory || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span class="chip">🛠️ ${TOOLS[k]?.name || k}: <strong>${v}×</strong></span>`).join("")}
        ${Object.entries(me.loot || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span class="chip">💎 ${LOOT_ITEMS[k]?.name || k}: <strong>${v}×</strong></span>`).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🔫 NPC-Basic-Arsenal (Nur Einsteiger-Gear)</h4>
      <div class="crime-grid">
        ${NPC_BASIC_GEAR.map((g) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${g.name}</strong><span class="badge">${g.cost} €</span></div>
            <div class="crime-meta"><span>Slot: ${g.slot}</span><span>${g.dmg ? `DMG ${g.dmg}` : `DEF ${g.def}`}</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-basic" data-slot="${g.slot}" data-id="${g.id}">Kaufen &amp; Ausrüsten</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-buy-booster").forEach((b) => b.addEventListener("click", () => onBuyBooster(b.dataset.id)));
  container.querySelectorAll(".btn-use-booster").forEach((b) => b.addEventListener("click", () => onUseBooster(b.dataset.id)));
  container.querySelectorAll(".btn-sell-booster").forEach((b) => b.addEventListener("click", () => onSellBoosterMarket(b.dataset.id)));
  container.querySelectorAll(".btn-buy-basic").forEach((b) => b.addEventListener("click", () => onBuyBasicGear(b.dataset.slot, b.dataset.id)));
}

export { HOURLY_LIMIT, BOOSTER_COOLDOWN_MS };
