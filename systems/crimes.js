// 50 Verbrechen in 9 Unter-Tabs, Diebesgut-Drops & Knast-System (Torn-Style)
import { CRIME_CATEGORIES, CRIMES } from "../data/crimes-data.js";
import { TOOLS, LOOT_ITEMS } from "../data/catalog.js";

let activeCrimeCat = CRIME_CATEGORIES[0].id;

export function isJailed(player) {
  return Boolean(player?.jailUntil && player.jailUntil > Date.now());
}

export function getJailRemainingSec(player) {
  if (!player?.jailUntil) return 0;
  return Math.max(0, Math.ceil((player.jailUntil - Date.now()) / 1000));
}

export const LEVEL_XP_THRESHOLDS = [
  0, 400, 1000, 2000, 3500, 5500, 8500, 12500, 17500, 24000,
  32000, 42000, 54000, 68000, 85000, 105000, 130000, 160000, 195000, 235000,
  280000, 330000, 390000, 460000, 550000
];

export function calcLevelFromXp(xp = 0) {
  let lvl = 1;
  for (let i = 1; i < LEVEL_XP_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_XP_THRESHOLDS[i]) lvl = i + 1;
  }
  return lvl;
}

export function getNextLevelXp(level = 1) {
  if (level >= LEVEL_XP_THRESHOLDS.length) return LEVEL_XP_THRESHOLDS[LEVEL_XP_THRESHOLDS.length - 1];
  return LEVEL_XP_THRESHOLDS[level] || 550000;
}

export function getLevelProgressInfo(me) {
  const xp = Math.round(me?.xp || 0);
  const level = Math.max(me?.level || 1, calcLevelFromXp(xp));
  const curFloor = LEVEL_XP_THRESHOLDS[Math.min(level - 1, LEVEL_XP_THRESHOLDS.length - 1)] || 0;
  const nextXp = getNextLevelXp(level);
  const isMax = level >= LEVEL_XP_THRESHOLDS.length;
  const span = Math.max(1, nextXp - curFloor);
  const inLevel = Math.max(0, xp - curFloor);
  const needed = isMax ? 0 : Math.max(0, nextXp - xp);
  const pct = isMax ? 100 : Math.min(100, Math.max(0, Math.round((inLevel / span) * 100)));
  return { level, xp, curFloor, nextXp, inLevel, needed, pct, isMax };
}

export function renderLevelProgressBar(me, contextLabel = "Dein Level-Fortschritt") {
  const info = getLevelProgressInfo(me);
  return `
    <div class="card" style="padding:10px 14px;margin-bottom:10px;border-color:rgba(168,85,247,0.35);background:rgba(168,85,247,0.07)">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <strong>⭐ ${contextLabel}: Level ${info.level}/25</strong>
        <span class="mono" style="font-size:0.82rem;color:#e2e8f0">
          ${info.isMax ? `${info.xp.toLocaleString("de-DE")} XP (MAX)` : `${info.xp.toLocaleString("de-DE")} / ${info.nextXp.toLocaleString("de-DE")} XP · noch <strong>${info.needed.toLocaleString("de-DE")} XP</strong> bis Lvl ${info.level + 1}`}
        </span>
      </div>
      <div class="hud-bar" style="height:10px">
        <div class="hud-bar-fill" style="width:${info.pct}%;background:linear-gradient(90deg,#a855f7,#f5c451)"></div>
      </div>
    </div>
  `;
}

export function getMaxNerve(player) {
  return Math.min(100, 30 + Math.floor((player?.crimesDone || 0) / 15) * 5);
}

export function getCrimeMinigameMode(cat) {
  if (cat === "cyber" || cat === "fraud") return "code";
  if (cat === "heist" || cat === "sabotage") return "sequence";
  return "timing";
}

export function getCrimeReqLevel(crime) {
  if (!crime) return 1;
  const max = crime.maxCash || 0;
  if (max <= 350) return 1;
  if (max <= 1000) return 2;
  if (max <= 2500) return 3;
  if (max <= 5000) return 5;
  if (max <= 10000) return 7;
  if (max <= 20000) return 10;
  if (max <= 40000) return 14;
  return 18;
}

export function getBailCost(player) {
  const rem = getJailRemainingSec(player);
  const level = Math.max(1, player?.level || 1);
  const raw = Math.max(150, rem * 12 + level * 80);
  return player?.job === "lawyer" ? Math.round(raw * 0.6) : raw;
}

