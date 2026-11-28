// Drogen-Plantage: Echtzeit-Wachstum mit Live-Timer, 5 Sorten, Töpfe nach Hausgröße, Gießen (Cooldown), Düngen & Qualität
import { HOUSING_TIERS } from "./factions.js?v=24";

export const PLANT_STRAINS = {
  weed: {
    id: "weed",
    name: "Kush-Pflanze",
    icon: "🌿",
    growSec: 90,
    seedCost: 80,
    baseYield: 3,
    drugId: "weed",
    desc: "Schnellwachsend. Liefert Pflanzen & fertiges Gras."
  },
  shrooms: {
    id: "shrooms",
    name: "Neon-Pilze",
    icon: "🍄",
    growSec: 120,
    seedCost: 180,
    baseYield: 3,
    drugId: "ecstasy",
    desc: "Mittel-schnell. Basis für Ecstasy & gute Erträge."
  },
  coca: {
    id: "coca",
    name: "Koka-Strauch",
    icon: "🍃",
    growSec: 160,
    seedCost: 340,
    baseYield: 3,
    drugId: "coke",
    desc: "Wertvolle Blätter. Basis für Koks & Roh-Pflanzen."
  },
  poppy: {
    id: "poppy",
    name: "Schlafmohn",
    icon: "🌺",
    growSec: 210,
    seedCost: 520,
    baseYield: 3,
    drugId: "xanax",
    desc: "Selten. Basis für Xanax & Medizin."
  },
  crystal_herb: {
    id: "crystal_herb",
    name: "Kristall-Kraut",
    icon: "💎",
    growSec: 180,
    seedCost: 260,
    baseYield: 4,
    drugId: "speed",
    desc: "Hochkonzentriert. Basis für Speed & starke Ernten."
  }
};

export const WATER_COOLDOWN_MS = 30 * 1000;
export const MAX_WATER_PER_POT = 2;

export function getCityWeather() {
  const slot = Math.floor(Date.now() / (5 * 60 * 1000)) % 3;
  if (slot === 0) return { icon: "☀️", name: "Sonnenschein", bonus: "+10% Wachstum", speedMult: 1.1 };
  if (slot === 1) return { icon: "🌧️", name: "Neon-Regen", bonus: "Ideal für Pilze & Pflanzen", speedMult: 1.05 };
  return { icon: "🌫️", name: "Industrie-Smog", bonus: "Normales Wachstum", speedMult: 1.0 };
}

export function getPlantationPotCount(me) {
  const houseIdx = HOUSING_TIERS.findIndex((h) => h.id === (me.housing || "basement"));
  const base = [2, 3, 4, 6, 8, 10][Math.max(0, houseIdx)] || 2;
  return me.houseUpgrades?.plantation ? base + 2 : base;
}

export function getPotProgress(pot, now = Date.now()) {
  if (!pot || !pot.strainId) return { pct: 0, remSec: 0, ready: false };
  const strain = PLANT_STRAINS[pot.strainId];
  if (!strain) return { pct: 0, remSec: 0, ready: false };
  const weather = getCityWeather();
  const totalMs = strain.growSec * 1000;
  const elapsedMs = Math.max(0, (now - (pot.plantedAt || now)) * weather.speedMult + (pot.boostSec || 0) * 1000);
  const pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
  const remSec = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
  return { pct, remSec, ready: elapsedMs >= totalMs };
}

export function getWaterCooldownSec(pot, now = Date.now()) {
  if (!pot || !pot.lastWaterAt) return 0;
  return Math.max(0, Math.ceil((pot.lastWaterAt + WATER_COOLDOWN_MS - now) / 1000));
}

export function getQualityLabel(waterCount = 0, fertilized = false) {
  const score = waterCount + (fertilized ? 1 : 0);
  if (score >= 3) return { name: "Premium", mult: 1.5, color: "#f5c451" };
  if (score >= 1) return { name: "Stark", mult: 1.25, color: "#38bdf8" };
  return { name: "Standard", mult: 1.0, color: "#94a3b8" };
}

let plantationLiveTimer = null;

