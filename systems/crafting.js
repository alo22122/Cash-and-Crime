// Moderne, übersichtliche Werkbank mit Fokus-Vorschau, 1x/3x Craften & klarem Rezept-Katalog
import { RESOURCES, INTERMEDIATES, TOOLS, DRUGS } from "../data/catalog.js?v=24";
import { MATERIAL_CRAFTABLES, getCraftReqLevel, canAffordRecipe } from "./economy.js?v=25";
import { getSkillLevel, getSkillXpNeeded } from "./skills.js";
import { renderLevelProgressBar } from "./crimes.js?v=30";

export const MAT_ICONS = {
  iron: "⛓️",
  copper: "🟠",
  coal: "🪨",
  oil: "🛢️",
  silicon: "💎",
  chemicals: "🧪",
  plants: "🌿",
  kevlar: "🦺",
  gunpowder: "💥",
  lithium: "🔋",
  gold: "🪙",
  wood: "🪵",
  steelPlates: "🛡️",
  microchips: "💾",
  explosives: "💣",
  synthetics: "🧬",
  ammoCasings: "🔫"
};

function getMatInfo(id) {
  if (RESOURCES[id]) return { id, name: RESOURCES[id].name, icon: MAT_ICONS[id] || "📦" };
  if (INTERMEDIATES[id]) return { id, name: INTERMEDIATES[id].name, icon: MAT_ICONS[id] || "⚙️" };
  return { id, name: id, icon: "📦" };
}

function getOwnedMatCount(me, matId) {
  return (me.resources?.[matId] || 0) + (me.intermediates?.[matId] || 0);
}

export function getAllCraftingRecipes() {
  const list = [];
  for (const it of Object.values(INTERMEDIATES)) {
    list.push({
      id: it.id,
      name: it.name,
      icon: MAT_ICONS[it.id] || "⚙️",
      desc: it.desc,
      category: "intermediates",
      categoryLabel: "Zwischenprodukt",
      resultType: "intermediate",
      targetId: it.id,
      qty: 1,
      reqLvl: getCraftReqLevel(it.id),
      recipe: it.recipe,
      requiresLab: false
    });
  }
  for (const t of Object.values(TOOLS)) {
    list.push({
      id: t.id,
      name: t.name,
      icon: "🛠️",
      desc: t.desc,
      category: "tools",
      categoryLabel: "Werkzeug",
      resultType: "tool",
      targetId: t.id,
      qty: 1,
      reqLvl: getCraftReqLevel(t.id),
      recipe: t.recipe,
      requiresLab: false
    });
  }
  for (const m of MATERIAL_CRAFTABLES) {
    list.push({
      id: m.id,
      name: m.name,
      icon: m.type === "equip" ? "🔫" : m.type === "ammo" ? "🔫" : m.type === "med" ? "💊" : "⛏️",
      desc: m.type === "equip" ? "Ausrüstung für Kampf & Inventar" : m.type === "ammo" ? "Munition für Primärwaffen" : m.type === "med" ? "Heilung im Krankenhaus" : "Krypto-Mining Hardware",
      category: m.type === "equip" || m.type === "rig" ? "combat" : "meds",
      categoryLabel: m.type === "equip" ? "Waffen & Rüstung" : m.type === "ammo" ? "Munition" : m.type === "med" ? "Medizin" : "Mining",
      resultType: "material_craft",
      craftDef: m,
      reqLvl: m.reqLvl || 1,
      recipe: m.recipe,
      requiresLab: false
    });
  }
  const drugDefs = [
    { id: "drug_weed", targetId: "weed", icon: "🌿", qty: 1, reqLvl: 1, requiresLab: false, recipe: { plants: 3 }, desc: "Leichter Gym-Boost (+15%)" },
    { id: "drug_speed", targetId: "speed", icon: "⚡", qty: 1, reqLvl: 2, requiresLab: true, recipe: { plants: 2, chemicals: 2 }, desc: "Starker Gym-Boost (+35%) – braucht Drogen-Labor" },
    { id: "drug_ecstasy", targetId: "ecstasy", icon: "💊", qty: 1, reqLvl: 2, requiresLab: true, recipe: { plants: 2, chemicals: 3 }, desc: "Gym-Boost (+45%) – braucht Drogen-Labor" },
    { id: "drug_coke", targetId: "coke", icon: "❄️", qty: 1, reqLvl: 3, requiresLab: true, recipe: { plants: 3, chemicals: 3 }, desc: "Hoher Gym-Boost (+60%) – braucht Drogen-Labor" },
    { id: "drug_xanax", targetId: "xanax", icon: "🧪", qty: 1, reqLvl: 4, requiresLab: true, recipe: { plants: 4, chemicals: 4, synthetics: 1 }, desc: "Maximaler Gym-Boost (+100%) – braucht Drogen-Labor" }
  ];
  for (const dr of drugDefs) {
    const d = DRUGS[dr.targetId];
    if (!d) continue;
    list.push({
      id: dr.id,
      name: d.name,
      icon: dr.icon,
      desc: dr.desc,
      category: "drugs",
      categoryLabel: "Drogen",
      resultType: "drug",
      targetId: dr.targetId,
      qty: dr.qty,
      reqLvl: dr.reqLvl,
      recipe: dr.recipe,
      requiresLab: dr.requiresLab
    });
  }
  return list;
}