export function renderCrimesView({ container, me, players, onExecuteCrime, onPayBail, onBreakout, onBailOutOther, onBustOther }) {
  const jailed = isJailed(me);
  const remSec = getJailRemainingSec(me);
  const bailCost = getBailCost(me);

  const playerLevel = me.level || 1;
  const playerXp = me.xp || 0;
  const nextLevelXp = getNextLevelXp(playerLevel);

  let html = `
    ${renderLevelProgressBar(me, "Verbrechen & Level")}
    <div class="how-to-box">
      <strong>ℹ️ Wie funktionieren Verbrechen? (Max-Nerve: ${getMaxNerve(me)})</strong>
      <span>Wähle eine Kategorie, tippe auf <b>Ausführen</b> und löse den Skill-Check (Timing, PIN-Cracker oder Sequenz). Durch Verbrechen wächst dein <b>Natural Nerve Bar</b>! Werkzeuge können sich zu 20% abnutzen.</span>
    </div>
  `;

  if (jailed) {
    html += `
      <div class="card jail-banner">
        <h3>🚔 Du sitzt im Knast! (${remSec}s verbleibend)</h3>
        <p>Während der Haft kannst du keine Verbrechen begehen. Wähle einen Ausweg:</p>
        <div class="btn-row">
          <button class="btn btn-primary" id="btn-pay-bail">Kaution zahlen (${bailCost.toLocaleString("de-DE")} €)</button>
        </div>
      </div>
    `;
  }

  const jailedOthers = Object.values(players || {}).filter((p) => p.uid !== me.uid && isJailed(p));
  if (jailedOthers.length > 0) {
    html += `<div class="card"><h4>Mitschüler im Knast (Freikaufen oder Riskant Busten)</h4><div class="list-grid">`;
    for (const p of jailedOthers) {
      const cost = getBailCost(p);
      html += `
        <div class="list-item">
          <div><strong>${p.name}</strong> (${getJailRemainingSec(p)}s)</div>
          <div class="btn-row">
            <button class="btn btn-ghost btn-sm btn-bail-other" data-uid="${p.uid}">Freikaufen (${cost.toLocaleString("de-DE")} €)</button>
            <button class="btn btn-danger btn-sm btn-bust-other" data-uid="${p.uid}" ${jailed ? "disabled" : ""}>Busten (-5 Energy · Riskant!)</button>
          </div>
        </div>
      `;
    }
    html += `</div></div>`;
  }

  // Sub-Tabs für die 9 Kategorien
  html += `<div class="subtabs-bar">`;
  for (const cat of CRIME_CATEGORIES) {
    html += `<button class="subtab-btn ${activeCrimeCat === cat.id ? "active" : ""}" data-cat="${cat.id}">${cat.name}</button>`;
  }
  html += `</div>`;

  const currentCat = CRIME_CATEGORIES.find((c) => c.id === activeCrimeCat) || CRIME_CATEGORIES[0];
  const catCrimes = CRIMES.filter((c) => c.cat === currentCat.id);

  html += `
    <div class="card crime-cat-card">
      <h4>${currentCat.name}</h4>
      <div class="crime-grid">
  `;
  for (const c of catCrimes) {
    const reqLvl = getCrimeReqLevel(c);
    const hasLevel = playerLevel >= reqLvl;
    const toolInfo = c.tool ? (TOOLS[c.tool]?.name || LOOT_ITEMS[c.tool]?.name || c.tool) : null;
    const hasTool = !c.tool || (me.inventory?.[c.tool] || 0) > 0 || (me.loot?.[c.tool] || 0) > 0;
    const lootName = c.loot ? LOOT_ITEMS[c.loot]?.name : null;
    const nerveCost = c.maxCash > 5000 ? 6 : c.maxCash > 1000 ? 4 : 2;
    const locked = !hasLevel || !hasTool || jailed;

    html += `
      <div class="crime-item ${locked ? "disabled" : ""}">
        <div class="crime-top">
          <strong>${c.name}</strong>
          <span class="badge">${Math.max(10, Math.round(c.minCash * 0.4)).toLocaleString("de-DE")}–${Math.max(20, Math.round(c.maxCash * 0.4)).toLocaleString("de-DE")} €</span>
        </div>
        <div class="crime-meta">
          <span class="${hasLevel ? "ok" : "err"}">${hasLevel ? `Lvl ${reqLvl}` : `🔒 Ab Lvl ${reqLvl}`}</span>
          <span>-${nerveCost} Nerve</span>
          <span>+${Math.max(4, Math.round(c.xp * 0.65))} XP</span>
          <span>+${c.heat} Heat</span>
        </div>
        <div class="crime-req">
          ${toolInfo ? `<span class="${hasTool ? "ok" : "err"}">Tool: ${toolInfo}</span>` : `<span>Kein Tool nötig</span>`}
          ${lootName ? `<span class="loot-tag">Loot: ${lootName}</span>` : ""}
        </div>
        <button class="btn btn-primary btn-sm btn-do-crime" data-id="${c.id}" ${locked ? "disabled" : ""}>
          ${!hasLevel ? `🔒 Ab Level ${reqLvl}` : `Ausführen (-${nerveCost} Nerve)`}
        </button>
      </div>
    `;
  }
  html += `</div></div>`;

  container.innerHTML = html;

  container.querySelectorAll(".subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCrimeCat = btn.dataset.cat;
      renderCrimesView({ container, me, players, onExecuteCrime, onPayBail, onBreakout, onBailOutOther, onBustOther });
    });
  });

  container.querySelector("#btn-pay-bail")?.addEventListener("click", () => onPayBail());
  container.querySelector("#btn-breakout")?.addEventListener("click", () => onBreakout());
  container.querySelectorAll(".btn-bail-other").forEach((btn) => {
    btn.addEventListener("click", () => onBailOutOther(btn.dataset.uid));
  });
  container.querySelectorAll(".btn-bust-other").forEach((btn) => {
    btn.addEventListener("click", () => onBustOther(btn.dataset.uid));
  });
  container.querySelectorAll(".btn-do-crime").forEach((btn) => {
    btn.addEventListener("click", () => onExecuteCrime(btn.dataset.id));
  });
}

