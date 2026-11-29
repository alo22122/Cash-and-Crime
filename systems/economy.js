// Wirtschaftssystem: 12 Rohstoffe, Lieferanten, Zwischenprodukte, Crafting, Hehler & Krypto-Mining
import {
  RESOURCES,
  INTERMEDIATES,
  SUPPLIERS,
  TOOLS,
  LOOT_ITEMS,
  MINING_RIGS,
  DRUGS
} from "../data/catalog.js";
import { getSkillLevel } from "./skills.js";
import { renderLevelProgressBar } from "./crimes.js?v=30";

export const MATERIAL_CRAFTABLES = [
  { id: "craft_ammo_std", name: "10× Standard-Munition", type: "ammo", targetId: "standard", qty: 10, reqLvl: 1, recipe: { ammoCasings: 2, gunpowder: 1 } },
  { id: "craft_ammo_ap", name: "10× Armor-Piercing Munition", type: "ammo", targetId: "ap", qty: 10, reqLvl: 3, recipe: { ammoCasings: 3, steelPlates: 1, gunpowder: 2 } },
  { id: "craft_bandage", name: "2× Bandagen", type: "med", targetId: "bandage", qty: 2, reqLvl: 1, recipe: { plants: 2, synthetics: 1 } },
  { id: "craft_firstaid", name: "1× First-Aid-Kit", type: "med", targetId: "firstAid", qty: 1, reqLvl: 2, recipe: { plants: 3, chemicals: 2, synthetics: 1 } },
  { id: "craft_uzi", name: "Uzi SMG", type: "equip", slot: "primary", targetId: "uzi", qty: 1, reqLvl: 2, recipe: { steelPlates: 2, copper: 3 } },
  { id: "craft_shotgun", name: "Pump-Shotgun", type: "equip", slot: "primary", targetId: "shotgun", qty: 1, reqLvl: 3, recipe: { steelPlates: 3, wood: 3 } },
  { id: "craft_ak47", name: "AK-47 Sturmgewehr", type: "equip", slot: "primary", targetId: "ak47", qty: 1, reqLvl: 4, recipe: { steelPlates: 5, wood: 4, microchips: 1 } },
  { id: "craft_sniper", name: "Scharfschützengewehr", type: "equip", slot: "primary", targetId: "sniper", qty: 1, reqLvl: 5, recipe: { steelPlates: 6, microchips: 3, silicon: 2 } },
  { id: "craft_minigun", name: "Vulcan Minigun", type: "equip", slot: "primary", targetId: "minigun", qty: 1, reqLvl: 7, recipe: { steelPlates: 12, microchips: 6, lithium: 4 } },
  { id: "craft_railgun", name: "Neon-Railgun (Endgame)", type: "equip", slot: "primary", targetId: "railgun", qty: 1, reqLvl: 9, recipe: { steelPlates: 18, microchips: 12, gold: 8, lithium: 6 } },
  { id: "craft_katana", name: "Katana", type: "equip", slot: "melee", targetId: "katana", qty: 1, reqLvl: 3, recipe: { steelPlates: 3, coal: 4 } },
  { id: "craft_plasma", name: "Plasma-Klinge", type: "equip", slot: "melee", targetId: "plasmaBlade", qty: 1, reqLvl: 7, recipe: { steelPlates: 6, microchips: 5, lithium: 4 } },
  { id: "craft_kevlar_light", name: "Leichte Kevlar", type: "equip", slot: "body", targetId: "lightKevlar", qty: 1, reqLvl: 2, recipe: { kevlar: 2, synthetics: 1 } },
  { id: "craft_kevlar", name: "Taktische Weste", type: "equip", slot: "body", targetId: "tacticalVest", qty: 1, reqLvl: 3, recipe: { kevlar: 4, synthetics: 2, steelPlates: 2 } },
  { id: "craft_juggernaut", name: "Juggernaut-Anzug", type: "equip", slot: "body", targetId: "juggernaut", qty: 1, reqLvl: 6, recipe: { kevlar: 10, steelPlates: 8, synthetics: 4 } },
  { id: "craft_exo", name: "Cyber-Exo-Anzug", type: "equip", slot: "body", targetId: "exoSuit", qty: 1, reqLvl: 8, recipe: { kevlar: 14, steelPlates: 12, microchips: 8, lithium: 5 } },
  { id: "craft_ballistic", name: "Ballistischer Helm", type: "equip", slot: "helmet", targetId: "ballistic", qty: 1, reqLvl: 3, recipe: { kevlar: 3, steelPlates: 2 } },
  { id: "craft_titan", name: "Titan-Kampfhelm", type: "equip", slot: "helmet", targetId: "titanHelmet", qty: 1, reqLvl: 8, recipe: { steelPlates: 10, kevlar: 6, microchips: 4 } },
  { id: "craft_frag", name: "Splittergranate", type: "equip", slot: "throwable", targetId: "frag", qty: 1, reqLvl: 3, recipe: { explosives: 1, steelPlates: 1 } },
  { id: "craft_c4", name: "C4-Ladung", type: "equip", slot: "throwable", targetId: "c4", qty: 1, reqLvl: 5, recipe: { explosives: 3, microchips: 2 } },
  { id: "craft_miner", name: "USB-ASIC Miner", type: "rig", targetId: "usbMiner", qty: 1, reqLvl: 2, recipe: { microchips: 2, copper: 2 } }
];

