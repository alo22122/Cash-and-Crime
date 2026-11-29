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
  LOOT_ITEMS,
  RESOURCES,
  INTERMEDIATES,
  HAPPY_ITEMS
} from "../data/catalog.js?v=24";
import { calcBattlePower } from "./combat.js?v=25";
import { getRpgIcon } from "./icons.js?v=39";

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
let invCategory = "all";
let invSort = "cat";
let invSearch = "";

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
  onSellItemMarket,
  onRepairWeapon,
  onOpenCrate,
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
        <h2>🏬 Neon-City Stadt-Geschäfte (NPC-Läden)</h2>
        <p>Kaufe Grundausstattung oder verkaufe Überschuss für <strong>~15% Schrottpreis</strong> an NPCs (Tipp: Im <strong>Spieler-Markt</strong> verdienst du deutlich mehr!). Verfügbares Geld: <strong class="mono" style="color:#4ade80">${totalMoney.toLocaleString("de-DE")} €</strong>.</p>
      </div>

      <div class="craft-filter-row" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        ${[
          ["all", "🏬 Alle Läden"],
          ["boosters", "🛒 Bits 'n' Bobs (Kiosk)"],
          ["gear", "🔫 Waffenladen"],
          ["meds", "💊 Apotheke"],
          ["tools", "🛠️ Baumarkt"]
        ].map(([k, lbl]) => `
          <button type="button" class="btn btn-sm ${shopCategory === k ? "btn-primary" : "btn-ghost"} shop-cat-btn" data-cat="${k}">${lbl}</button>
        `).join("")}
      </div>
    `;

    if (showBoosters) {
      html += `
        <div class="card">
          <div class="card-head">
            <h4>🛒 Bits 'n' Bobs — Energy- &amp; Nerve-Booster (Limit: ${HOURLY_LIMIT}/Stunde)</h4>
            <span class="badge">Sofort im Rucksack</span>
          </div>
          <div class="crime-grid" style="margin-top:8px">
            ${Object.values(BOOSTERS).map((b) => {
              const bought = getHourlyShopCount(me, b.id);
              const left = Math.max(0, HOURLY_LIMIT - bought);
              const inBag = me.boosters?.[b.id] || 0;
              const npcSell = Math.max(10, Math.round(b.cost * 0.15));
              return `
                <div class="crime-item ${left === 0 ? "disabled" : ""}">
                  <div class="crime-top"><strong>${b.icon} ${b.name}</strong><span class="badge">${b.cost} €</span></div>
                  <div class="crime-meta"><span>${b.desc}</span><span>Im Besitz: ${inBag}× · Vorrat: ${left}/${HOURLY_LIMIT}</span></div>
                  <div class="btn-row">
                    <button class="btn btn-primary btn-sm btn-buy-booster" data-id="${b.id}" ${left === 0 ? "disabled" : ""}>
                      ${left === 0 ? "Stunden-Limit erreicht" : `Kaufen (${b.cost} €)`}
                    </button>
                    ${inBag > 0 ? `<button class="btn btn-ghost btn-sm btn-sell-npc-store" data-kind="booster" data-id="${b.id}">Verkaufen (+${npcSell} €)</button>` : ""}
                  </div>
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
              const npcSell = Math.max(15, Math.round((g.cost || 150) * 0.15));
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
                  <div class="btn-row">
                    <button class="btn ${isOwned ? "btn-ghost" : "btn-primary"} btn-sm btn-buy-basic" data-slot="${g.slot}" data-id="${g.id}" ${isEquipped ? "disabled" : ""}>
                      ${isEquipped ? "Bereits angelegt" : isOwned ? "Aus Inventar anlegen" : `Kaufen (${g.cost} €)`}
                    </button>
                    ${isOwned && !isEquipped ? `<button class="btn btn-ghost btn-sm btn-sell-npc-store" data-kind="gear" data-slot="${g.slot}" data-id="${g.id}">Ankauf (+${npcSell} €)</button>` : ""}
                  </div>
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
              const npcSell = Math.max(10, Math.round(m.cost * 0.15));
              return `
                <div class="crime-item">
                  <div class="crime-top"><strong>💊 ${m.name}</strong><span class="badge">${m.cost} €</span></div>
                  <div class="crime-meta"><span>+${m.heal} HP · -${m.reduceSec || 0}s Klinik</span><span>Im Besitz: ${owned}×</span></div>
                  <div class="btn-row">
                    <button class="btn btn-primary btn-sm btn-buy-shop-med" data-id="${m.id}">Kaufen (${m.cost} €)</button>
                    ${owned > 0 ? `<button class="btn btn-ghost btn-sm btn-sell-npc-store" data-kind="med" data-id="${m.id}">Verkaufen (+${npcSell} €)</button>` : ""}
                  </div>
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
              const npcSell = Math.max(10, Math.round(t.cost * 0.15));
              return `
                <div class="crime-item">
                  <div class="crime-top"><strong>${t.icon} ${t.name}</strong><span class="badge">${t.cost} €</span></div>
                  <div class="crime-meta"><span>${t.desc}</span><span>Im Besitz: ${owned}×</span></div>
                  <div class="btn-row">
                    <button class="btn btn-primary btn-sm btn-buy-shop-tool" data-id="${t.id}">Kaufen (${t.cost} €)</button>
                    ${owned > 0 ? `<button class="btn btn-ghost btn-sm btn-sell-npc-store" data-kind="tool" data-id="${t.id}">Verkaufen (+${npcSell} €)</button>` : ""}
                  </div>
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
    const items = [];

    // 1. Waffen & Rüstung (aus ownedGear + loadout)
    for (const s of SLOT_META) {
      const cat = (s.key === "body" || s.key === "helmet") ? "armor" : "weapons";
      for (const id of ownedGear[s.key]) {
        const def = getGearDef(s.key, id);
        if (!def) continue;
        const isEq = eq[s.key] === id;
        items.push({
          uid: `gear:${s.key}:${id}`,
          cat,
          catLabel: s.label,
          icon: s.icon,
          name: def.name,
          qty: 1,
          unitVal: def.cost || 0,
          meta: def.dmg ? `DMG ${def.dmg}${def.acc ? ` · ACC ${def.acc}%` : ""}` : `DEF +${def.def}`,
          equipped: isEq,
          kind: "gear",
          slot: s.key,
          id
        });
      }
    }

    // 2. Medizin
    for (const [id, qty] of Object.entries(me.meds || {})) {
      if (qty < 1) continue;
      const m = MEDS[id];
      if (!m) continue;
      items.push({
        uid: `med:${id}`,
        cat: "meds",
        catLabel: "Medizin",
        icon: "💊",
        name: m.name,
        qty,
        unitVal: m.cost || 0,
        meta: `+${m.heal} HP${m.reduceSec ? ` · -${m.reduceSec}s Klinik` : ""}${m.addictionReduce ? ` · -${m.addictionReduce}% Sucht` : ""}`,
        kind: "med",
        id
      });
    }

    // 3. Drogen
    for (const [id, qty] of Object.entries(me.drugs || {})) {
      if (qty < 1) continue;
      const d = DRUGS[id];
      if (!d) continue;
      items.push({
        uid: `drug:${id}`,
        cat: "drugs",
        catLabel: "Droge",
        icon: "🌿",
        name: d.name,
        qty,
        unitVal: d.cost || 0,
        meta: `Gym ${d.gymBoost}× · +${d.happyGain} Happy · OD ${Math.round((d.odChance || 0) * 100)}%`,
        kind: "drug",
        id
      });
    }

    // 4. Booster & Happy-Items
    for (const [id, qty] of Object.entries(me.boosters || {})) {
      if (qty < 1) continue;
      const b = BOOSTERS[id];
      if (!b) continue;
      items.push({
        uid: `booster:${id}`,
        cat: "boosters",
        catLabel: "Booster",
        icon: b.icon,
        name: b.name,
        qty,
        unitVal: b.cost || 0,
        meta: b.desc,
        kind: "booster",
        id
      });
    }
    for (const [id, qty] of Object.entries(me.happyItems || {})) {
      if (qty < 1) continue;
      const h = HAPPY_ITEMS[id];
      if (!h) continue;
      items.push({
        uid: `happy:${id}`,
        cat: "boosters",
        catLabel: "Happy-Item",
        icon: "🎁",
        name: h.name,
        qty,
        unitVal: h.cost || 0,
        meta: h.desc || `+${h.happy} Happy`,
        kind: "happy",
        id
      });
    }

    // 5. Werkzeuge & Diebesgut
    for (const [id, qty] of Object.entries(me.inventory || {})) {
      if (qty < 1) continue;
      const t = TOOLS[id];
      items.push({
        uid: `tool:${id}`,
        cat: "tools",
        catLabel: "Werkzeug",
        icon: "🛠️",
        name: t?.name || id,
        qty,
        unitVal: t?.cost || 0,
        meta: t?.desc || "Crime-Werkzeug",
        kind: "tool",
        id
      });
    }
    for (const [id, qty] of Object.entries(me.loot || {})) {
      if (qty < 1) continue;
      const l = LOOT_ITEMS[id];
      items.push({
        uid: `loot:${id}`,
        cat: "tools",
        catLabel: "Diebesgut",
        icon: "💎",
        name: l?.name || id,
        qty,
        unitVal: l?.value || 0,
        meta: `Hehler-Wert: ${(l?.value || 0).toLocaleString("de-DE")} €`,
        kind: "loot",
        id
      });
    }
    if ((me.blackCrates || 0) > 0) {
      items.push({
        uid: "crate:black",
        cat: "tools",
        catLabel: "Seltene Kiste",
        icon: "📦",
        name: "Schwarze Kiste",
        qty: me.blackCrates,
        unitVal: 5000,
        meta: "Öffnen mit 1× Dietrich → Waffen-Mods, Xanax oder bis 20.000 €!",
        kind: "crate",
        id: "blackCrate"
      });
    }

    // 6. Rohstoffe & Zwischenprodukte
    for (const [id, qty] of Object.entries(me.resources || {})) {
      if (qty < 1) continue;
      const r = RESOURCES[id];
      items.push({
        uid: `res:${id}`,
        cat: "resources",
        catLabel: "Rohstoff",
        icon: "🧱",
        name: r?.name || id,
        qty,
        unitVal: r?.basePrice || 0,
        meta: `Quelle: ${r?.source || "Sammeln"}`,
        kind: "resource",
        id
      });
    }
    for (const [id, qty] of Object.entries(me.intermediates || {})) {
      if (qty < 1) continue;
      const inter = INTERMEDIATES[id];
      items.push({
        uid: `inter:${id}`,
        cat: "resources",
        catLabel: "Zwischenprodukt",
        icon: "⚙️",
        name: inter?.name || id,
        qty,
        unitVal: inter?.basePrice || 0,
        meta: inter?.desc || "Crafting-Komponente",
        kind: "intermediate",
        id
      });
    }

    const totalInvValue = items.reduce((sum, it) => sum + (it.unitVal * it.qty), 0);
    const totalItemQty = items.reduce((sum, it) => sum + it.qty, 0);

    const catCounts = {
      all: items.length,
      weapons: items.filter((i) => i.cat === "weapons").length,
      armor: items.filter((i) => i.cat === "armor").length,
      meds: items.filter((i) => i.cat === "meds").length,
      drugs: items.filter((i) => i.cat === "drugs").length,
      boosters: items.filter((i) => i.cat === "boosters").length,
      tools: items.filter((i) => i.cat === "tools").length,
      resources: items.filter((i) => i.cat === "resources").length
    };

    const q = invSearch.trim().toLowerCase();
    let visibleItems = items.filter((it) => {
      if (invCategory !== "all" && it.cat !== invCategory) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.catLabel.toLowerCase().includes(q)) return false;
      return true;
    });

    const catOrder = { weapons: 1, armor: 2, meds: 3, drugs: 4, boosters: 5, tools: 6, resources: 7 };
    visibleItems.sort((a, b) => {
      if (invSort === "name_asc") return a.name.localeCompare(b.name, "de");
      if (invSort === "name_desc") return b.name.localeCompare(a.name, "de");
      if (invSort === "val_desc") return (b.unitVal * b.qty) - (a.unitVal * a.qty);
      if (invSort === "val_asc") return (a.unitVal * a.qty) - (b.unitVal * b.qty);
      if (invSort === "qty_desc") return b.qty - a.qty;
      return (catOrder[a.cat] || 99) - (catOrder[b.cat] || 99) || a.name.localeCompare(b.name, "de");
    });

    html += `
      <div class="torn-section-header">
        <h2>🎒 Dein Inventar &amp; Ausrüstung</h2>
        <p>Verwalte dein Haupt-Inventar, filtere nach Kategorien (Waffen, Rüstung, Drogen, Medizin, Booster, Rohstoffe) und rüste Items direkt aus.</p>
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
            const isWeaponSlot = s.key === "primary" || s.key === "melee";
            const dur = isWeaponSlot ? Math.max(0, Math.min(100, me.weaponDurability?.[s.key] ?? 100)) : 100;
            const repairIron = me.job === "mechanic" ? 1 : 2;
            const hasIron = (me.resources?.iron || 0) >= repairIron;
            return `
              <div class="equip-slot-card ${item ? "equipped" : "empty"}">
                <div class="equip-slot-head">
                  <span class="muted" style="display:inline-flex;align-items:center;gap:6px;font-size:0.74rem;text-transform:uppercase;letter-spacing:0.05em">${getRpgIcon(s.key)} ${s.label}</span>
                  ${item ? `<span class="badge" style="color:#4ade80">${statVal}</span>` : `<span class="badge">Leer</span>`}
                </div>
                <div class="equip-slot-name">${item ? item.name : "Nichts ausgerüstet"}</div>
                ${item && isWeaponSlot ? `<div class="muted" style="font-size:0.75rem;margin-top:3px;color:${dur < 30 ? "#f87171" : "#94a3b8"}">🔧 Haltbarkeit: <strong>${dur}%</strong></div>` : ""}
                ${item ? `
                  <div class="btn-row" style="margin-top:6px">
                    <button type="button" class="btn btn-ghost btn-sm btn-unequip-slot" data-slot="${s.key}">Ablegen</button>
                    ${isWeaponSlot && dur < 100 ? `<button type="button" class="btn btn-gold btn-sm btn-repair-weapon" data-slot="${s.key}" ${hasIron ? "" : "disabled"}>🔧 Reparieren (${repairIron}× Eisen)</button>` : ""}
                  </div>
                ` : `
                  <div class="muted" style="font-size:0.75rem;margin-top:6px">Unten im Inventar anlegen</div>
                `}
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <div class="inv-summary-bar">
          <div>
            <h4 style="margin:0">📦 Haupt-Inventar</h4>
            <span class="muted" style="font-size:0.8rem">${items.length} Item-Typen · ${totalItemQty.toLocaleString("de-DE")} Stück gesamt</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            ${cdSec > 0 ? `<span class="badge">⏳ Booster-Cooldown: ${cdSec}s</span>` : ""}
            <span class="badge">💰 Gesamtwert: ${totalInvValue.toLocaleString("de-DE")} €</span>
          </div>
        </div>

        <div class="subtabs-bar" style="margin-bottom:8px">
          ${[
            ["all", "📦 Alle"],
            ["weapons", "🔫 Waffen"],
            ["armor", "🛡️ Rüstung"],
            ["meds", "💊 Medizin"],
            ["drugs", "🌿 Drogen"],
            ["boosters", "⚡ Booster"],
            ["tools", "🛠️ Werkzeuge & Beute"],
            ["resources", "🧱 Rohstoffe & Teile"]
          ].map(([k, lbl]) => `
            <button type="button" class="subtab-btn inv-cat-btn ${invCategory === k ? "active" : ""}" data-cat="${k}">
              ${lbl} <span style="opacity:0.75">(${catCounts[k] || 0})</span>
            </button>
          `).join("")}
        </div>

        <div class="inv-toolbar">
          <input id="inv-search-input" class="inv-search" type="search" placeholder="🔍 Item suchen (z. B. AK-47, Xanax, Eisen)..." value="${invSearch.replace(/"/g, "&quot;")}" />
          <select id="inv-sort-select" class="inv-sort">
            <option value="cat" ${invSort === "cat" ? "selected" : ""}>Sortieren: Kategorie</option>
            <option value="name_asc" ${invSort === "name_asc" ? "selected" : ""}>Name (A → Z)</option>
            <option value="name_desc" ${invSort === "name_desc" ? "selected" : ""}>Name (Z → A)</option>
            <option value="val_desc" ${invSort === "val_desc" ? "selected" : ""}>Wert (Hoch → Niedrig)</option>
            <option value="val_asc" ${invSort === "val_asc" ? "selected" : ""}>Wert (Niedrig → Hoch)</option>
            <option value="qty_desc" ${invSort === "qty_desc" ? "selected" : ""}>Menge (Hoch → Niedrig)</option>
          </select>
        </div>

        <div class="inv-list">
          ${visibleItems.length ? visibleItems.map((it) => {
            const totalVal = it.unitVal * it.qty;
            let actionsHtml = "";
            if (it.kind === "gear") {
              if (it.equipped) {
                actionsHtml = `<button class="btn btn-ghost btn-sm btn-unequip-slot" data-slot="${it.slot}">✓ Angelegt · Ablegen</button>`;
              } else {
                const sellPrice = Math.max(100, Math.round((it.unitVal || 1000) * 1.1));
                actionsHtml = `
                  <button class="btn btn-primary btn-sm btn-equip-owned" data-slot="${it.slot}" data-id="${it.id}">Ausrüsten</button>
                  <button class="btn btn-gold btn-sm btn-sell-gear-market" data-slot="${it.slot}" data-id="${it.id}">💰 Markt (${sellPrice.toLocaleString("de-DE")} €)</button>
                `;
              }
            } else if (it.kind === "med") {
              const mPrice = Math.max(50, Math.round((it.unitVal || 200) * 1.25));
              actionsHtml = `
                <button class="btn btn-primary btn-sm btn-inv-use-med" data-id="${it.id}">Benutzen</button>
                <button class="btn btn-ghost btn-sm btn-sell-inv-market" data-kind="med" data-id="${it.id}">💰 Markt (${mPrice.toLocaleString("de-DE")} €)</button>
              `;
            } else if (it.kind === "drug") {
              const dPrice = Math.max(100, Math.round((it.unitVal || 400) * 1.25));
              actionsHtml = `
                <button class="btn btn-gold btn-sm btn-inv-use-drug" data-id="${it.id}">Nehmen</button>
                <button class="btn btn-ghost btn-sm btn-sell-inv-market" data-kind="drug" data-id="${it.id}">💰 Markt (${dPrice.toLocaleString("de-DE")} €)</button>
              `;
            } else if (it.kind === "booster") {
              actionsHtml = `
                <button class="btn btn-gold btn-sm btn-use-booster" data-id="${it.id}" ${cdSec > 0 ? "disabled" : ""}>${cdSec > 0 ? `⏳ ${cdSec}s` : "Benutzen"}</button>
                <button class="btn btn-ghost btn-sm btn-sell-booster" data-id="${it.id}">💰 Markt (${Math.round(it.unitVal * 1.4).toLocaleString("de-DE")} €)</button>
              `;
            } else if (it.kind === "tool" || it.kind === "resource" || it.kind === "intermediate") {
              const iPrice = Math.max(25, Math.round((it.unitVal || 100) * 1.25));
              actionsHtml = `
                <button class="btn btn-ghost btn-sm btn-sell-inv-market" data-kind="${it.kind}" data-id="${it.id}">💰 Markt (${iPrice.toLocaleString("de-DE")} €)</button>
              `;
            } else if (it.kind === "crate") {
              const hasPick = (me.inventory?.lockpick || 0) >= 1;
              actionsHtml = `
                <button class="btn btn-gold btn-sm btn-open-crate" ${hasPick ? "" : "disabled"}>🔓 Öffnen (1× Dietrich)</button>
              `;
            }

            return `
              <div class="inv-row ${it.equipped ? "is-equipped" : ""}">
                <div class="inv-row-main">
                  <div class="inv-row-title">
                    ${getRpgIcon(it.slot || it.kind || it.cat, it.equipped ? "#4ade80" : "#cbd5e1")}
                    <strong>${it.name}</strong>
                    <span class="badge">${it.catLabel}</span>
                    ${it.qty > 1 ? `<span class="badge" style="color:#f5c451">${it.qty.toLocaleString("de-DE")}×</span>` : ""}
                    ${it.equipped ? `<span class="badge" style="color:#4ade80">✓ Ausgerüstet</span>` : ""}
                  </div>
                  <div class="inv-row-meta">
                    <span>${it.meta}</span>
                  </div>
                </div>
                <div class="inv-row-right">
                  <div class="inv-row-val mono">
                    ${totalVal > 0 ? `${totalVal.toLocaleString("de-DE")} €` : "—"}
                    ${it.qty > 1 && it.unitVal > 0 ? `<div class="muted" style="font-size:0.7rem">${it.unitVal.toLocaleString("de-DE")} €/Stk</div>` : ""}
                  </div>
                  <div class="inv-row-actions">
                    ${actionsHtml}
                  </div>
                </div>
              </div>
            `;
          }).join("") : `<p class="muted" style="padding:12px 0">Keine Items in dieser Kategorie${q ? ` für „${invSearch}“` : ""} gefunden.</p>`}
        </div>
      </div>
    `;
  }

  container.innerHTML = html;

  const rerender = () => renderNpcShopAndInventoryView({
    container, me, section,
    onBuyBooster, onUseBooster, onSellBoosterMarket, onBuyBasicGear,
    onBuyShopMed, onBuyShopTool, onEquipGear, onUnequipGear, onSellGearMarket, onSellItemMarket, onRepairWeapon, onOpenCrate, onUseMed, onUseDrug
  });

  container.querySelectorAll(".shop-cat-btn").forEach((b) => {
    b.addEventListener("click", () => {
      shopCategory = b.dataset.cat;
      rerender();
    });
  });

  container.querySelectorAll(".inv-cat-btn").forEach((b) => {
    b.addEventListener("click", () => {
      invCategory = b.dataset.cat;
      rerender();
    });
  });

  const sortSel = container.querySelector("#inv-sort-select");
  if (sortSel) {
    sortSel.addEventListener("change", () => {
      invSort = sortSel.value;
      rerender();
    });
  }

  const searchInp = container.querySelector("#inv-search-input");
  if (searchInp) {
    searchInp.addEventListener("input", () => {
      const pos = searchInp.selectionStart ?? searchInp.value.length;
      invSearch = searchInp.value;
      rerender();
      const nextInp = container.querySelector("#inv-search-input");
      if (nextInp) {
        nextInp.focus();
        nextInp.setSelectionRange(pos, pos);
      }
    });
  }

  container.querySelectorAll(".btn-buy-booster").forEach((b) => b.addEventListener("click", () => onBuyBooster(b.dataset.id)));
  container.querySelectorAll(".btn-use-booster").forEach((b) => b.addEventListener("click", () => onUseBooster(b.dataset.id)));
  container.querySelectorAll(".btn-sell-booster").forEach((b) => b.addEventListener("click", () => onSellBoosterMarket(b.dataset.id)));
  container.querySelectorAll(".btn-buy-basic").forEach((b) => b.addEventListener("click", () => onBuyBasicGear(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-buy-shop-med").forEach((b) => b.addEventListener("click", () => onBuyShopMed && onBuyShopMed(b.dataset.id)));
  container.querySelectorAll(".btn-buy-shop-tool").forEach((b) => b.addEventListener("click", () => onBuyShopTool && onBuyShopTool(b.dataset.id)));
  container.querySelectorAll(".btn-sell-npc-store").forEach((b) => b.addEventListener("click", () => window.__ccSellToNpcStore?.(b.dataset.kind, b.dataset.id, b.dataset.slot)));
  container.querySelectorAll(".btn-equip-owned").forEach((b) => b.addEventListener("click", () => onEquipGear && onEquipGear(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-unequip-slot").forEach((b) => b.addEventListener("click", () => onUnequipGear && onUnequipGear(b.dataset.slot)));
  container.querySelectorAll(".btn-sell-gear-market").forEach((b) => b.addEventListener("click", () => onSellGearMarket && onSellGearMarket(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-sell-inv-market").forEach((b) => b.addEventListener("click", () => onSellItemMarket && onSellItemMarket(b.dataset.kind, b.dataset.id)));
  container.querySelectorAll(".btn-repair-weapon").forEach((b) => b.addEventListener("click", () => onRepairWeapon && onRepairWeapon(b.dataset.slot)));
  container.querySelectorAll(".btn-open-crate").forEach((b) => b.addEventListener("click", () => onOpenCrate && onOpenCrate()));
  container.querySelectorAll(".btn-inv-use-med").forEach((b) => b.addEventListener("click", () => onUseMed && onUseMed(b.dataset.id)));
  container.querySelectorAll(".btn-inv-use-drug").forEach((b) => b.addEventListener("click", () => onUseDrug && onUseDrug(b.dataset.id)));
}

export { HOURLY_LIMIT, BOOSTER_COOLDOWN_MS };
