// Rundenbasiertes Kampfsystem, Munition, 5 Gyms, Happy-Jump, Drogen (Xanax/Ecstasy), Medizin, Spionage & Kopfgeld
import {
  WEAPONS_PRIMARY,
  WEAPONS_MELEE,
  WEAPONS_THROWABLE,
  ARMOR_BODY,
  ARMOR_HELMET,
  AMMO_TYPES,
  MEDS,
  DRUGS
} from "../data/catalog.js";

export const GYMS = [
  { id: "backyard", name: "Hinterhof-Gym", cost: 0, mult: 1.0, trainCost: 25 },
  { id: "boxing", name: "Boxclub", cost: 1500, mult: 1.4, trainCost: 60 },
  { id: "palace", name: "Fitness-Palast", cost: 6500, mult: 1.9, trainCost: 140 },
  { id: "dojo", name: "Elite-Dojo", cost: 20000, mult: 2.6, trainCost: 300 },
  { id: "military", name: "Militär-Camp", cost: 65000, mult: 3.6, trainCost: 650 }
];

export const HAPPY_ITEMS = {
  candy: { id: "candy", name: "Schachtel Pralinen", cost: 220, happyGain: 75 },
  eroticDvd: { id: "eroticDvd", name: "Spezial-DVD (Happy Jump)", cost: 1800, happyGain: 500 }
};

export function isHospitalized(player) {
  return Boolean(player?.hospitalUntil && player.hospitalUntil > Date.now());
}

export function getHospitalRemainingSec(player) {
  if (!player?.hospitalUntil) return 0;
  return Math.max(0, Math.ceil((player.hospitalUntil - Date.now()) / 1000));
}

export function calcBattlePower(p) {
  const s = p.stats || { str: 10, def: 10, spd: 10, dex: 10 };
  const eq = p.loadout || {};
  const primDmg = eq.primary ? (WEAPONS_PRIMARY[eq.primary]?.dmg || 0) : 0;
  const meleeDmg = eq.melee ? (WEAPONS_MELEE[eq.melee]?.dmg || 0) : 0;
  const bodyDef = eq.body ? (ARMOR_BODY[eq.body]?.def || 0) : 0;
  const helmDef = eq.helmet ? (ARMOR_HELMET[eq.helmet]?.def || 0) : 0;
  const jobDefBonus = p.job === "bouncer" ? 1.15 : 1.0;

  return Math.round(
    (s.str + primDmg * 2.2 + meleeDmg * 1.4) * 1.1 +
    (s.def + bodyDef * 2 + helmDef * 1.5) * jobDefBonus +
    s.spd * 0.9 +
    s.dex * 0.85
  );
}

// Aktiver Rundenkampf-State
let activeFight = null;

export function getActiveFight() {
  return activeFight;
}

export function startTurnFight(me, target) {
  activeFight = {
    targetUid: target.uid,
    targetName: target.name,
    myHp: me.hp ?? 100,
    enemyHp: target.hp ?? 100,
    won: false,
    log: [`⚔️ Kampf gegen ${target.name} gestartet! Wähle deine Waffe.`]
  };
}

export function clearTurnFight() {
  activeFight = null;
}

