// Komplettes Gym-Overhaul (8 Gyms, Happy-Jump, Trainer), High-End Arsenal (+1..+5 Upgrades), Taktischer Rundenkampf & NPC-Bosse
import {
  WEAPONS_PRIMARY,
  WEAPONS_MELEE,
  WEAPONS_THROWABLE,
  ARMOR_BODY,
  ARMOR_HELMET,
  AMMO_TYPES,
  WEAPON_MODS,
  MEDS,
  DRUGS,
  HAPPY_ITEMS
} from "../data/catalog.js?v=24";
import { renderLevelProgressBar } from "./crimes.js?v=30";

export const GYMS = [
  { id: "backyard", name: "Hinterhof-Gym", cost: 0, mult: 1.0, trainCost: 50 },
  { id: "boxing", name: "Boxclub", cost: 2500, mult: 1.5, trainCost: 180 },
  { id: "palace", name: "Fitness-Palast", cost: 18000, mult: 2.2, trainCost: 500 },
  { id: "dojo", name: "Elite-Dojo", cost: 85000, mult: 3.1, trainCost: 1400 },
  { id: "military", name: "Militär-Camp", cost: 350000, mult: 4.2, trainCost: 3500 },
  { id: "cyberlab", name: "Cyber-Labor", cost: 1200000, mult: 5.5, trainCost: 9000 },
  { id: "titan", name: "Titan-Bunker", cost: 3500000, mult: 6.8, trainCost: 22000 },
  { id: "orbit", name: "Orbit-Arena", cost: 10000000, mult: 8.5, trainCost: 55000 }
];

export const NPC_BOSSES = [
  { id: "npc_thug", name: "Straßen-Schläger", level: 2, power: 95, hp: 90, reward: 1200, xp: 35 },
  { id: "npc_enforcer", name: "Kartell-Vollstrecker", level: 6, power: 240, hp: 140, reward: 6500, xp: 80 },
  { id: "npc_merc", name: "Cyber-Söldner", level: 12, power: 620, hp: 220, reward: 32000, xp: 180 },
  { id: "npc_don", name: "Syndikat-Pate (Boss)", level: 20, power: 1600, hp: 360, reward: 185000, xp: 420 }
];

export const DRUG_COOLDOWN_MS = 12 * 60 * 1000;

export function isHospitalized(player) {
  return Boolean(player?.hospitalUntil && player.hospitalUntil > Date.now());
}

export function getHospitalRemainingSec(player) {
  if (!player?.hospitalUntil) return 0;
  return Math.max(0, Math.ceil((player.hospitalUntil - Date.now()) / 1000));
}

export function getDrugCooldownSec(player) {
  if (!player?.drugCooldownUntil) return 0;
  return Math.max(0, Math.ceil((player.drugCooldownUntil - Date.now()) / 1000));
}

export function getHappyBonusMult(player) {
  const happy = Math.max(0, player?.happy ?? 150);
  // Bis zu +150% Boost bei 5.000+ Happy
  return 1 + Math.min(1.5, happy / 3500);
}

export function calcBattlePower(p) {
  const s = p.stats || { str: 10, def: 10, spd: 10, dex: 10 };
  const eq = p.loadout || {};
  const upgLv = p.weaponUpgrades?.primary || 0;
  const primDmg = (eq.primary ? (WEAPONS_PRIMARY[eq.primary]?.dmg || 0) : 0) * (1 + upgLv * 0.12);
  const meleeDmg = eq.melee ? (WEAPONS_MELEE[eq.melee]?.dmg || 0) : 0;
  const bodyDef = eq.body ? (ARMOR_BODY[eq.body]?.def || 0) : 0;
  const helmDef = eq.helmet ? (ARMOR_HELMET[eq.helmet]?.def || 0) : 0;
  const jobDefBonus = p.job === "bouncer" ? 1.15 : 1.0;
  const addictionPenalty = (p.addiction || 0) >= 25 ? 0.8 : 1.0;

  return Math.round(
    ((s.str + primDmg * 2.2 + meleeDmg * 1.4) * 1.1 +
      (s.def + bodyDef * 2 + helmDef * 1.5) * jobDefBonus +
      s.spd * 0.9 +
      s.dex * 0.85) *
      addictionPenalty
  );
}