const CRAFT_REQ_LEVEL = {
  steelPlates: 1,
  ammoCasings: 1,
  synthetics: 2,
  microchips: 3,
  explosives: 5,
  lockpick: 1,
  skimmer: 2,
  glassCutter: 2,
  hackKit: 3,
  keylogger: 3,
  jammer: 4,
  drill: 4,
  thermite: 5,
  getawayCar: 5,
  explosivePack: 6
};

const GATHER_SPOTS = [
  { id: "scrapyard", name: "Schrottplatz durchsuchen", drops: ["iron", "copper", "wood"] },
  { id: "mine", name: "In der Mine schürfen", drops: ["coal", "silicon", "lithium", "gold"] },
  { id: "lab", name: "Labor-Reste sichern", drops: ["chemicals", "gunpowder"] },
  { id: "greenhouse", name: "Gewächshaus abernten", drops: ["plants"] },
  { id: "dock", name: "Hafen-Container plündern", drops: ["oil", "kevlar"] }
];

export function getCraftReqLevel(id) {
  return CRAFT_REQ_LEVEL[id] || 1;
}

export function canAffordRecipe(me, recipe) {
  for (const [mat, qty] of Object.entries(recipe || {})) {
    const have = (me.resources?.[mat] || 0) + (me.intermediates?.[mat] || 0);
    if (have < qty) return false;
  }
  return true;
}

export function consumeRecipe(me, recipe, times = 1) {
  const resources = { ...(me.resources || {}) };
  const intermediates = { ...(me.intermediates || {}) };
  for (const [mat, qty] of Object.entries(recipe || {})) {
    const total = qty * times;
    if (RESOURCES[mat]) {
      resources[mat] = Math.max(0, (resources[mat] || 0) - total);
    } else if (INTERMEDIATES[mat]) {
      intermediates[mat] = Math.max(0, (intermediates[mat] || 0) - total);
    }
  }
  return { resources, intermediates };
}

export function formatRecipe(recipe) {
  return Object.entries(recipe || {})
    .map(([mat, qty]) => {
      const name = RESOURCES[mat]?.name || INTERMEDIATES[mat]?.name || mat;
      return `${qty}× ${name}`;
    })
    .join(", ");
}