function canAffordMultiple(me, recipe, times) {
  for (const [mat, qty] of Object.entries(recipe || {})) {
    if (getOwnedMatCount(me, mat) < qty * times) return false;
  }
  return true;
}

let selectedRecipeId = "steelPlates";
let manualFilter = "all";

export function renderCraftingTableView({ container, me, onCraftRecipe }) {
  const craftSkillLvl = getSkillLevel(me, "crafting");
  const craftXp = Math.round(me.rpgSkills?.crafting?.xp || 0);
  const craftNextXp = getSkillXpNeeded(craftSkillLvl);
  const craftLvl = Math.max(craftSkillLvl, me.level || 1);
  const energy = Math.round(me.energy ?? 100);
  const allRecipes = getAllCraftingRecipes();
  const activeRec = allRecipes.find((r) => r.id === selectedRecipeId) || allRecipes[0];

  const canLevel = activeRec ? craftLvl >= activeRec.reqLvl : false;
  const canLab = activeRec ? !activeRec.requiresLab || Boolean(me.houseUpgrades?.lab) : false;
  const can1x = Boolean(activeRec && canLevel && canLab && energy >= 3 && canAffordRecipe(me, activeRec.recipe));
  const can3x = Boolean(activeRec && canLevel && canLab && energy >= 9 && canAffordMultiple(me, activeRec.recipe, 3));

  const filteredRecipes = manualFilter === "all"
    ? allRecipes
    : allRecipes.filter((r) => r.category === manualFilter);

  container.innerHTML = `
    <div class="torn-section-header">
      <h2>🛠️ Crafting-Werkbank</h2>
      <p>Wähle ein Rezept aus, prüfe deine Materialien und stelle direkt <strong>Zwischenprodukte, Werkzeuge, Waffen, Rüstungen, Munition &amp; Medizin</strong> her! Jedes Craften kostet <strong>-3 Energy</strong> und gibt <strong>+30 Crafting-XP</strong> &amp; <strong>+15 Charakter-XP</strong>.</p>
    </div>
    ${renderLevelProgressBar(me, "Werkbank & Charakter-Level")}

    <div class="card" style="border-color:rgba(245,196,81,0.4)">
      <div class="card-head" style="flex-wrap:wrap;gap:8px">
        <div>
          <h3 style="margin:0">⚒️ Aktive Werkbank: ${activeRec.icon} ${activeRec.name}</h3>
          <span class="muted" style="font-size:0.84rem">${activeRec.desc}</span>
        </div>
        <div class="btn-row">
          <span class="badge">Freigeschaltet bis Lvl ${craftLvl}</span>
          <span class="badge">Crafting-Skill Lvl ${craftSkillLvl} (${craftXp}/${craftNextXp} XP)</span>
          <span class="badge">⚡ Energy: ${energy}</span>
        </div>
      </div>

      <div class="workbench-focus-row">
        <div class="workbench-ing-list">
          ${Object.entries(activeRec.recipe).map(([matId, reqQty]) => {
            const info = getMatInfo(matId);
            const have = getOwnedMatCount(me, matId);
            const ok = have >= reqQty;
            return `
              <div class="workbench-ing-slot ${ok ? "ok" : "missing"}">
                <span style="font-size:1.4rem">${info.icon}</span>
                <div>
                  <strong>${info.name}</strong>
                  <div class="mono" style="font-size:0.82rem;color:${ok ? "#4ade80" : "#f87171"}">${have} / ${reqQty} ${ok ? "✓" : "✗"}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="craft-arrow">➡️</div>

        <div class="craft-output-box ${can1x ? "ready" : ""}">
          <div style="font-size:1.8rem">${activeRec.icon}</div>
          <div class="craft-out-title">${activeRec.name}</div>
          <div class="craft-out-meta">${activeRec.categoryLabel} · ab Lvl ${activeRec.reqLvl}</div>
          ${!canLevel ? `<div class="craft-out-warn">🔒 Crafting-Level ${activeRec.reqLvl} nötig</div>` : ""}
          ${!canLab ? `<div class="craft-out-warn">🔒 Drogen-Labor im Haus nötig</div>` : ""}
        </div>
      </div>

      <div class="craft-actions" style="margin-top:12px">
        <button type="button" class="btn btn-primary" id="btn-craft-focus-1x" ${can1x ? "" : "disabled"}>🔨 1× Craften (-3 Energy)</button>
        <button type="button" class="btn btn-gold" id="btn-craft-focus-3x" ${can3x ? "" : "disabled"}>⚡ 3× Craften (-9 Energy)</button>
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-head">
        <h4>📖 Alle Rezepte (${allRecipes.length})</h4>
        <span class="badge">Klicke „Craften“ oder „Auswählen“</span>
      </div>
      <div class="craft-filter-row" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 12px">
        ${[
          ["all", "Alle"],
          ["intermediates", "Zwischenprodukte"],
          ["tools", "Werkzeuge"],
          ["combat", "Waffen & Rüstung"],
          ["meds", "Munition & Medizin"],
          ["drugs", "Drogen"]
        ].map(([k, lbl]) => `
          <button type="button" class="btn btn-sm ${manualFilter === k ? "btn-primary" : "btn-ghost"} craft-filter-btn" data-filter="${k}">${lbl}</button>
        `).join("")}
      </div>

      <div class="torn-grid-3">
        ${filteredRecipes.map((r) => {
          const hasMats = canAffordRecipe(me, r.recipe);
          const lvlOk = craftLvl >= r.reqLvl;
          const labOk = !r.requiresLab || Boolean(me.houseUpgrades?.lab);
          const ready = hasMats && lvlOk && labOk && energy >= 3;
          const isSel = r.id === activeRec.id;
          return `
            <div class="torn-mini-card" style="${isSel ? "border-color:#f5c451;background:rgba(245,196,81,0.08)" : ""}">
              <div class="card-head">
                <strong>${r.icon} ${r.name}</strong>
                <span class="badge">Lvl ${r.reqLvl}</span>
              </div>
              <p class="muted" style="font-size:0.78rem;margin:4px 0 8px">${r.desc}</p>
              <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px">
                ${Object.entries(r.recipe).map(([matId, reqQty]) => {
                  const info = getMatInfo(matId);
                  const have = getOwnedMatCount(me, matId);
                  const ok = have >= reqQty;
                  return `<span class="chip" style="font-size:0.74rem;padding:2px 6px;border-color:${ok ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)"}">${info.icon} ${info.name}: <strong style="color:${ok ? "#4ade80" : "#f87171"}">${have}/${reqQty}</strong></span>`;
                }).join("")}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-sm btn-primary craft-quick-btn" data-recipe="${r.id}" ${ready ? "" : "disabled"}>🔨 Craften</button>
                <button type="button" class="btn btn-sm btn-ghost craft-select-btn" data-recipe="${r.id}">${isSel ? "✓ Ausgewählt" : "Vorschau"}</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  document.getElementById("btn-craft-focus-1x")?.addEventListener("click", async () => {
    if (!can1x) return;
    await onCraftRecipe(activeRec, 1);
  });

  document.getElementById("btn-craft-focus-3x")?.addEventListener("click", async () => {
    if (!can3x) return;
    await onCraftRecipe(activeRec, 3);
  });

  container.querySelectorAll(".craft-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      manualFilter = btn.dataset.filter;
      renderCraftingTableView({ container, me, onCraftRecipe });
    });
  });

  container.querySelectorAll(".craft-select-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRecipeId = btn.dataset.recipe;
      renderCraftingTableView({ container, me, onCraftRecipe });
      container.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  container.querySelectorAll(".craft-quick-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const rec = allRecipes.find((r) => r.id === btn.dataset.recipe);
      if (!rec) return;
      selectedRecipeId = rec.id;
      await onCraftRecipe(rec, 1);
    });
  });
}
