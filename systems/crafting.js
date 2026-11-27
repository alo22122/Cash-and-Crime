// Interaktiver 3x3 Crafting-Tisch (Drag & Drop + Touch) und Crafting-Manual
import { RESOURCES, INTERMEDIATES, TOOLS, DRUGS } from "../data/catalog.js";
import { MATERIAL_CRAFTABLES, getCraftReqLevel, canAffordRecipe, formatRecipe } from "./economy.js";
import { getSkillLevel } from "./skills.js";

const MAT_ICONS = {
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
  if (RESOURCES[id]) return { id, name: RESOURCES[id].name, icon: MAT_ICONS[id] || "📦", kind: "resource" };
  if (INTERMEDIATES[id]) return { id, name: INTERMEDIATES[id].name, icon: MAT_ICONS[id] || "⚙️", kind: "intermediate" };
  return { id, name: id, icon: "📦", kind: "unknown" };
}

export function getAllCraftingRecipes() {
  const list = [];
  for (const it of Object.values(INTERMEDIATES)) {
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
      recipe: it.recipe,
      requiresLab: false
    });
  }
  for (const t of Object.values(TOOLS)) {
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
      recipe: t.recipe,
      requiresLab: false
    });
  }
  for (const m of MATERIAL_CRAFTABLES) {
    list.push({
      id: m.id,
      name: m.name,
      desc: m.type === "equip" ? "Ausrüstung für Kampf" : m.type === "ammo" ? "Munition für Waffen" : m.type === "med" ? "Heilung im Krankenhaus" : "Krypto-Mining Hardware",
      category: m.type === "equip" || m.type === "rig" ? "combat" : "meds",
      categoryLabel: m.type === "equip" ? "Waffen & Rüstung" : m.type === "ammo" ? "Munition" : m.type === "med" ? "Medizin" : "Mining",
      resultType: "material_craft",
      craftDef: m,
      reqLvl: m.reqLvl || 1,
      recipe: m.recipe,
      requiresLab: false
    });
  }
  const drugRecipes = [
    { id: "drug_weed", targetId: "weed", qty: 1, reqLvl: 1, requiresLab: false, recipe: { plants: 3 }, desc: "Leichter Gym-Boost (+15%)" },
    { id: "drug_speed", targetId: "speed", qty: 1, reqLvl: 2, requiresLab: true, recipe: { plants: 2, chemicals: 2 }, desc: "Starker Gym-Boost (+35%) – braucht Drogen-Labor" },
    { id: "drug_ecstasy", targetId: "ecstasy", qty: 1, reqLvl: 2, requiresLab: true, recipe: { plants: 2, chemicals: 3 }, desc: "Gym-Boost (+45%) – braucht Drogen-Labor" },
    { id: "drug_coke", targetId: "coke", qty: 1, reqLvl: 3, requiresLab: true, recipe: { plants: 3, chemicals: 3 }, desc: "Hoher Gym-Boost (+60%) – braucht Drogen-Labor" },
    { id: "drug_xanax", targetId: "xanax", qty: 1, reqLvl: 4, requiresLab: true, recipe: { plants: 4, chemicals: 4, synthetics: 1 }, desc: "Maximaler Gym-Boost (+100%) – braucht Drogen-Labor" }
  ];
  for (const dr of drugRecipes) {
    const d = DRUGS[dr.targetId];
    if (!d) continue;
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
      recipe: dr.recipe,
      requiresLab: dr.requiresLab
    });
  }
  return list;
}

let tableSlots = Array(9).fill(null); // { id, qty } | null
let selectedMatId = null;
let manualFilter = "all";

function getTableTotals() {
  const totals = {};
  for (const slot of tableSlots) {
    if (!slot) continue;
    totals[slot.id] = (totals[slot.id] || 0) + slot.qty;
  }
  return totals;
}

function getOwnedMatCount(me, matId) {
  return (me.resources?.[matId] || 0) + (me.intermediates?.[matId] || 0);
}

function findMatchingRecipe(totals, recipes) {
  const placedKeys = Object.keys(totals).filter((k) => totals[k] > 0);
  if (placedKeys.length === 0) return null;
  for (const r of recipes) {
    const reqKeys = Object.keys(r.recipe);
    if (reqKeys.length !== placedKeys.length) continue;
    let ok = true;
    for (const k of reqKeys) {
      if ((totals[k] || 0) < r.recipe[k]) {
        ok = false;
        break;
      }
    }
    if (ok) return r;
  }
  return null;
}