export function renderEconomyView({
  container,
  me,
  onGather,
  onBuySupplier,
  onCraftIntermediate,
  onCraftTool,
  onCraftMaterial,
  onBuyMiningRig,
  onSellCrypto,
  onSellLoot,
  onMeltLoot,
  onSellDrugNpc,
  onSellDrugMarket,
  section = "all"
}) {
  const craftLvl = getSkillLevel(me, "crafting");
  const gatherLvl = getSkillLevel(me, "gathering");
  const showResources = section === "all" || section === "resources";
  const showCrafting = section === "all";
  const showDealer = section === "all" || section === "dealer";
  let html = renderLevelProgressBar(me, "Wirtschaft & Level");

  // 1. Aktiv Rohstoffe sammeln (-5 Energy normal / -12 Energy Große Expedition)
  if (showResources) {
  html += `<div class="card"><h4>⛏️ Rohstoffe aktiv sammeln (Sammeln-Skill: Lvl ${gatherLvl} · +1 Bonus alle 2 Lvl)</h4><div class="crime-grid" style="margin:8px 0">`;
  for (const spot of GATHER_SPOTS) {
    const dropNames = spot.drops.map((d) => RESOURCES[d].name).join(", ");
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${spot.name}</strong><span class="badge">${dropNames}</span></div>
        <div class="btn-row" style="margin-top:6px">
          <button class="btn btn-primary btn-sm btn-gather" data-spot="${spot.id}">⛏️ Sammeln (-5 En · 4–8×)</button>
          <button class="btn btn-gold btn-sm btn-gather-big" data-spot="${spot.id}">⚡ Expedition (-12 En · Alle Drops)</button>
        </div>
      </div>
    `;
  }
  html += `</div><div class="resource-chips">`;
  for (const r of Object.values(RESOURCES)) {
    const count = me.resources?.[r.id] || 0;
    html += `<span class="chip">${r.name}: <strong>${count}</strong> ${r.unit}</span>`;
  }
  html += `</div></div>`;

  // 2. Automatische Lieferanten
  html += `<div class="card"><h4>🏭 Automatische Lieferanten & Plantagen</h4><div class="crime-grid">`;
  for (const sup of Object.values(SUPPLIERS)) {
    const owned = me.suppliers?.[sup.id] || 0;
    const prodText = Object.entries(sup.produces)
      .map(([k, v]) => `+${v} ${RESOURCES[k].name}`)
      .join(", ");
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${sup.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>Produziert/Tick: ${prodText}</span></div>
        <button class="btn btn-ghost btn-sm btn-buy-supplier" data-id="${sup.id}">Kaufen (${sup.cost.toLocaleString("de-DE")} €)</button>
      </div>
    `;
  }
  html += `</div></div>`;
  }

  // 3. Zwischenprodukte
  if (showCrafting) {
  html += `<div class="card"><h4>⚙️ Zwischenprodukte herstellen (Crafting-Skill: Lvl ${craftLvl} · -3 Energy)</h4><div class="crime-grid">`;
  for (const inter of Object.values(INTERMEDIATES)) {
    const owned = me.intermediates?.[inter.id] || 0;
    const reqLvl = getCraftReqLevel(inter.id);
    const hasSkill = craftLvl >= reqLvl;
    const ok = hasSkill && canAffordRecipe(me, inter.recipe);
    html += `
      <div class="crime-item ${!hasSkill ? "disabled" : ""}">
        <div class="crime-top"><strong>${inter.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>${inter.desc}</span><span class="${hasSkill ? "ok" : "err"}">Crafting Lvl ${reqLvl}</span></div>
        <div class="crime-req">Rezept: ${formatRecipe(inter.recipe)}</div>
        <button class="btn btn-primary btn-sm btn-craft-inter" data-id="${inter.id}" ${!ok ? "disabled" : ""}>${!hasSkill ? `🔒 Ab Crafting Lvl ${reqLvl}` : "Herstellen (-3 Energy)"}</button>
      </div>
    `;
  }
  html += `</div></div>`;

  // 4. Tools & Ausrüstung craften
  html += `<div class="card"><h4>🛠️ Crime-Tools craften (Crafting-Skill: Lvl ${craftLvl} · -3 Energy)</h4><div class="crime-grid">`;
  for (const tool of Object.values(TOOLS)) {
    const owned = me.inventory?.[tool.id] || 0;
    const reqLvl = getCraftReqLevel(tool.id);
    const hasSkill = craftLvl >= reqLvl;
    const ok = hasSkill && canAffordRecipe(me, tool.recipe);
    html += `
      <div class="crime-item ${!hasSkill ? "disabled" : ""}">
        <div class="crime-top"><strong>${tool.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>${tool.desc}</span><span class="${hasSkill ? "ok" : "err"}">Crafting Lvl ${reqLvl}</span></div>
        <div class="crime-req">Rezept: ${formatRecipe(tool.recipe)}</div>
        <button class="btn btn-primary btn-sm btn-craft-tool" data-id="${tool.id}" ${!ok ? "disabled" : ""}>${!hasSkill ? `🔒 Ab Crafting Lvl ${reqLvl}` : "Craften (-3 Energy)"}</button>
      </div>
    `;
  }
  html += `</div></div>`;

  // 5. Komplett-Werkbank (Alles aus Rohstoffen craften – ohne Geld!)
  html += `<div class="card"><h4>⚒️ Komplett-Werkbank (Waffen, Rüstung, Munition &amp; Medizin aus Rohstoffen – 0 €!)</h4><div class="crime-grid">`;
  for (const mc of MATERIAL_CRAFTABLES) {
    const hasSkill = craftLvl >= mc.reqLvl;
    const ok = hasSkill && canAffordRecipe(me, mc.recipe);
    html += `
      <div class="crime-item ${!hasSkill ? "disabled" : ""}">
        <div class="crime-top"><strong>${mc.name}</strong><span class="${hasSkill ? "ok" : "err"}">Crafting Lvl ${mc.reqLvl}</span></div>
        <div class="crime-req">Rezept: ${formatRecipe(mc.recipe)}</div>
        <button class="btn btn-gold btn-sm btn-craft-mat" data-id="${mc.id}" ${!ok ? "disabled" : ""}>${!hasSkill ? `🔒 Ab Lvl ${mc.reqLvl}` : "Aus Rohstoffen craften (-3 Energy)"}</button>
      </div>
    `;
  }
  html += `</div></div>`;
  }

  // 6. Krypto-Mining
  if (showResources) {
  const coins = Number((me.cryptoCoins || 0).toFixed(2));
  const coinRate = 120;
  html += `
    <div class="card">
      <h4>₿ Krypto-Mining (Kurs: ${coinRate} € / Coin)</h4>
      <p>Deine Coins: <strong>${coins}</strong> (Wert: ${Math.round(coins * coinRate).toLocaleString("de-DE")} €)
      <button class="btn btn-primary btn-sm" id="btn-sell-crypto" ${coins < 0.1 ? "disabled" : ""}>Alle Coins verkaufen</button></p>
      <div class="crime-grid">
  `;
  for (const rig of Object.values(MINING_RIGS)) {
    const owned = me.miningRigs?.[rig.id] || 0;
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${rig.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>+${rig.coinsPerTick} Coins/Tick</span><span>Strom: -${rig.powerCost} €/Tick</span></div>
        <button class="btn btn-ghost btn-sm btn-buy-rig" data-id="${rig.id}">Kaufen (${rig.cost.toLocaleString("de-DE")} €)</button>
      </div>
    `;
  }
  html += `</div></div>`;
  }

  // 7. Schwarzmarkt-Drogen-Dealer (Hehler für gecraftete Drogen)
  if (showDealer) {
  html += `<div class="card"><h4>💊 Schwarzmarkt-Drogen-Dealer (Spieler-Marktplatz empfohlen!)</h4><div class="crime-grid">`;
  for (const d of Object.values(DRUGS)) {
    const owned = me.drugs?.[d.id] || 0;
    const npcPrice = Math.max(10, Math.round(d.cost * 0.20));
    const mktPrice = Math.round(d.cost * 1.25);
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${d.name}</strong><span class="badge">${owned}× im Vorrat</span></div>
        <div class="crime-meta"><span>NPC-Notverkauf (20%): ${npcPrice} €</span><span>Spieler-Markt: ${mktPrice} €</span></div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm btn-sell-drug-npc" data-id="${d.id}" ${owned < 1 ? "disabled" : ""}>Notverkauf (${npcPrice} €)</button>
          <button class="btn btn-gold btn-sm btn-sell-drug-mkt" data-id="${d.id}" ${owned < 1 ? "disabled" : ""}>💰 Auf Markt (${mktPrice} €)</button>
        </div>
      </div>
    `;
  }
  html += `</div></div>`;
  }

  // 8. Hehler / Pfandhaus
  if (showResources) {
  html += `<div class="card"><h4>💎 Hehler &amp; Pfandhaus (25% Schrottpreis — Einschmelzen für Gold empfohlen!)</h4><div class="crime-grid">`;
  for (const item of Object.values(LOOT_ITEMS)) {
    const owned = me.loot?.[item.id] || 0;
    const pawnVal = Math.max(15, Math.round(item.value * 0.25));
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${item.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>Pfandhaus (25%): ${pawnVal.toLocaleString("de-DE")} €</span>${item.meltGold ? `<span>Einschmelzen: +${item.meltGold}g Gold</span>` : ""}</div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm btn-sell-loot" data-id="${item.id}" ${owned < 1 ? "disabled" : ""}>Notverkauf (${pawnVal} €)</button>
          ${item.meltGold ? `<button class="btn btn-primary btn-sm btn-melt-loot" data-id="${item.id}" ${owned < 1 ? "disabled" : ""}>🔥 Einschmelzen</button>` : ""}
        </div>
      </div>
    `;
  }
  html += `</div></div>`;
  }

  container.innerHTML = html;

  container.querySelectorAll(".btn-gather").forEach((b) => b.addEventListener("click", () => onGather(b.dataset.spot, false)));
  container.querySelectorAll(".btn-gather-big").forEach((b) => b.addEventListener("click", () => onGather(b.dataset.spot, true)));
  container.querySelectorAll(".btn-buy-supplier").forEach((b) => b.addEventListener("click", () => onBuySupplier(b.dataset.id)));
  container.querySelectorAll(".btn-craft-inter").forEach((b) => b.addEventListener("click", () => onCraftIntermediate(b.dataset.id)));
  container.querySelectorAll(".btn-craft-tool").forEach((b) => b.addEventListener("click", () => onCraftTool(b.dataset.id)));
  container.querySelectorAll(".btn-craft-mat").forEach((b) => b.addEventListener("click", () => onCraftMaterial(b.dataset.id)));
  container.querySelectorAll(".btn-buy-rig").forEach((b) => b.addEventListener("click", () => onBuyMiningRig(b.dataset.id)));
  container.querySelector("#btn-sell-crypto")?.addEventListener("click", () => onSellCrypto());
  container.querySelectorAll(".btn-sell-drug-npc").forEach((b) => b.addEventListener("click", () => onSellDrugNpc(b.dataset.id)));
  container.querySelectorAll(".btn-sell-drug-mkt").forEach((b) => b.addEventListener("click", () => onSellDrugMarket(b.dataset.id)));
  container.querySelectorAll(".btn-sell-loot").forEach((b) => b.addEventListener("click", () => onSellLoot(b.dataset.id)));
  container.querySelectorAll(".btn-melt-loot").forEach((b) => b.addEventListener("click", () => onMeltLoot(b.dataset.id)));
}

export function resolveGather(spotId, gatherLvl = 1, isBig = false) {
  const spot = GATHER_SPOTS.find((s) => s.id === spotId);
  if (!spot) return null;
  const skillBonus = Math.floor((gatherLvl - 1) / 2);
  if (isBig) {
    const items = spot.drops.map((dropId) => ({
      dropId,
      qty: 4 + Math.floor(Math.random() * 4) + skillBonus,
      name: RESOURCES[dropId].name
    }));
    return { items };
  }
  const dropId = spot.drops[Math.floor(Math.random() * spot.drops.length)];
  const qty = 4 + Math.floor(Math.random() * 5) + skillBonus;
  return { dropId, qty, name: RESOURCES[dropId].name, items: [{ dropId, qty, name: RESOURCES[dropId].name }] };
}