export function stopPlantationTimer() {
  if (plantationLiveTimer) {
    clearInterval(plantationLiveTimer);
    plantationLiveTimer = null;
  }
}

export function renderPlantationView({
  container,
  me,
  onPlantSeed,
  onWaterPot,
  onFertilizePot,
  onHarvestPot
}) {
  stopPlantationTimer();
  const potCount = getPlantationPotCount(me);
  const pots = me.plantationPots || {};
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];
  const weather = getCityWeather();

  let html = `
    <div class="torn-section-header">
      <h2>🌿 Drogen-Plantage (Echtzeit-Anbau)</h2>
      <p>Wähle für jeden Topf deine Sorte, gieße (max. ${MAX_WATER_PER_POT}×, 30s Cooldown, -2 Energy) für höhere Qualität, dünge für +50% Ertrag und ernte fertige Pflanzen &amp; Drogen!</p>
    </div>

    <div class="card">
      <div class="card-head">
        <h4>🪴 Deine Pflanz-Töpfe (${potCount} Töpfe · Haus: ${house.name})</h4>
        <span class="badge">${weather.icon} ${weather.name} (${weather.bonus})</span>
      </div>
      <div class="torn-grid-3" style="margin-top:10px" id="plantation-pots-grid">
  `;

  for (let i = 0; i < potCount; i++) {
    const pot = pots[String(i)];
    if (!pot || !pot.strainId) {
      html += `
        <div class="torn-mini-card">
          <div class="card-head">
            <strong>🪴 Topf #${i + 1}</strong>
            <span class="badge">Leer</span>
          </div>
          <p class="muted" style="font-size:0.8rem;margin:6px 0">Wähle eine Sorte zum Anpflanzen (-2 Energy):</p>
          <select class="pot-strain-select" data-pot="${i}" style="width:100%;margin-bottom:8px;padding:6px;border-radius:6px;background:#0f172a;color:#f8fafc;border:1px solid rgba(255,255,255,0.15)">
            ${Object.values(PLANT_STRAINS).map((s) => `<option value="${s.id}">${s.icon} ${s.name} (${s.growSec}s · ${s.seedCost} €)</option>`).join("")}
          </select>
          <button type="button" class="btn btn-primary btn-sm btn-plant-pot" data-pot="${i}">🌱 Anpflanzen (-2 Energy)</button>
        </div>
      `;
    } else {
      const strain = PLANT_STRAINS[pot.strainId];
      const prog = getPotProgress(pot);
      const qual = getQualityLabel(pot.waterCount || 0, Boolean(pot.fertilized));
      const wCd = getWaterCooldownSec(pot);
      const wCount = pot.waterCount || 0;
      const canWater = !prog.ready && wCount < MAX_WATER_PER_POT && wCd === 0;
      html += `
        <div class="torn-mini-card pot-active-card" data-pot="${i}" style="border-color:${prog.ready ? "#22c55e" : "rgba(245,196,81,0.35)"}">
          <div class="card-head">
            <strong>${strain?.icon || "🌿"} Topf #${i + 1}: ${strain?.name || pot.strainId}</strong>
            <span class="badge" style="color:${qual.color}">${qual.name} (${qual.mult}×)</span>
          </div>
          <div class="hud-bar" style="margin:8px 0;height:10px">
            <div class="hud-bar-fill pot-bar-fill" data-pot="${i}" style="width:${prog.pct}%;background:${prog.ready ? "#22c55e" : "#f5c451"}"></div>
          </div>
          <div class="mono pot-status-text" data-pot="${i}" style="font-size:0.8rem;margin-bottom:8px">
            ${prog.ready ? "✅ Bereit zur Ernte!" : `⏳ Noch ${prog.remSec}s (${prog.pct}%)`}
            ${pot.fertilized ? " · 🧪 Gedüngt" : ""}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap" class="pot-btn-wrap" data-pot="${i}">
            ${!prog.ready ? `
              <button type="button" class="btn btn-ghost btn-sm btn-water-pot" data-pot="${i}" ${canWater ? "" : "disabled"}>
                💧 ${wCount >= MAX_WATER_PER_POT ? "Max gegossen" : wCd > 0 ? `Warten (${wCd}s)` : `Gießen (${wCount}/${MAX_WATER_PER_POT} · -2 En)`}
              </button>
              ${!pot.fertilized ? `<button type="button" class="btn btn-ghost btn-sm btn-fert-pot" data-pot="${i}">🧪 Düngen (50 €, -1 En)</button>` : ""}
            ` : `
              <button type="button" class="btn btn-primary btn-sm btn-harvest-pot" data-pot="${i}">✂️ Ernten (-2 Energy)</button>
            `}
          </div>
        </div>
      `;
    }
  }

  html += `
      </div>
    </div>

    <div class="card" style="margin-top:14px">
      <h4>📖 Sorten-Handbuch</h4>
      <div class="torn-grid-3" style="margin-top:8px">
        ${Object.values(PLANT_STRAINS).map((s) => `
          <div class="torn-mini-card">
            <strong>${s.icon} ${s.name}</strong>
            <div class="muted" style="font-size:0.8rem;margin:4px 0">${s.desc}</div>
            <div class="mono" style="font-size:0.78rem">⏱️ ${s.growSec}s · 💰 Saatgut: ${s.seedCost} € · 📦 Basis-Ertrag: ${s.baseYield}×</div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-plant-pot").forEach((btn) => {
    btn.addEventListener("click", () => {
      const potIdx = btn.dataset.pot;
      const sel = container.querySelector(`.pot-strain-select[data-pot="${potIdx}"]`);
      if (sel) onPlantSeed(potIdx, sel.value);
    });
  });
  container.querySelectorAll(".btn-water-pot").forEach((btn) => {
    btn.addEventListener("click", () => onWaterPot(btn.dataset.pot));
  });
  container.querySelectorAll(".btn-fert-pot").forEach((btn) => {
    btn.addEventListener("click", () => onFertilizePot(btn.dataset.pot));
  });
  container.querySelectorAll(".btn-harvest-pot").forEach((btn) => {
    btn.addEventListener("click", () => onHarvestPot(btn.dataset.pot));
  });

  // Live 1-Sekunden-Timer für alle wachsenden Töpfe
  const hasActivePots = Object.values(pots).some((p) => p && p.strainId);
  if (hasActivePots) {
    plantationLiveTimer = setInterval(() => {
      if (!document.getElementById("plantation-pots-grid")) {
        stopPlantationTimer();
        return;
      }
      let needsFullRerender = false;
      for (const [idx, pot] of Object.entries(pots)) {
        if (!pot || !pot.strainId) continue;
        const prog = getPotProgress(pot);
        const bar = container.querySelector(`.pot-bar-fill[data-pot="${idx}"]`);
        const txt = container.querySelector(`.pot-status-text[data-pot="${idx}"]`);
        const wBtn = container.querySelector(`.btn-water-pot[data-pot="${idx}"]`);
        if (bar) {
          bar.style.width = `${prog.pct}%`;
          bar.style.background = prog.ready ? "#22c55e" : "#f5c451";
        }
        if (txt) {
          txt.textContent = prog.ready
            ? `✅ Bereit zur Ernte!${pot.fertilized ? " · 🧪 Gedüngt" : ""}`
            : `⏳ Noch ${prog.remSec}s (${prog.pct}%)${pot.fertilized ? " · 🧪 Gedüngt" : ""}`;
        }
        if (prog.ready && !container.querySelector(`.btn-harvest-pot[data-pot="${idx}"]`)) {
          needsFullRerender = true;
        }
        if (wBtn && !prog.ready) {
          const wCd = getWaterCooldownSec(pot);
          const wCount = pot.waterCount || 0;
          const canW = wCount < MAX_WATER_PER_POT && wCd === 0;
          wBtn.disabled = !canW;
          wBtn.textContent = `💧 ${wCount >= MAX_WATER_PER_POT ? "Max gegossen" : wCd > 0 ? `Warten (${wCd}s)` : `Gießen (${wCount}/${MAX_WATER_PER_POT} · -2 En)`}`;
        }
      }
      if (needsFullRerender) {
        renderPlantationView({ container, me, onPlantSeed, onWaterPot, onFertilizePot, onHarvestPot });
      }
    }, 1000);
  }
}