let activeFight = null;
export function getActiveFight() {
  return activeFight;
}
export function startTurnFight(me, target) {
  activeFight = {
    targetUid: target.uid || target.id,
    targetName: target.name,
    isNpc: Boolean(target.isNpc),
    npcReward: target.reward || 0,
    npcXp: target.xp || 0,
    npcPower: target.power || 0,
    myHp: me.hp ?? 100,
    enemyHp: target.hp ?? 100,
    enemyMaxHp: target.hp ?? 100,
    enemyStunned: false,
    myEvade: false,
    enemyArmorBroken: false,
    adrenalineUsed: false,
    won: false,
    log: [`⚔️ Rundenkampf gegen ${target.name} gestartet!`]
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
  onHireTrainer,
  onBuyUseHappy,
  onUpgradeWeapon,
  onBuyEquip,
  onBuyAmmo,
  onBuyMod,
  onUseMed,
  onBuyMed,
  onUseDrug,
  onBuyDrug,
  onStartFight,
  onFightNpcBoss,
  onFightMove,
  onFinishFight,
  onRevivePlayer,
  onSpy,
  onPlaceBounty,
  onJoinArena,
  onClaimArenaPrize,
  onPlaceHitman
}) {
  const hosp = isHospitalized(me);
  const hospSec = getHospitalRemainingSec(me);
  const drugCdSec = getDrugCooldownSec(me);
  const s = me.stats || { str: 10, def: 10, spd: 10, dex: 10 };
  const gymId = me.gym || "backyard";
  const currentGym = GYMS.find((g) => g.id === gymId) || GYMS[0];
  const eq = me.loadout || {};
  const canRevive = me.job === "doctor" || (me.courses || []).includes("edu_bio");
  const addiction = me.addiction || 0;
  const happy = Math.round(me.happy ?? 150);
  const happyMult = getHappyBonusMult(me);
  const primUpg = me.weaponUpgrades?.primary || 0;

  let html = renderLevelProgressBar(me, "Kampf & Training");

  if (hosp) {
    html += `
      <div class="card jail-banner">
        <h3>🏥 Du liegst im Krankenhaus! (${hospSec}s verbleibend)</h3>
        <p>Nutze Medizin-Items im Krankenhaus-Menü, warte ab oder lass dich wiederbeleben.</p>
      </div>
    `;
  }

  if (activeFight) {
    const primAcc = eq.primary ? (WEAPONS_PRIMARY[eq.primary]?.acc || 70) : 70;
    const hitChance = Math.min(97, Math.max(45, Math.round(primAcc + (s.spd - 10) * 0.2)));
    html += `
      <div class="combat-arena">
        <div class="crime-top">
          <h4>⚔️ Rundenkampf vs. ${activeFight.targetName}</h4>
          <span class="badge">Du: ${activeFight.myHp} HP · Gegner: ${activeFight.enemyHp}/${activeFight.enemyMaxHp} HP · Trefferchance: ${hitChance}%</span>
        </div>
        <div class="combat-log">${activeFight.log.map((l) => `<div>${l}</div>`).join("")}</div>
        ${activeFight.won
          ? activeFight.isNpc
            ? `
              <div class="btn-row">
                <button class="btn btn-gold btn-sm btn-finish-fight" data-outcome="npc_claim">💰 Sieg-Beute einsammeln (+${activeFight.npcReward.toLocaleString("de-DE")} €)</button>
              </div>
            `
            : `
              <div class="btn-row">
                <button class="btn btn-gold btn-sm btn-finish-fight" data-outcome="mug">💰 Ausrauben (bis 50% Bargeld)</button>
                <button class="btn btn-danger btn-sm btn-finish-fight" data-outcome="hosp">🏥 Krankenhaus (5 Min.)</button>
                <button class="btn btn-primary btn-sm btn-finish-fight" data-outcome="raid">🏠 Haus-Einbruch (Plündern)</button>
                <button class="btn btn-ghost btn-sm btn-finish-fight" data-outcome="leave">👋 Liegen lassen (+Bonus XP)</button>
              </div>
            `
          : `
            <div class="btn-row">
              <button class="btn btn-primary btn-sm btn-fight-move" data-move="primary" ${!eq.primary ? "disabled" : ""}>🔫 Primärwaffe (${eq.primary ? WEAPONS_PRIMARY[eq.primary]?.name : "Keine"})</button>
              <button class="btn btn-ghost btn-sm btn-fight-move" data-move="secondary">🔫 Backup-Pistole</button>
              <button class="btn btn-ghost btn-sm btn-fight-move" data-move="melee">🔪 Nahkampf (${eq.melee ? WEAPONS_MELEE[eq.melee]?.name : "Fäuste"})</button>
              <button class="btn btn-danger btn-sm btn-fight-move" data-move="throwable" ${!eq.throwable ? "disabled" : ""}>💣 Granate (${eq.throwable ? WEAPONS_THROWABLE[eq.throwable]?.name : "Keine"})</button>
              <button class="btn btn-gold btn-sm btn-fight-move" data-move="adrenaline" ${activeFight.adrenalineUsed ? "disabled" : ""}>💉 Adrenalin (+35 HP)</button>
              <button class="btn btn-ghost btn-sm btn-fight-move" data-move="flee">🏃 Fliehen</button>
            </div>
          `}
      </div>
    `;
  }

  // 1. Gym-Overhaul (8 Gyms, Happy Jump, Personal Trainer, Formel-Erklärung)
  html += `
    <div class="card">
      <div class="card-head">
        <h4>💪 Gym &amp; Training (${currentGym.name} · ${currentGym.mult}×)</h4>
        <div class="btn-row">
          <span class="badge" style="color:#f5c451">😊 Happy: ${happy.toLocaleString("de-DE")} (${happyMult.toFixed(2)}× Boost)</span>
          ${me.hasPersonalTrainer ? `<span class="badge" style="color:#4ade80">🏋️ Personal-Trainer (+35%)</span>` : ""}
          ${addiction >= 25 ? `<span class="badge" style="color:#ef4444;">⚠️ Sucht-Debuff -20%!</span>` : ""}
        </div>
      </div>

      <div class="how-to-box" style="margin-top:8px">
        <strong>ℹ️ So funktioniert das Training:</strong>
        <span><b>Strength</b> = mehr Schaden · <b>Defense</b> = weniger Gegnerschaden · <b>Speed</b> = höhere Trefferchance · <b>Dexterity</b> = öfter Ausweichen. Pushe vor dem Training dein <b>Happy</b> (Süßigkeiten/Drogen) für bis zu <b>+150% Bonus-Zuwachs</b>!</span>
      </div>

      <div class="resource-chips">
        <span class="chip">HP: <strong>${me.hp ?? 100}/100</strong></span>
        <span class="chip">Strength: <strong>${Math.round(s.str)}</strong></span>
        <span class="chip">Defense: <strong>${Math.round(s.def)}</strong></span>
        <span class="chip">Speed: <strong>${Math.round(s.spd)}</strong></span>
        <span class="chip">Dexterity: <strong>${Math.round(s.dex)}</strong></span>
        <span class="chip">Kampfkraft: <strong>${calcBattlePower(me)}</strong></span>
      </div>

      <div class="btn-row" style="margin-top:0.75rem;">
        <button class="btn btn-primary btn-sm btn-train" data-stat="str">💪 Strength (-5 En · ${currentGym.trainCost.toLocaleString("de-DE")} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="def">🛡️ Defense (-5 En · ${currentGym.trainCost.toLocaleString("de-DE")} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="spd">⚡ Speed (-5 En · ${currentGym.trainCost.toLocaleString("de-DE")} €)</button>
        <button class="btn btn-primary btn-sm btn-train" data-stat="dex">🌀 Dexterity (-5 En · ${currentGym.trainCost.toLocaleString("de-DE")} €)</button>
        ${!me.hasPersonalTrainer ? `<button class="btn btn-gold btn-sm" id="btn-hire-trainer">🏋️ Personal-Trainer einstellen (25.000 € · +35% Gains)</button>` : ""}
      </div>

      <h5 style="margin:12px 0 6px;color:#cbd5e1">😊 Happy-Jump Items (sofort für mehr Gym-Gains nutzen):</h5>
      <div class="btn-row">
        ${Object.values(HAPPY_ITEMS).map((h) => `
          <button class="btn btn-ghost btn-sm btn-buy-happy" data-id="${h.id}">🍬 ${h.name} (+${h.happy} Happy · ${h.cost.toLocaleString("de-DE")} €)</button>
        `).join("")}
      </div>

      <h5 style="margin:12px 0 6px;color:#cbd5e1">🏟️ 8 Gym-Stufen freischalten:</h5>
      <div class="btn-row">
        ${GYMS.map((g) => `<button class="btn btn-ghost btn-sm btn-gym" data-gym="${g.id}" ${g.id === gymId ? "disabled" : ""}>${g.name} (${g.mult}× · ${g.cost.toLocaleString("de-DE")} €)</button>`).join("")}
      </div>
    </div>
  `;

  // 2. 5-Slot-Loadout, Waffen-Upgrades (+1..+5), Munition & Mods
  const upgCost = (primUpg + 1) * 25000;
  const STARTER_GEAR_IDS = new Set(["pistol", "knuckles", "knife", "leather", "moto", "flashbang", "smoke"]);
  const renderGearBtn = (slot, id, cost) => {
    if (STARTER_GEAR_IDS.has(id)) {
      return `<button class="btn btn-ghost btn-sm btn-buy-eq" data-slot="${slot}" data-id="${id}">Starter kaufen (${cost.toLocaleString("de-DE")} €)</button>`;
    }
    return `<span class="badge" style="color:#f5c451;margin-top:4px">🏭 Spieler-Wirtschaft (Werkbank / Marktplatz)</span>`;
  };
  html += `
    <div class="card">
      <div class="card-head">
        <h4>🔫 Arsenal, Munition &amp; Waffen-Upgrades</h4>
        <span class="badge">Primär-Upgrade: +${primUpg}/5 (+${primUpg * 12}% DMG)</span>
      </div>
      <div class="how-to-box" style="margin:8px 0">
        <strong>ℹ️ Spieler-basierte Wirtschaft:</strong>
        <span>Beim NPC gibt es <b>nur Starter-Ausrüstung</b>! Alle besseren Waffen &amp; Rüstungen müssen von <b>Spielern gecraftet</b> (Werkbank) oder auf dem <b>Spieler-Marktplatz / Auktionshaus</b> gehandelt werden.</span>
      </div>
      <div class="resource-chips">
        <span class="chip">Primär: <strong>${eq.primary ? WEAPONS_PRIMARY[eq.primary]?.name : "Keine"}</strong> ${primUpg > 0 ? `(+${primUpg})` : ""}</span>
        <span class="chip">Melee: <strong>${eq.melee ? WEAPONS_MELEE[eq.melee]?.name : "Keine"}</strong></span>
        <span class="chip">Granate: <strong>${eq.throwable ? WEAPONS_THROWABLE[eq.throwable]?.name : "Keine"}</strong></span>
        <span class="chip">Rüstung: <strong>${eq.body ? ARMOR_BODY[eq.body]?.name : "Keine"}</strong></span>
        <span class="chip">Helm: <strong>${eq.helmet ? ARMOR_HELMET[eq.helmet]?.name : "Keiner"}</strong></span>
      </div>
      <div class="btn-row" style="margin-top:0.6rem;">
        ${eq.primary && primUpg < 5 ? `<button class="btn btn-gold btn-sm" id="btn-upgrade-primary">⬆️ Primärwaffe auf +${primUpg + 1} aufwerten (${upgCost.toLocaleString("de-DE")} €)</button>` : ""}
        ${Object.values(AMMO_TYPES).map((am) => `<button class="btn btn-ghost btn-sm btn-buy-ammo" data-id="${am.id}">+10× ${am.name} (${am.cost * 10} € · Vorrat: ${me.ammo?.[am.id] || 0})</button>`).join("")}
      </div>
      <div class="btn-row" style="margin-top:0.5rem;">
        ${Object.values(WEAPON_MODS).map((mod) => {
          const owned = Boolean(me.weaponMods?.[mod.id]);
          return `<button class="btn btn-gold btn-sm btn-buy-mod" data-id="${mod.id}" ${owned ? "disabled" : ""}>${owned ? `✅ ${mod.name}` : `🔧 ${mod.name} (+${mod.dmgBonus} DMG · ${mod.cost} €)`}</button>`;
        }).join("")}
      </div>
      <div class="crime-grid" style="margin-top:0.75rem;">
        ${Object.values(WEAPONS_PRIMARY).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Primär (${w.ammoType})</span><span>Acc ${w.acc}%</span></div>
            ${renderGearBtn("primary", w.id, w.cost)}
          </div>
        `).join("")}
        ${Object.values(WEAPONS_THROWABLE).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Effekt: ${w.effect}</span></div>
            ${renderGearBtn("throwable", w.id, w.cost)}
          </div>
        `).join("")}
        ${Object.values(WEAPONS_MELEE).map((w) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${w.name}</strong><span class="badge">DMG ${w.dmg}</span></div>
            <div class="crime-meta"><span>Melee</span><span>Acc ${w.acc}%</span></div>
            ${renderGearBtn("melee", w.id, w.cost)}
          </div>
        `).join("")}
        ${Object.values(ARMOR_BODY).map((a) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${a.name}</strong><span class="badge">DEF ${a.def}</span></div>
            ${renderGearBtn("body", a.id, a.cost)}
          </div>
        `).join("")}
        ${Object.values(ARMOR_HELMET).map((a) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${a.name}</strong><span class="badge">DEF ${a.def}</span></div>
            ${renderGearBtn("helmet", a.id, a.cost)}
          </div>
        `).join("")}
      </div>
    </div>
  `;

  // 3. Medizin & Drogen
  html += `<div class="card"><h4>💊 Medizin &amp; Drogen ${drugCdSec > 0 ? `<span class="badge">⏳ Drogen-Cooldown: ${Math.ceil(drugCdSec / 60)}m</span>` : ""}</h4><div class="crime-grid">`;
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
    const extra = d.id === "xanax" ? `+250 En & +${d.happyGain} Happy` : `Gym ${d.gymBoost}× & +${d.happyGain} Happy`;
    html += `
      <div class="crime-item">
        <div class="crime-top"><strong>${d.name}</strong><span class="badge">${owned}×</span></div>
        <div class="crime-meta"><span>${extra}</span><span>Sucht +${d.addiction}%</span><span>OD ${Math.round(d.odChance * 100)}%</span></div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm btn-buy-drug" data-id="${d.id}">Kaufen (${d.cost} €)</button>
          <button class="btn btn-danger btn-sm btn-use-drug" data-id="${d.id}" ${owned < 1 || drugCdSec > 0 ? "disabled" : ""}>${drugCdSec > 0 ? "Cooldown" : "Nehmen"}</button>
        </div>
      </div>
    `;
  }
  html += `</div></div>`;

  // 4. Arena-Liga + Kopfgeld-Board + Hitman-Verträge + NPC-Bosse + PvP-Ziele
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);
  const arenaPool = Math.max(10000, Number(localStorage.getItem("cc_arena_pool") || 10000));
  const arenaRanked = Object.values(players || {}).filter((p) => p.inArena).sort((a, b) => (b.arenaPoints || 0) - (a.arenaPoints || 0));
  const myArenaPts = me.arenaPoints || 0;

  html += `
    <div class="card" style="border-color:rgba(245,196,81,0.4)">
      <div class="card-head">
        <h4>🏆 Klassen-Turnier &amp; Arena-Liga</h4>
        <span class="badge" style="color:#f5c451">Preispool: ${arenaPool.toLocaleString("de-DE")} €</span>
      </div>
      <p class="subtitle" style="margin-bottom:8px">Melde dich für 1.000 € an! Jeder PvP-Sieg bringt <strong>+15 Arena-Punkte</strong>. Ab 100 Punkten kannst du den Preispool abräumen!</p>
      <div class="btn-row" style="margin-bottom:8px">
        ${!me.inArena
          ? `<button class="btn btn-gold btn-sm" id="btn-join-arena">🎫 Turnier-Anmeldung (1.000 €)</button>`
          : `<span class="badge" style="color:#4ade80">✓ Angemeldet · Deine Punkte: ${myArenaPts}/100</span>`}
        ${me.inArena && myArenaPts >= 100 ? `<button class="btn btn-primary btn-sm" id="btn-claim-arena">🏆 Liga-Preispool abholen (${arenaPool.toLocaleString("de-DE")} €)</button>` : ""}
      </div>
      ${arenaRanked.length ? `<div class="resource-chips">${arenaRanked.slice(0, 5).map((p, i) => `<span class="chip">#${i + 1} ${p.name}: <strong>${p.arenaPoints || 0} Pkt</strong></span>`).join("")}</div>` : ""}
    </div>
  `;

  const activeBounties = Object.values(players || {}).filter((p) => (p.bounty || 0) > 0 && p.uid !== me.uid);
  if (activeBounties.length > 0) {
    html += `<div class="card"><h4>🎯 Kopfgeld-Jäger-Board (${activeBounties.length} aktiv)</h4><div class="list-grid">`;
    for (const b of activeBounties) {
      const bHosp = isHospitalized(b);
      html += `
        <div class="list-item">
          <div>
            🎯 <strong>${b.name}</strong> (Lvl ${b.level || 1} · Kraft ${calcBattlePower(b)})
            ${bHosp ? `<span class="badge">🏥 ${getHospitalRemainingSec(b)}s</span>` : ""}
          </div>
          <div class="btn-row">
            <span class="badge" style="color:#f5c451">${b.bounty.toLocaleString("de-DE")} € Kopfgeld</span>
            <button class="btn btn-danger btn-sm btn-attack" data-uid="${b.uid}" ${hosp || bHosp || activeFight ? "disabled" : ""}>⚔️ Jagen (-10 En)</button>
          </div>
        </div>
      `;
    }
    html += `</div></div>`;
  }

  const activeHitman = Object.values(players || {}).filter((p) => (p.hitmanBounty || 0) > 0 && p.uid !== me.uid);
  if (activeHitman.length > 0) {
    html += `<div class="card" style="border-color:rgba(168,85,247,0.45)"><h4>🕵️ Geheime Hitman-Verträge (Ziel ins Krankenhaus schicken!)</h4><div class="list-grid">`;
    for (const h of activeHitman) {
      const hHosp = isHospitalized(h);
      html += `
        <div class="list-item">
          <div>🕵️ <strong>${h.name}</strong> — <span class="muted">Auftrag: Krankenhaus</span></div>
          <div class="btn-row">
            <span class="badge" style="color:#a855f7">${h.hitmanBounty.toLocaleString("de-DE")} € Vertrag</span>
            <button class="btn btn-danger btn-sm btn-attack" data-uid="${h.uid}" ${hosp || hHosp || activeFight ? "disabled" : ""}>🗡️ Ausführen (-10 En)</button>
          </div>
        </div>
      `;
    }
    html += `</div></div>`;
  }

  html += `
    <div class="card">
      <h4>👹 NPC-Unterwelt-Bosse (Immer verfügbar · -10 Energy · Chance auf 📦 Schwarze Kiste!)</h4>
      <div class="crime-grid" style="margin-top:8px">
        ${NPC_BOSSES.map((b) => `
          <div class="crime-item">
            <div class="crime-top"><strong>${b.name}</strong><span class="badge">Lvl ${b.level} · Kraft ${b.power}</span></div>
            <div class="crime-meta"><span>HP: ${b.hp}</span><span>Beute: ${b.reward.toLocaleString("de-DE")} €</span></div>
            <button class="btn btn-danger btn-sm btn-fight-npc" data-npc="${b.id}" ${hosp || activeFight ? "disabled" : ""}>⚔️ Boss angreifen (-10 En)</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  html += `<div class="card"><h4>⚔️ PvP-Ziele, Revive &amp; Kopfgeld (-10 Energy pro Kampf)</h4><div class="list-grid">`;
  for (const target of others) {
    const targetHosp = isHospitalized(target);
    html += `
      <div class="list-item">
        <div>
          <strong>${target.name}</strong> (Lvl ${target.level || 1} · Kraft ${calcBattlePower(target)})
          ${target.gangName ? `<span class="badge" style="color:${target.gangColor || "#f5c451"}">🏴‍☠️ ${target.gangName}</span>` : ""}
          ${targetHosp ? `<span class="badge">🏥 Krankenhaus (${getHospitalRemainingSec(target)}s)</span>` : ""}
          ${target.bounty ? `<span class="badge" style="color:#f5c451">🎯 ${target.bounty.toLocaleString("de-DE")} €</span>` : ""}
          ${target.hitmanBounty ? `<span class="badge" style="color:#a855f7">🕵️ ${target.hitmanBounty.toLocaleString("de-DE")} €</span>` : ""}
        </div>
        <div class="btn-row">
          <button class="btn btn-danger btn-sm btn-attack" data-uid="${target.uid}" ${hosp || targetHosp || activeFight ? "disabled" : ""}>Kampf starten</button>
          ${targetHosp && canRevive ? `<button class="btn btn-primary btn-sm btn-revive" data-uid="${target.uid}">🚑 Revive (-25 Energy)</button>` : ""}
          <button class="btn btn-ghost btn-sm btn-spy" data-uid="${target.uid}">Spionieren (500 €)</button>
          <button class="btn btn-ghost btn-sm btn-bounty" data-uid="${target.uid}" data-amt="5000">+5k € Kopfgeld</button>
          <button class="btn btn-ghost btn-sm btn-hitman" data-uid="${target.uid}">🕵️ Hitman (+15k €)</button>
        </div>
      </div>
    `;
  }
  if (others.length === 0) html += `<p class="subtitle">Noch keine anderen Spieler in der Lobby – nutze oben die NPC-Unterwelt-Bosse!</p>`;
  html += `</div></div>`;

  container.innerHTML = html;

  container.querySelectorAll(".btn-train").forEach((b) => b.addEventListener("click", () => onTrainStat(b.dataset.stat)));
  container.querySelectorAll(".btn-gym").forEach((b) => b.addEventListener("click", () => onUnlockGym(b.dataset.gym)));
  container.querySelector("#btn-hire-trainer")?.addEventListener("click", () => onHireTrainer && onHireTrainer());
  container.querySelectorAll(".btn-buy-happy").forEach((b) => b.addEventListener("click", () => onBuyUseHappy && onBuyUseHappy(b.dataset.id)));
  container.querySelector("#btn-upgrade-primary")?.addEventListener("click", () => onUpgradeWeapon && onUpgradeWeapon());
  container.querySelectorAll(".btn-buy-ammo").forEach((b) => b.addEventListener("click", () => onBuyAmmo(b.dataset.id)));
  container.querySelectorAll(".btn-buy-mod").forEach((b) => b.addEventListener("click", () => onBuyMod(b.dataset.id)));
  container.querySelectorAll(".btn-buy-eq").forEach((b) => b.addEventListener("click", () => onBuyEquip(b.dataset.slot, b.dataset.id)));
  container.querySelectorAll(".btn-buy-med").forEach((b) => b.addEventListener("click", () => onBuyMed(b.dataset.id)));
  container.querySelectorAll(".btn-use-med").forEach((b) => b.addEventListener("click", () => onUseMed(b.dataset.id)));
  container.querySelectorAll(".btn-buy-drug").forEach((b) => b.addEventListener("click", () => onBuyDrug(b.dataset.id)));
  container.querySelectorAll(".btn-use-drug").forEach((b) => b.addEventListener("click", () => onUseDrug(b.dataset.id)));
  container.querySelectorAll(".btn-attack").forEach((b) => b.addEventListener("click", () => onStartFight(b.dataset.uid)));
  container.querySelectorAll(".btn-fight-npc").forEach((b) => b.addEventListener("click", () => onFightNpcBoss && onFightNpcBoss(b.dataset.npc)));
  container.querySelectorAll(".btn-fight-move").forEach((b) => b.addEventListener("click", () => onFightMove(b.dataset.move)));
  container.querySelectorAll(".btn-finish-fight").forEach((b) => b.addEventListener("click", () => onFinishFight(b.dataset.outcome)));
  container.querySelectorAll(".btn-revive").forEach((b) => b.addEventListener("click", () => onRevivePlayer(b.dataset.uid)));
  container.querySelectorAll(".btn-spy").forEach((b) => b.addEventListener("click", () => onSpy(b.dataset.uid)));
  container.querySelectorAll(".btn-bounty").forEach((b) => b.addEventListener("click", () => onPlaceBounty(b.dataset.uid, Number(b.dataset.amt || 10000))));
  container.querySelector("#btn-join-arena")?.addEventListener("click", () => onJoinArena && onJoinArena());
  container.querySelector("#btn-claim-arena")?.addEventListener("click", () => onClaimArenaPrize && onClaimArenaPrize());
  container.querySelectorAll(".btn-hitman").forEach((b) => b.addEventListener("click", () => onPlaceHitman && onPlaceHitman(b.dataset.uid, 15000)));
}