export function renderCombatView({
  container,
  me,
  players,
  onTrainStat,
  onUnlockGym,
  onBuyEquip,
  onBuyAmmo,
  onBuyHappyItem,
  onUseMed,
  onBuyMed,
  onUseDrug,
  onBuyDrug,
  onStartFight,
  onFightMove,
  onFinishFight,
  onSpy,
  onPlaceBounty
}) {
  const hosp = isHospitalized(me);
  const hospSec = getHospitalRemainingSec(me);
  const s = me.stats || { str: 10, def: 10, spd: 10, dex: 10 };
  const gymId = me.gym || "backyard";
  const currentGym = GYMS.find((g) => g.id === gymId) || GYMS[0];
  const eq = me.loadout || {};
  const happyBonusPct = Math.round(((me.happy ?? 100) / 500) * 100);

  let html = "";

  if (hosp) {
    html += `
      <div class="card jail-banner">
        <h3>🏥 Du liegst im Krankenhaus! (${hospSec}s verbleibend)</h3>
        <p>Nutze Medizin-Items, um dich sofort zu heilen, oder warte ab.</p>
      </div>
    `;
  }

  // Aktiver Rundenkampf
  if (activeFight) {
    html += `
      <div class="combat-arena">
        <div class="crime-top">
          <h4>⚔️ Rundenkampf vs. ${activeFight.targetName}</h4>
          <span class="badge">Du: ${activeFight.myHp} HP · Gegner: ${activeFight.enemyHp} HP</span>
        </div>
        <div class="combat-log">
          ${activeFight.log.map((line) => `<div>${line}</div>`).join("")}
        </div>
        ${activeFight.won
          ? `
            <div class="btn-row">
              <button class="btn btn-gold btn-sm btn-finish-fight" data-outcome="mug">💰 Ausrauben (Mug)</button>
              <button class="btn btn-danger btn-sm btn-finish-fight" data-outcome="hosp">🏥 Krankenhaus (120s)</button>
              <button class="btn btn-primary btn-sm btn-finish-fight" data-outcome="leave">👋 Liegen lassen (+Bonus XP)</button>
            </div>
          `
          : `
            <div class="btn-row">
              <button class="btn btn-primary btn-sm btn-fight-move" data-move="primary" ${!eq.primary ? "disabled" : ""}>🔫 Primärwaffe (${eq.primary ? WEAPONS_PRIMARY[eq.primary]?.name : "Keine"})</button>
              <button class="btn btn-ghost btn-sm btn-fight-move" data-move="melee">🔪 Nahkampf (${eq.melee ? WEAPONS_MELEE[eq.melee]?.name : "Fäuste"})</button>
              <button class="btn btn-danger btn-sm btn-fight-move" data-move="throwable" ${!eq.throwable ? "disabled" : ""}>💣 Granate (${eq.throwable ? WEAPONS_THROWABLE[eq.throwable]?.name : "Keine"})</button>
            </div>
          `}
      </div>
    `;
  }

  // 1. 4 Battle-Stats, Happy-Jump & 5 Gyms
  html += `
    <div class="card">
      <h4>💪 Gym &amp; Battle-Stats (${currentGym.name} · ${currentGym.mult}× · Happy-Bonus: +${happyBonusPct}%)</h4>
      <div class="resource-chips">
        <span class="chip">HP: <strong>${me.hp ?? 100}/100</strong></span>
        <span class="chip">Happy: <strong>${me.happy ?? 100}</strong></span>
        <span class="chip">Strength: <strong>${Math.round(s.str)}</strong></span>
        <span class="chip">Defense: <strong>${Math.round(s.def)}</strong></span>
        <span class="chip">Speed: <strong>${Math.round(s.spd)}</strong></span>
        <span class="chip">Dexterity: <strong>${Math.round(s.dex)}</strong></span>
        <span class="chip">Sucht: <strong>${me.addiction || 0}%</strong></span>
        <span class="chip">Kampfkraft: <strong>${calcBattlePower(me)}</strong></span>
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        <button class="btn btn-primary btn-sm btn-train" data-stat="str">Train Strength (-5 Energy · ${currentGym.trainCost} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="def">Train Defense (-5 Energy · ${currentGym.trainCost} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="spd">Train Speed (-5 Energy · ${currentGym.trainCost} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="dex">Train Dexterity (-5 Energy · ${currentGym.trainCost} €)</button>
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        ${GYMS.map((g) => `
          <button class="btn btn-ghost btn-sm btn-gym" data-gym="${g.id}" ${g.id === gymId ? "disabled" : ""}>
            ${g.name} (${g.mult}× · ${g.cost.toLocaleString("de-DE")} €)
          </button>
        `).join("")}
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        ${Object.values(HAPPY_ITEMS).map((h) => `
          <button class="btn btn-gold btn-sm btn-happy-item" data-id="${h.id}">🍬 ${h.name} (+${h.happyGain} Happy · ${h.cost} €)</button>
        `).join("")}
      </div>
    </div>
  `;

  // 2. 5-Slot-Loadout, Munition & Arsenal-Shop
  html += `
    <div class="card">
      <h4>🔫 5-Slot-Loadout &amp; Munitions-Shop</h4>
      <div class="resource-chips">
        <span class="chip">Primär: <strong>${eq.primary ? WEAPONS_PRIMARY[eq.primary]?.name : "Keine"}</strong></span>
        <span class="chip">Melee: <strong>${eq.melee ? WEAPONS_MELEE[eq.melee]?.name : "Keine"}</strong></span>
        <span class="chip">Wurfwaffe: <strong>${eq.throwable ? WEAPONS_THROWABLE[eq.throwable]?.name : "Keine"}</strong></span>
        <span class="chip">Rüstung: <strong>${eq.body ? ARMOR_BODY[eq.body]?.name : "Keine"}</strong></span>
        <span class="chip">Helm: <strong>${eq.helmet ? ARMOR_HELMET[eq.helmet]?.name : "Keiner"}</strong></span>
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        ${Object.values(AMMO_TYPES).map((am) => `
          <button class="btn btn-ghost btn-sm btn-buy-ammo" data-id="${am.id}">+10× ${am.name} (${am.cost * 10} € · Vorrat: ${me.ammo?.[am.id] || 0})</button>
        `).join("")}
      </div>
      <div class="crime-grid" style="margin-top:0.75rem;">
        ${Object.values(WEAPONS_PRIMARY).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Primär (${w.ammoType})</span><span>Acc ${w.acc}%</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="primary" data-id="${w.id}">${w.cost.toLocaleString("de-DE")} €</button>
          </div>
        `).join("")}
        ${Object.values(WEAPONS_THROWABLE).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Wurfwaffe (${w.effect})</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="throwable" data-id="${w.id}">${w.cost.toLocaleString("de-DE")} €</button>
          </div>
        `).join("")}
        ${Object.values(WEAPONS_MELEE).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Melee</span><span>Acc ${w.acc}%</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="melee" data-id="${w.id}">${w.cost.toLocaleString("de-DE")} €</button>
          </div>
        `).join("")}
        ${Object.values(ARMOR_BODY).map((a) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${a.name}</strong><span class="badge">DEF ${a.def}</span></div>
            <div class="crime-meta"><span>Körper-Rüstung</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="body" data-id="${a.id}">${a.cost.toLocaleString("de-DE")} €</button>
          </div>
        `).join("")}
        ${Object.values(ARMOR_HELMET).map((a) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${a.name}</strong><span class="badge">DEF ${a.def}</span></div>
            <div class="crime-meta"><span>Helm</span></div>
            <button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="helmet" data-id="${a.id}">${a.cost.toLocaleString("de-DE")} €</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  // 3. Medizin & Drogen (Xanax +250 Energy, Ecstasy 2x Happy)
  html += `<div class="card"><h4>💊 Medizin &amp; Drogen (Xanax +250 Energy · Ecstasy 2× Happy)</h4><div class="crime-grid">`;
  for (const m of Object.values(MEDS)) {
    const owned = me.meds?.[m.id] || 0;
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${m.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>+${m.heal} HP</span>${m.addictionReduce ? `<span>-${m.addictionReduce}% Sucht</span>` : ""}</div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm btn-buy-med" data-id="${m.id}">Kaufen (${m.cost} €)</button>
          <button class="btn btn-primary btn-sm btn-use-med" data-id="${m.id}" ${owned < 1 ? "disabled" : ""}>Nutzen</button>
        </div>
      </div>
    `;
  }
  for (const d of Object.values(DRUGS)) {
    const owned = me.drugs?.[d.id] || 0;
    const extra = d.id === "xanax" ? "+250 Energy" : d.id === "ecstasy" ? "2× Happy" : `Gym ${d.gymBoost}×`;
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${d.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>${extra}</span><span>Sucht +${d.addiction}%</span><span>OD ${Math.round(d.odChance * 100)}%</span></div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm btn-buy-drug" data-id="${d.id}">Kaufen (${d.cost} €)</button>
          <button class="btn btn-danger btn-sm btn-use-drug" data-id="${d.id}" ${owned < 1 ? "disabled" : ""}>Nehmen</button>
        </div>
      </div>
    `;
  }
  html += `</div></div>`;

  // 4. Kopfgeld-Jäger-Board + PvP
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);
  const activeBounties = Object.values(players || {}).filter((p) => (p.bounty || 0) > 0);
  if (activeBounties.length > 0) {
    html += `<div class="card"><h4>🎯 Kopfgeld-Jäger-Board (Aktive Aufträge)</h4><div class="list-grid">`;
    for (const b of activeBounties) {
      html += `<div class="list-item"><span>🎯 <strong>${b.name}</strong></span><span class="badge">${b.bounty.toLocaleString("de-DE")} € Belohnung</span></div>`;
    }
    html += `</div></div>`;
  }

  html += `<div class="card"><h4>⚔️ PvP-Ziele, Spionage &amp; Hitman-Kopfgeld (-10 Energy pro Kampf)</h4><div class="list-grid">`;
  for (const target of others) {
    html += `
      <div class="list-item">
        <div>
          <strong>${target.name}</strong> (Lvl ${target.level || 1})
          ${isHospitalized(target) ? `<span class="badge">🏥 Krankenhaus</span>` : ""}
          ${target.bounty ? `<span class="badge">🎯 Kopfgeld: ${target.bounty.toLocaleString("de-DE")} €</span>` : ""}
        </div>
        <div class="btn-row">
          <button class="btn btn-danger btn-sm btn-attack" data-uid="${target.uid}" ${hosp || isHospitalized(target) || activeFight ? "disabled" : ""}>Kampf starten</button>
          <button class="btn btn-ghost btn-sm btn-spy" data-uid="${target.uid}">Spionieren (500 €)</button>
          <button class="btn btn-ghost btn-sm btn-bounty" data-uid="${target.uid}">+1.000 € Kopfgeld</button>
        </div>
      </div>
    `;
  }
  if (others.length === 0) html += `<p class="subtitle">Noch keine anderen Spieler in der Lobby.</p>`;
  html += `</div></div>`;

  container.innerHTML = html;

  container.querySelectorAll(".btn-train").forEach((b) => b.addEventListener("click", () => onTrainStat(b.dataset.stat)));
  container.querySelectorAll(".btn-gym").forEach((b) => b.addEventListener("click", () => onUnlockGym(b.dataset.gym)));
  container.querySelectorAll(".btn-happy-item").forEach((b) => b.addEventListener("click", () => onBuyHappyItem(b.dataset.id)));
  container.querySelectorAll(".btn-buy-ammo").forEach((b) => b.addEventListener("click", () => onBuyAmmo(b.dataset.id)));
  container.querySelectorAll(".btn-buy-eq").forEach((b) => b.addEventListener("click", () => onBuyEquip(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-buy-med").forEach((b) => b.addEventListener("click", () => onBuyMed(b.dataset.id)));
  container.querySelectorAll(".btn-use-med").forEach((b) => b.addEventListener("click", () => onUseMed(b.dataset.id)));
  container.querySelectorAll(".btn-buy-drug").forEach((b) => b.addEventListener("click", () => onBuyDrug(b.dataset.id)));
  container.querySelectorAll(".btn-use-drug").forEach((b) => b.addEventListener("click", () => onUseDrug(b.dataset.id)));
  container.querySelectorAll(".btn-attack").forEach((b) => b.addEventListener("click", () => onStartFight(b.dataset.uid)));
  container.querySelectorAll(".btn-fight-move").forEach((b) => b.addEventListener("click", () => onFightMove(b.dataset.move)));
  container.querySelectorAll(".btn-finish-fight").forEach((b) => b.addEventListener("click", () => onFinishFight(b.dataset.outcome)));
  container.querySelectorAll(".btn-spy").forEach((b) => b.addEventListener("click", () => onSpy(b.dataset.uid)));
  container.querySelectorAll(".btn-bounty").forEach((b) => b.addEventListener("click", () => onPlaceBounty(b.dataset.uid)));
}
