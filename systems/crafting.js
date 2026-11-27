// Minecraft-artiger 3x3 Crafting-Tisch mit exakter Platzierung, Drag & Drop / Touch & visuellem 3x3 Rezept-Manual
import { RESOURCES, INTERMEDIATES, TOOLS, DRUGS } from "../data/catalog.js";
import { MATERIAL_CRAFTABLES, getCraftReqLevel, canAffordRecipe, formatRecipe } from "./economy.js";
import { getSkillLevel } from "./skills.js";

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
  if (!id) return null;
  if (RESOURCES[id]) return { id, name: RESOURCES[id].name, icon: MAT_ICONS[id] || "📦", kind: "resource" };
  if (INTERMEDIATES[id]) return { id, name: INTERMEDIATES[id].name, icon: MAT_ICONS[id] || "⚙️", kind: "intermediate" };
  return { id, name: id, icon: "📦", kind: "unknown" };
}

// Exakte 3x3 Minecraft-Muster (9 Slots: 0..8, zeilenweise)
const SHAPED_PATTERNS = {
  // Zwischenprodukte
  steelPlates: ["iron", "iron", null, "coal", "iron", null, null, null, null],
  microchips: ["copper", "silicon", "copper", null, "gold", null, null, "silicon", null],
  explosives: ["chemicals", "gunpowder", "chemicals", "gunpowder", "oil", "gunpowder", null, null, null],
  synthetics: ["oil", "chemicals", null, "chemicals", "oil", null, null, null, null],
  ammoCasings: [null, "copper", null, "copper", "gunpowder", "copper", null, null, null],

  // Werkzeuge
  lockpick: [null, "iron", "iron", null, "iron", null, null, null, null],
  skimmer: ["copper", "silicon", "copper", null, null, null, null, null, null],
  glassCutter: [null, null, "silicon", null, "steelPlates", null, "wood", null, null],
  jammer: ["microchips", "lithium", "microchips", null, null, null, null, null, null],
  keylogger: [null, "microchips", null, null, "copper", null, null, null, null],
  hackKit: ["copper", "microchips", "copper", null, "microchips", null, null, null, null],
  drill: [null, "steelPlates", null, "steelPlates", "lithium", "steelPlates", null, "wood", null],
  thermite: ["chemicals", "gunpowder", "chemicals", "iron", "iron", "iron", null, null, null],
  getawayCar: ["steelPlates", "steelPlates", "steelPlates", "synthetics", "microchips", "synthetics", null, null, null],
  explosivePack: ["explosives", "microchips", "explosives", null, null, null, null, null, null],

  // Waffen, Rüstung, Munition, Medizin, Mining
  craft_ammo_std: [null, "ammoCasings", null, null, "gunpowder", null, null, "ammoCasings", null],
  craft_ammo_ap: [null, "steelPlates", null, "ammoCasings", "gunpowder", "ammoCasings", null, "ammoCasings", null],
  craft_bandage: ["plants", "synthetics", "plants", null, null, null, null, null, null],
  craft_firstaid: [null, "plants", null, "chemicals", "synthetics", "chemicals", null, "plants", null],
  craft_ak47: ["steelPlates", "steelPlates", "steelPlates", "wood", "microchips", "steelPlates", "wood", null, null],
  craft_kevlar: ["kevlar", null, "kevlar", "kevlar", "steelPlates", "kevlar", "synthetics", "kevlar", "synthetics"],
  craft_frag: [null, "steelPlates", null, "steelPlates", "explosives", "steelPlates", null, "steelPlates", null],
  craft_miner: ["microchips", "copper", "microchips", null, "copper", null, null, null, null],

  // Drogen (3x3 Muster)
  drug_weed: ["plants", "plants", "plants", null, null, null, null, null, null],
  drug_speed: ["plants", "chemicals", null, "chemicals", "plants", null, null, null, null],
  drug_ecstasy: [null, "chemicals", null, "plants", "chemicals", "plants", null, null, null],
  drug_coke: ["plants", "plants", "plants", "chemicals", "chemicals", "chemicals", null, null, null],
  drug_xanax: ["plants", "chemicals", "plants", "chemicals", "synthetics", "chemicals", "plants", null, "plants"]
};