export function renderCraftingTableView({ container, me, onCraftRecipe, showToast }) {
  const craftLvl = getSkillLevel(me, "crafting");
  const allRecipes = getAllCraftingRecipes();

  // Validate table slots against current inventory
  const runningCount = {};
  tableSlots = tableSlots.map((slot) => {
    if (!slot) return null;
    const owned = getOwnedMatCount(me, slot.id);
    const used = runningCount[slot.id] || 0;
    const avail = Math.max(0, owned - used);
    if (avail <= 0) return null;
    const clamped = Math.min(slot.qty, avail);
    runningCount[slot.id] = used + clamped;
    return { id: slot.id, qty: clamped };
  });

  const totals = getTableTotals();
  const matched = findMatchingRecipe(totals, allRecipes);
  const canLevel = matched ? craftLvl >= matched.reqLvl : false;
  const canLab = matched ? !matched.requiresLab || Boolean(me.houseUpgrades?.lab) : false;
  const canCraft = Boolean(matched && canLevel && canLab && canAffordRecipe(me, matched.recipe));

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
      <h2>🛠️ Crafting-Werkbank (3×3)</h2>
      <p>Ziehe Rohstoffe und Zwischenprodukte aus deinem Inventar auf die 3×3 Werkbank (oder tippe am iPad erst ein Material und dann ein Feld an) und drücke auf <strong>Craften</strong>.</p>
    </div>

    <div class="crafting-workbench-layout">
      <div class="torn-card">
        <h3>🎒 Dein Material-Inventar</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">Ziehen oder antippen zum Auswählen:</p>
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
          }).join("") : `<p class="muted">Du hast noch keine Rohstoffe oder Zwischenprodukte. Sammle welche unter <strong>Rohstoffe</strong>!</p>`}
        </div>
      </div>

      <div class="torn-card craft-table-card">
        <div class="card-head">
          <h3>⚒️ 3×3 Werkbank</h3>
          <span class="badge">Crafting-Level ${craftLvl}</span>
        </div>

        <div class="craft-station">
          <div class="craft-grid-3x3" id="craft-grid-3x3">
            ${tableSlots.map((slot, idx) => {
              if (!slot) {
                return `<button type="button" class="craft-slot empty" data-slot="${idx}">+</button>`;
              }
              const info = getMatInfo(slot.id);
              return `
                <button type="button" class="craft-slot filled" data-slot="${idx}" title="Tippen/Rechtsklick zum Entfernen">
                  <span class="craft-slot-icon">${info.icon}</span>
                  <span class="craft-slot-name">${info.name}</span>
                  <span class="craft-slot-qty mono">×${slot.qty}</span>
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
            ` : `
              <div class="muted" style="font-size:0.85rem;text-align:center">Rezept-Vorschau<br/>Zutaten auf Tisch legen</div>
            `}
          </div>
        </div>

        <div class="craft-actions">
          <button type="button" class="btn btn-primary" id="btn-do-craft" ${canCraft ? "" : "disabled"}>🔨 CRAFTEN!</button>
          <button type="button" class="btn btn-ghost" id="btn-clear-table">🧹 Tisch leeren</button>
        </div>
      </div>
    </div>

    <div class="torn-card" style="margin-top:16px">
      <div class="card-head">
        <h3>📖 Crafting-Manual (Rezeptbuch)</h3>
        <span class="badge">${allRecipes.length} Rezepte</span>
      </div>
      <p class="muted" style="margin-bottom:10px">
        <strong>Anleitung:</strong> 1) Wähle ein Rezept im Manual oder lege die Zutaten manuell auf die 3×3 Werkbank.
        2) Sobald alle benötigten Zutaten auf dem Tisch liegen, leuchtet rechts das Ergebnis auf.
        3) Klicke auf <strong>Craften</strong>! Mit <em>„Auf Werkbank legen“</em> kannst du jedes Rezept direkt auf den Tisch laden.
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
            <div class="torn-mini-card">
              <div class="card-head">
                <strong>${r.name}</strong>
                <span class="badge">Lvl ${r.reqLvl}</span>
              </div>
              <p class="muted" style="font-size:0.82rem;margin:4px 0">${r.desc}</p>
              <div class="mono" style="font-size:0.8rem;margin:6px 0;color:${hasMats ? "#4ade80" : "#f87171"}">
                Zutaten: ${formatRecipe(r.recipe)}
              </div>
              ${!lvlOk ? `<div class="muted" style="font-size:0.78rem;color:#fbbf24">🔒 Crafting-Level ${r.reqLvl} nötig</div>` : ""}
              ${!labOk ? `<div class="muted" style="font-size:0.78rem;color:#fbbf24">🔒 Drogen-Labor im Haus nötig</div>` : ""}
              <button type="button" class="btn btn-sm btn-primary craft-load-recipe-btn" data-recipe="${r.id}" style="margin-top:8px" ${hasMats ? "" : "disabled"}>
                📋 Auf Werkbank legen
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
    if ((curTotals[matId] || 0) >= owned) {
      if (showToast) showToast("Nicht genug davon im Inventar!", "err");
      return;
    }
    const existing = tableSlots[slotIdx];
    if (!existing) {
      tableSlots[slotIdx] = { id: matId, qty: 1 };
    } else if (existing.id === matId) {
      tableSlots[slotIdx] = { id: matId, qty: existing.qty + 1 };
    } else {
      tableSlots[slotIdx] = { id: matId, qty: 1 };
    }
    renderCraftingTableView({ container, me, onCraftRecipe, showToast });
  }

  // Inventory drag & tap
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

  // 3x3 slots dragover, drop, click, right-click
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
        if (tableSlots[idx].qty > 1) {
          tableSlots[idx] = { id: tableSlots[idx].id, qty: tableSlots[idx].qty - 1 };
        } else {
          tableSlots[idx] = null;
        }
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
      tableSlots = Array(9).fill(null);
      let slotIdx = 0;
      for (const [matId, qty] of Object.entries(rec.recipe)) {
        if (slotIdx < 9) {
          tableSlots[slotIdx++] = { id: matId, qty };
        }
      }
      selectedMatId = null;
      renderCraftingTableView({ container, me, onCraftRecipe, showToast });
      document.getElementById("craft-grid-3x3")?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}