export function resolveCrimeExecution(me, crimeId) {
  const crime = CRIMES.find((c) => c.id === crimeId);
  if (!crime) return { ok: false, msg: "Unbekanntes Verbrechen." };
  if (isJailed(me)) return { ok: false, msg: "Du sitzt im Knast!" };
  const reqLvl = getCrimeReqLevel(crime);
  if ((me.level || 1) < reqLvl) {
    return { ok: false, msg: `Du benötigst mindestens Level ${reqLvl} für "${crime.name}"!` };
  }

  if (crime.tool) {
    const hasInv = (me.inventory?.[crime.tool] || 0) > 0;
    const hasLoot = (me.loot?.[crime.tool] || 0) > 0;
    if (!hasInv && !hasLoot) {
      return { ok: false, msg: `Dir fehlt das benötigte Tool: ${TOOLS[crime.tool]?.name || crime.tool}` };
    }
  }

  const hackerBonus = me.job === "hacker" ? 0.05 : 0;
  const heatVal = Math.max(0, Math.min(100, me.heat || 0));
  const heatJailBonus = (heatVal / 100) * 0.20;
  const effectiveJailChance = Math.min(0.45, Math.max(0.01, crime.jailChance * 0.55 + heatJailBonus - hackerBonus));

  if (Math.random() < effectiveJailChance) {
    const jailUntil = Date.now() + crime.jailSec * 1000;
    return {
      ok: false,
      jailed: true,
      jailUntil,
      heatGain: Math.round(crime.heat * 0.5),
      msg: `Erwischt bei "${crime.name}"! Du musst für ${crime.jailSec}s in den Knast.`
    };
  }

  const minC = Math.max(10, Math.round(crime.minCash * 0.4));
  const maxC = Math.max(20, Math.round(crime.maxCash * 0.4));
  const dirtyGain = Math.round(minC + Math.random() * (maxC - minC));
  const xpGain = Math.max(4, Math.round(crime.xp * 0.65));
  let lootDropped = null;
  if (crime.loot && Math.random() < 0.25) {
    lootDropped = crime.loot;
  }

  return {
    ok: true,
    cat: crime.cat,
    tool: crime.tool,
    dirtyGain,
    xpGain,
    heatGain: crime.heat,
    lootDropped,
    msg: `"${crime.name}" erfolgreich! +${dirtyGain.toLocaleString("de-DE")} € (+${xpGain} XP)${lootDropped ? ` + Loot: ${LOOT_ITEMS[lootDropped].name}` : ""}`
  };
}