function patternToRecipeCounts(pattern) {
  const counts = {};
  for (const cell of pattern) {
    if (!cell) continue;
    counts[cell] = (counts[cell] || 0) + 1;
  }
  return counts;
}

// Normalisiert ein 3x3 Raster wie in Minecraft (leere Ränder abschneiden)
function normalizeGrid(grid9) {
  let minR = 3, maxR = -1, minC = 3, maxC = -1;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid9[r * 3 + c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  if (maxR < minR) return "";
  const rows = [];
  for (let r = minR; r <= maxR; r++) {
    const row = [];
    for (let c = minC; c <= maxC; c++) {
      row.push(grid9[r * 3 + c] || ".");
    }
    rows.push(row.join(","));
  }
  return rows.join("|");
}

export function getAllCraftingRecipes() {
  const list = [];
  for (const it of Object.values(INTERMEDIATES)) {
    const pattern = SHAPED_PATTERNS[it.id];
    if (!pattern) continue;
    list.push({
      id: it.id,
      name: it.name,
      desc: it.desc,
      category: "intermediates",
      categoryLabel: "Zwischenprodukt",
      resultType: "intermediate",
      targetId: it.id,
      qty: 1,
      reqLvl: getCraftReqLevel(it.id),
      pattern,
      normKey: normalizeGrid(pattern),
      recipe: patternToRecipeCounts(pattern),
      requiresLab: false
    });
  }
  for (const t of Object.values(TOOLS)) {
    const pattern = SHAPED_PATTERNS[t.id];
    if (!pattern) continue;
    list.push({
      id: t.id,
      name: t.name,
      desc: t.desc,
      category: "tools",
      categoryLabel: "Werkzeug",
      resultType: "tool",
      targetId: t.id,
      qty: 1,
      reqLvl: getCraftReqLevel(t.id),
      pattern,
      normKey: normalizeGrid(pattern),
      recipe: patternToRecipeCounts(pattern),
      requiresLab: false
    });
  }
  for (const m of MATERIAL_CRAFTABLES) {
    const pattern = SHAPED_PATTERNS[m.id];
    if (!pattern) continue;
    list.push({
      id: m.id,
      name: m.name,
      desc: m.type === "equip" ? "Ausrüstung für Kampf" : m.type === "ammo" ? "Munition für Waffen" : m.type === "med" ? "Heilung im Krankenhaus" : "Krypto-Mining Hardware",
      category: m.type === "equip" || m.type === "rig" ? "combat" : "meds",
      categoryLabel: m.type === "equip" ? "Waffen & Rüstung" : m.type === "ammo" ? "Munition" : m.type === "med" ? "Medizin" : "Mining",
      resultType: "material_craft",
      craftDef: m,
      reqLvl: m.reqLvl || 1,
      pattern,
      normKey: normalizeGrid(pattern),
      recipe: patternToRecipeCounts(pattern),
      requiresLab: false
    });
  }
  const drugDefs = [
    { id: "drug_weed", targetId: "weed", qty: 1, reqLvl: 1, requiresLab: false, desc: "Leichter Gym-Boost (+15%)" },
    { id: "drug_speed", targetId: "speed", qty: 1, reqLvl: 2, requiresLab: true, desc: "Starker Gym-Boost (+35%) – braucht Drogen-Labor" },
    { id: "drug_ecstasy", targetId: "ecstasy", qty: 1, reqLvl: 2, requiresLab: true, desc: "Gym-Boost (+45%) – braucht Drogen-Labor" },
    { id: "drug_coke", targetId: "coke", qty: 1, reqLvl: 3, requiresLab: true, desc: "Hoher Gym-Boost (+60%) – braucht Drogen-Labor" },
    { id: "drug_xanax", targetId: "xanax", qty: 1, reqLvl: 4, requiresLab: true, desc: "Maximaler Gym-Boost (+100%) – braucht Drogen-Labor" }
  ];
  for (const dr of drugDefs) {
    const d = DRUGS[dr.targetId];
    const pattern = SHAPED_PATTERNS[dr.id];
    if (!d || !pattern) continue;
    list.push({
      id: dr.id,
      name: d.name,
      desc: dr.desc,
      category: "drugs",
      categoryLabel: "Drogen",
      resultType: "drug",
      targetId: dr.targetId,
      qty: dr.qty,
      reqLvl: dr.reqLvl,
      pattern,
      normKey: normalizeGrid(pattern),
      recipe: patternToRecipeCounts(pattern),
      requiresLab: dr.requiresLab
    });
  }
  return list;
}

// 9 Slots, jeder Slot hält entweder null oder eine Material-ID (1 Item pro Slot wie in Minecraft!)
let tableSlots = Array(9).fill(null);
let selectedMatId = null;
let manualFilter = "all";

function getTableTotals() {
  const totals = {};
  for (const matId of tableSlots) {
    if (!matId) continue;
    totals[matId] = (totals[matId] || 0) + 1;
  }
  return totals;
}

function getOwnedMatCount(me, matId) {
  return (me.resources?.[matId] || 0) + (me.intermediates?.[matId] || 0);
}

function renderMiniPatternGrid(pattern) {
  return `
    <div class="mini-craft-grid" aria-label="3x3 Rezept-Muster">
      ${pattern.map((matId) => {
        if (!matId) return `<div class="mini-craft-cell empty"></div>`;
        const info = getMatInfo(matId);
        return `<div class="mini-craft-cell filled" title="${info?.name || matId}">${info?.icon || "📦"}</div>`;
      }).join("")}
    </div>
  `;
}

export function renderCraftingTableView({ container, me, onCraftRecipe, showToast }) {
  const craftLvl = getSkillLevel(me, "crafting");
  const allRecipes = getAllCraftingRecipes();

  // Validieren gegen aktuelles Inventar
  const runningCount = {};
  tableSlots = tableSlots.map((matId) => {
    if (!matId) return null;
    const owned = getOwnedMatCount(me, matId);
    const used = runningCount[matId] || 0;
    if (used >= owned) return null;
    runningCount[matId] = used + 1;
    return matId;
  });

  const totals = getTableTotals();
  const currentNorm = normalizeGrid(tableSlots);
  const matched = currentNorm ? allRecipes.find((r) => r.normKey === currentNorm) || null : null;
  const canLevel = matched ? craftLvl >= matched.reqLvl : false;
  const canLab = matched ? !matched.requiresLab || Boolean(me.houseUpgrades?.lab) : false;
  const hasEnergy = (me.energy ?? 100) >= 3;
  const canCraft = Boolean(matched && canLevel && canLab && hasEnergy && canAffordRecipe(me, matched.recipe));

  const ownedMats = [
    ...Object.keys(RESOURCES),
    ...Object.keys(INTERMEDIATES)
  ]
    .map((id) => ({ ...getMatInfo(id), owned: getOwnedMatCount(me, id), onTable: totals[id] || 0 }))
    .filter((m) => m.owned > 0);

  const filteredRecipes = manualFilter === "all"
    ? allRecipes
    : allRecipes.filter((r) => r.category === manualFilter);

  container.innerHTML = `
    <div class="torn-section-header">
      <h2>🛠️ Crafting-Werkbank (3×3 Minecraft-System)</h2>
      <p><strong>Die Platzierung ist wichtig!</strong> Ziehe Rohstoffe &amp; Zwischenprodukte an die <strong>exakten Felder</strong> im 3×3 Raster (oder tippe am iPad Material → Feld). Schau unten im <strong>visuellen 3×3 Rezept-Manual</strong> nach der richtigen Form! Jedes Craften kostet <strong>-3 Energy</strong>.</p>
    </div>

    <div class="crafting-workbench-layout">
      <div class="torn-card">
        <h3>🎒 Dein Material-Inventar</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">Ziehen oder antippen zum Auswählen (1 Item pro Feld):</p>
        <div class="craft-inv-grid" id="craft-inv-list">
          ${ownedMats.length ? ownedMats.map((m) => {
            const avail = Math.max(0, m.owned - m.onTable);
            const isSel = selectedMatId === m.id;
            return `
              <div class="craft-inv-item ${isSel ? "selected" : ""} ${avail <= 0 ? "depleted" : ""}"
                   draggable="${avail > 0 ? "true" : "false"}"
                   data-mat="${m.id}">
                <span class="craft-mat-icon">${m.icon}</span>
                <div class="craft-mat-info">
                  <strong>${m.name}</strong>
                  <span class="mono muted">${avail} frei (${m.owned} gesamt)</span>
                </div>
              </div>
            `;
          }).join("") : `<p class="muted">Du hast noch keine Materialien. Sammle welche unter <strong>Rohstoffe</strong>!</p>`}
        </div>
      </div>

      <div class="torn-card craft-table-card">
        <div class="card-head">
          <h3>⚒️ 3×3 Werkbank (Positionsabhängig)</h3>
          <span class="badge">Crafting-Level ${craftLvl} · Energy: ${Math.round(me.energy ?? 100)}</span>
        </div>

        <div class="craft-station">
          <div class="craft-grid-3x3" id="craft-grid-3x3">
            ${tableSlots.map((matId, idx) => {
              if (!matId) {
                return `<button type="button" class="craft-slot empty" data-slot="${idx}">+</button>`;
              }
              const info = getMatInfo(matId);
              return `
                <button type="button" class="craft-slot filled" data-slot="${idx}" title="Tippen zum Entfernen">
                  <span class="craft-slot-icon">${info.icon}</span>
                  <span class="craft-slot-name">${info.name}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="craft-arrow">➡️</div>

          <div class="craft-output-box ${canCraft ? "ready" : ""}">
            ${matched ? `
              <div class="craft-out-title">${matched.name}</div>
              <div class="craft-out-meta">${matched.categoryLabel} · Lvl ${matched.reqLvl}</div>
              ${!canLevel ? `<div class="craft-out-warn">Benötigt Crafting-Level ${matched.reqLvl}</div>` : ""}
              ${!canLab ? `<div class="craft-out-warn">Benötigt Drogen-Labor im Haus</div>` : ""}
              ${!hasEnergy ? `<div class="craft-out-warn">Benötigt 3 Energy!</div>` : ""}
            ` : `
              <div class="muted" style="font-size:0.84rem;text-align:center">
                ${currentNorm ? "❌ Form passt zu keinem Rezept<br/>Prüfe das 3×3 Manual!" : "Rezept-Vorschau<br/>Items im 3×3 Muster ablegen"}
              </div>
            `}
          </div>
        </div>

        <div class="craft-actions">
          <button type="button" class="btn btn-primary" id="btn-do-craft" ${canCraft ? "" : "disabled"}>🔨 CRAFTEN (-3 Energy)</button>
          <button type="button" class="btn btn-ghost" id="btn-clear-table">🧹 Tisch leeren</button>
        </div>
      </div>
    </div>

    <div class="torn-card" style="margin-top:16px">
      <div class="card-head">
        <h3>📖 Visuelles 3×3 Crafting-Manual</h3>
        <span class="badge">${allRecipes.length} geformte Rezepte</span>
      </div>
      <p class="muted" style="margin-bottom:10px">
        Jedes Rezept zeigt dir exakt das <strong>3×3 Muster</strong>. Du kannst kleinere Muster (z.B. 2×2) überall im 3×3 Feld legen – Hauptsache die <strong>Anordnung zueinander</strong> stimmt!
      </p>
      <div class="craft-filter-row" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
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
          return `
            <div class="torn-mini-card recipe-visual-card">
              <div class="card-head">
                <strong>${r.name}</strong>
                <span class="badge">Lvl ${r.reqLvl}</span>
              </div>
              <div class="recipe-visual-body">
                ${renderMiniPatternGrid(r.pattern)}
                <div class="recipe-visual-meta">
                  <p class="muted" style="font-size:0.78rem;margin:0 0 6px">${r.desc}</p>
                  <div class="mono" style="font-size:0.76rem;color:${hasMats ? "#4ade80" : "#f87171"}">
                    ${formatRecipe(r.recipe)}
                  </div>
                  ${!lvlOk ? `<div class="muted" style="font-size:0.74rem;color:#fbbf24;margin-top:3px">🔒 Crafting Lvl ${r.reqLvl}</div>` : ""}
                  ${!labOk ? `<div class="muted" style="font-size:0.74rem;color:#fbbf24;margin-top:3px">🔒 Drogen-Labor nötig</div>` : ""}
                </div>
              </div>
              <button type="button" class="btn btn-sm btn-primary craft-load-recipe-btn" data-recipe="${r.id}" style="margin-top:8px;width:100%" ${hasMats ? "" : "disabled"}>
                📋 Exakt auf Werkbank legen
              </button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  function placeMaterialInSlot(matId, slotIdx) {
    const owned = getOwnedMatCount(me, matId);
    const curTotals = getTableTotals();
    const existing = tableSlots[slotIdx];
    const usedExcludingSlot = (curTotals[matId] || 0) - (existing === matId ? 1 : 0);
    if (usedExcludingSlot >= owned) {
      if (showToast) showToast("Nicht genug davon im Inventar!", "err");
      return;
    }
    tableSlots[slotIdx] = matId;
    renderCraftingTableView({ container, me, onCraftRecipe, showToast });
  }

  container.querySelectorAll(".craft-inv-item").forEach((el) => {
    const matId = el.dataset.mat;
    el.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", matId);
      selectedMatId = matId;
    });
    el.addEventListener("click", () => {
      selectedMatId = selectedMatId === matId ? null : matId;
      renderCraftingTableView({ container, me, onCraftRecipe, showToast });
    });
  });

  container.querySelectorAll(".craft-slot").forEach((slotEl) => {
    const idx = Number(slotEl.dataset.slot);
    slotEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      slotEl.classList.add("drag-over");
    });
    slotEl.addEventListener("dragleave", () => {
      slotEl.classList.remove("drag-over");
    });
    slotEl.addEventListener("drop", (e) => {
      e.preventDefault();
      slotEl.classList.remove("drag-over");
      const matId = e.dataTransfer.getData("text/plain") || selectedMatId;
      if (matId) placeMaterialInSlot(matId, idx);
    });
    slotEl.addEventListener("click", () => {
      if (selectedMatId) {
        placeMaterialInSlot(selectedMatId, idx);
      } else if (tableSlots[idx]) {
        tableSlots[idx] = null;
        renderCraftingTableView({ container, me, onCraftRecipe, showToast });
      }
    });
    slotEl.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (tableSlots[idx]) {
        tableSlots[idx] = null;
        renderCraftingTableView({ container, me, onCraftRecipe, showToast });
      }
    });
  });

  document.getElementById("btn-clear-table")?.addEventListener("click", () => {
    tableSlots = Array(9).fill(null);
    selectedMatId = null;
    renderCraftingTableView({ container, me, onCraftRecipe, showToast });
  });

  document.getElementById("btn-do-craft")?.addEventListener("click", async () => {
    if (!matched || !canCraft) return;
    await onCraftRecipe(matched);
    tableSlots = Array(9).fill(null);
    selectedMatId = null;
  });

  container.querySelectorAll(".craft-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      manualFilter = btn.dataset.filter;
      renderCraftingTableView({ container, me, onCraftRecipe, showToast });
    });
  });

  container.querySelectorAll(".craft-load-recipe-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const rec = allRecipes.find((r) => r.id === btn.dataset.recipe);
      if (!rec) return;
      tableSlots = [...rec.pattern];
      selectedMatId = null;
      renderCraftingTableView({ container, me, onCraftRecipe, showToast });
      document.getElementById("craft-grid-3x3")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}
