// Wirtschaftssystem: 12 Rohstoffe, Lieferanten, Zwischenprodukte, Crafting, Hehler & Krypto-Mining
import {
  RESOURCES,
  INTERMEDIATES,
  SUPPLIERS,
  TOOLS,
  LOOT_ITEMS,
  MINING_RIGS
} from "../data/catalog.js";
import { getSkillLevel } from "./skills.js";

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

export function consumeRecipe(me, recipe) {
  const resources = { ...(me.resources || {}) };
  const intermediates = { ...(me.intermediates || {}) };
  for (const [mat, qty] of Object.entries(recipe || {})) {
    if (RESOURCES[mat]) {
      resources[mat] = Math.max(0, (resources[mat] || 0) - qty);
    } else if (INTERMEDIATES[mat]) {
      intermediates[mat] = Math.max(0, (intermediates[mat] || 0) - qty);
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
  onBuyMiningRig,
  onSellCrypto,
  onSellLoot,
  onMeltLoot
}) {
  const craftLvl = getSkillLevel(me, "crafting");
  const gatherLvl = getSkillLevel(me, "gathering");
  let html = "";

  // 1. Aktiv Rohstoffe sammeln (-5 Energy + Skill-Check)
  html += `<div class="card"><h4>⛏️ Rohstoffe aktiv sammeln (Sammeln-Skill: Lvl ${gatherLvl} · -5 Energy + Skill-Check)</h4><div class="btn-row">`;
  for (const spot of GATHER_SPOTS) {
    const dropNames = spot.drops.map((d) => RESOURCES[d].name).join(", ");
    html += `<button class="btn btn-primary btn-sm btn-gather" data-spot="${spot.id}">${spot.name} (${dropNames})</button>`;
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

  // 3. Zwischenprodukte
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

  // 5. Krypto-Mining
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

  // 6. Hehler / Pfandhaus
  html += `<div class="card"><h4>💎 Hehler & Pfandhaus (Diebesgut)</h4><div class="crime-grid">`;
  for (const item of Object.values(LOOT_ITEMS)) {
    const owned = me.loot?.[item.id] || 0;
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${item.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>Wert: ${item.value.toLocaleString("de-DE")} €</span>${item.meltGold ? `<span>Einschmelzen: +${item.meltGold}g Gold</span>` : ""}</div>
        <div class="btn-row">
          <button class="btn btn-primary btn-sm btn-sell-loot" data-id="${item.id}" ${owned < 1 ? "disabled" : ""}>Verkaufen</button>
          ${item.meltGold ? `<button class="btn btn-ghost btn-sm btn-melt-loot" data-id="${item.id}" ${owned < 1 ? "disabled" : ""}>Einschmelzen</button>` : ""}
        </div>
      </div>
    `;
  }
  html += `</div></div>`;

  container.innerHTML = html;

  container.querySelectorAll(".btn-gather").forEach((b) => b.addEventListener("click", () => onGather(b.dataset.spot)));
  container.querySelectorAll(".btn-buy-supplier").forEach((b) => b.addEventListener("click", () => onBuySupplier(b.dataset.id)));
  container.querySelectorAll(".btn-craft-inter").forEach((b) => b.addEventListener("click", () => onCraftIntermediate(b.dataset.id)));
  container.querySelectorAll(".btn-craft-tool").forEach((b) => b.addEventListener("click", () => onCraftTool(b.dataset.id)));
  container.querySelectorAll(".btn-buy-rig").forEach((b) => b.addEventListener("click", () => onBuyMiningRig(b.dataset.id)));
  container.querySelector("#btn-sell-crypto")?.addEventListener("click", () => onSellCrypto());
  container.querySelectorAll(".btn-sell-loot").forEach((b) => b.addEventListener("click", () => onSellLoot(b.dataset.id)));
  container.querySelectorAll(".btn-melt-loot").forEach((b) => b.addEventListener("click", () => onMeltLoot(b.dataset.id)));
}

export function resolveGather(spotId) {
  const spot = GATHER_SPOTS.find((s) => s.id === spotId);
  if (!spot) return null;
  const dropId = spot.drops[Math.floor(Math.random() * spot.drops.length)];
  const qty = 1 + Math.floor(Math.random() * 3);
  return { dropId, qty, name: RESOURCES[dropId].name };
}
