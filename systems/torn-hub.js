// Zentraler Hub für alle 16 Torn-Imperium-Systeme
import { updatePlayer, addEvent, resetDemoState, createMarketListing } from "../firebase-service.js";
import { RESOURCES, INTERMEDIATES, SUPPLIERS, TOOLS, LOOT_ITEMS, MINING_RIGS, WEAPONS_PRIMARY, WEAPONS_MELEE, WEAPONS_THROWABLE, ARMOR_BODY, ARMOR_HELMET, AMMO_TYPES, WEAPON_MODS, WEAPON_RARITIES, MEDS, DRUGS, HAPPY_ITEMS, COUNTRIES } from "../data/catalog.js?v=40";
import { renderCrimesView, resolveCrimeExecution, getBailCost, calcLevelFromXp, getCrimeMinigameMode, isJailed, getJailRemainingSec } from "./crimes.js?v=42";
import { renderEconomyView, resolveGather, canAffordRecipe, consumeRecipe, getCraftReqLevel, MATERIAL_CRAFTABLES } from "./economy.js?v=38";
import { renderCombatView, GYMS, NPC_BOSSES, DRUG_COOLDOWN_MS, calcBattlePower, getHappyBonusMult, startTurnFight, getActiveFight, clearTurnFight, isHospitalized, getHospitalRemainingSec } from "./combat.js?v=38";
import { renderTravelView, TRAVEL_COUNTRIES, COUNTRY_REQ_LEVEL } from "./travel.js?v=30";
import { renderJobsView, JOBS, COURSES } from "./jobs.js";
import { renderFactionsAndEmpireView, HOUSING_TIERS, HOUSE_ROOMS, DRUG_RECIPES, COMPANIES, getHouseMaxEnergy } from "./factions.js?v=41";
import { renderMissionsView, MISSIONS, DUKE_DAILY_CONTRACTS, CREDIT_SHOP } from "./missions.js?v=41";
import { renderCasinoView, resolveCasinoGame, DEFAULT_CASINO_MAX_BET, getCasinoJackpot, addCasinoJackpot, resetCasinoJackpot } from "./casino.js?v=45";
import { renderSocialView } from "./social.js?v=41";
import { renderAdminView } from "./admin.js?v=46";
import { openSkillChallenge } from "./skill-challenge.js?v=30";
import { renderTutorialBanner } from "./tutorial.js?v=39";
import { renderCityMapView, conquerDistrictForGang, sabotageDistrict, forceTakeoverDistrict, fortifyDistrict, getTerritoryOwner, getGangOwnedDistricts, respawnMapLootSpot, MAP_DISTRICTS, resetAllTerritories } from "./city-map.js?v=34";
import { playSound, toggleSound, isSoundEnabled } from "./sound.js";
import { renderExtrasView, COOP_ROLES, getCoopLobby, saveCoopLobby } from "./extras.js?v=36";
import { renderSkillsView, addSkillXp, getSkillLevel } from "./skills.js";
import { renderNpcShopAndInventoryView, BOOSTERS, NPC_BASIC_GEAR, NPC_STARTER_TOOLS, HOURLY_LIMIT, BOOSTER_COOLDOWN_MS, getHourlyShopCount, getBoosterCooldownSec } from "./npc-shop.js?v=44";
import { renderCityCompleteView, PROPERTY_STAFF } from "./city-complete.js";
import { renderCraftingTableView } from "./crafting.js?v=31";
import { renderPlantationView, PLANT_STRAINS, getPotProgress, getQualityLabel, getWaterCooldownSec, MAX_WATER_PER_POT, stopPlantationTimer } from "./plantation.js?v=24";
import { renderProfileView } from "./profile.js?v=35";

export function maybeTriggerHeatRaid(me, nextHeat, curCash) {
  if (nextHeat < 80) return { raided: false, heat: nextHeat };
  const chance = nextHeat >= 100 ? 1.0 : 0.45;
  if (Math.random() >= chance) return { raided: false, heat: nextHeat };
  const lostCash = Math.round((curCash || 0) * 0.35);
  return {
    raided: true,
    heat: 25,
    lostCash,
    cash: Math.max(0, (curCash || 0) - lostCash),
    jailUntil: Date.now() + 90000
  };
}

export function hasGangPerk(me, districtId) {
  if (!me?.gangName) return false;
  return getGangOwnedDistricts(me.gangName).some((d) => d.id === districtId);
}

const CITY_EVENTS = [
  { id: "gym_hour", icon: "🏋️", title: "Gym-Happy-Hour", desc: "+35% Trainings-Gains im Gym!" },
  { id: "drug_boom", icon: "🌿", title: "Drogen-Boom", desc: "Hohe Nachfrage in den Bezirken!" },
  { id: "razzia", icon: "🚔", title: "Polizei-Razzia", desc: "Erhöhte Wachsamkeit — passe auf dein Heat auf!" },
  { id: "craft_fever", icon: "🏭", title: "Wirtschafts-Boom", desc: "Beste Zeit für Marktplatz & Werkbank!" }
];

export function getActiveCityEvent() {
  const slot = Math.floor(Date.now() / (10 * 60 * 1000)) % CITY_EVENTS.length;
  return CITY_EVENTS[slot];
}

let activeSub = "map";
let casinoMaxBet = DEFAULT_CASINO_MAX_BET;
let lastRenderSig = "";

const HOW_TO_TEXT = {
  map: "Tippe auf einen Stadtbezirk auf der Karte oder nutze das linke Menü, um zwischen allen Bereichen zu wechseln. Dein Browser speichert deinen Fortschritt automatisch.",
  economy: "Sammle 12 Rohstoffe kostenlos, kaufe automatische Lieferanten, stelle Zwischenprodukte & Crime-Tools her, schürfe Krypto-Coins oder verkaufe Diebesgut beim Hehler.",
  combat: "Trainiere Strength, Defense, Speed & Dexterity im Gym (kostet 5 Energy pro Training), rüste 5 Waffen-/Rüstungs-Slots aus, heile dich mit Medizin oder greife Mitschüler an.",
  travel: "Fliege in 6 Länder, kaufe günstige Spezialwaren und schmuggle sie am Zoll vorbei. Höheres Zoll-Risiko bringt höhere Gewinne!",
  jobs: "Nimm einen legalen Beruf an, arbeite Schichten für sicheres Gehalt & Beförderungen und schließe Kurse für dauerhafte Boni ab.",
  racing: "Kaufe ein Auto, tune Motor, Turbo, Reifen & Nitro und fahre Untergrund-Rennen gegen NPCs oder Mitschüler um Preisgeld.",
  factions: "Tritt einem Kartell bei, erobere Stadtviertel, schütze dein Geld im Immobilien-Tresor (Vault) und gründe Firmen (Level 1–5) für passives Einkommen.",
  missions: "Erfülle Missionen für Cash, XP und Merit-Punkte. Investiere Merits in dauerhafte Perks wie mehr Crime-Cash oder Bankzinsen.",
  casino: "Spiele Würfel, Roulette, Blackjack, Slots oder Quick-Crash. Alle Einsätze sind gedeckelt, damit die Wirtschaft fair bleibt.",
  extras: "Hole dir deinen täglichen Login-Streak ab, starte Co-op-Heists mit der Klasse, biete bei der Schwarzmarkt-Auktion und lies die Neon-City Times.",
  social: "Chatte live mit der ganzen Klasse oder sende anderen Spielern direkt Geld.",
  admin: "Verwalte Casino-Limits, vergib Boni oder setze die Demo-Season zurück."
};

function spendMoney(me, amount) {
  const total = (me.cash || 0) + (me.bank || 0);
  if (total < amount) return null;
  let cash = me.cash || 0;
  let bank = me.bank || 0;
  if (cash >= amount) cash -= amount;
  else {
    bank -= amount - cash;
    cash = 0;
  }
  return { cash, bank };
}

function filterCardsByHeading(container, keywords) {
  if (!container || !keywords || keywords.length === 0) return;
  const cards = Array.from(container.children).filter((el) => el.classList && el.classList.contains("card"));
  cards.forEach((card) => {
    const head = card.querySelector("h2, h3, h4");
    const txt = (head?.textContent || "").toLowerCase();
    const keep = keywords.some((kw) => txt.includes(kw.toLowerCase()));
    if (!keep) card.style.display = "none";
  });
}

function showMainSection(sub) {
  const tabTorn = document.getElementById("tab-torn");
  const tabEco = document.getElementById("tab-economy");
  const tabStocks = document.getElementById("tab-stocks");
  [tabTorn, tabEco, tabStocks].forEach((el) => el?.classList.remove("active"));

  if (sub === "bank_market" || sub === "player_market" || sub === "blackmarket") {
    tabEco?.classList.add("active");
    const twoCol = tabEco?.querySelector(".two-col");
    if (twoCol) twoCol.style.display = (sub === "blackmarket" || sub === "player_market") ? "none" : "";
    window.__ccMarketMode = sub === "blackmarket" ? "blackmarket" : "normal";
    window.__ccRenderMarket?.();
  } else if (sub === "stocks_view") {
    tabStocks?.classList.add("active");
  } else {
    tabTorn?.classList.add("active");
  }
}

const FEATURE_GATES = {
  crafting: { minCrimes: 2, tag: "2 Crimes", msg: "Schließe zuerst 2 Verbrechen ab, um die Werkbank freizuschalten!" },
  player_market: { minCrimes: 2, tag: "2 Crimes", msg: "Schließe zuerst 2 Verbrechen ab, um den Spieler-Marktplatz freizuschalten!" },
  blackmarket: { minCrimes: 2, tag: "2 Crimes", msg: "Schließe zuerst 2 Verbrechen ab, um den Schwarzmarkt freizuschalten!" },
  arsenal: { minLvl: 2, tag: "Lvl 2", msg: "Ab Level 2 freigeschaltet! Begehe Verbrechen oder trainiere im Gym für XP." },
  pvp: { minLvl: 2, tag: "Lvl 2", msg: "Ab Level 2 freigeschaltet! Sammle XP durch Verbrechen und Training." },
  gangs: { minLvl: 2, tag: "Lvl 2", msg: "Ab Level 2 freigeschaltet! Erreiche Level 2, um einer Gang beizutreten." },
  trades: { minLvl: 2, tag: "Lvl 2", msg: "Spieler-Trades werden ab Level 2 freigeschaltet." },
  casino: { minLvl: 3, tag: "Lvl 3", msg: "Das Casino öffnet für dich ab Level 3!" },
  plantation: { minLvl: 3, tag: "Lvl 3", msg: "Die Plantage wird ab Level 3 freigeschaltet!" },
  jobs: { minLvl: 3, tag: "Lvl 3", msg: "Berufe werden ab Level 3 freigeschaltet!" },
  courses: { minLvl: 3, tag: "Lvl 3", msg: "Kurse werden ab Level 3 freigeschaltet!" },
  travel: { minLvl: 5, tag: "Lvl 5", msg: "Der Flughafen öffnet ab Level 5!" },
  companies: { minLvl: 5, tag: "Lvl 5", msg: "Eigene Firmen & Jobbörse werden ab Level 5 freigeschaltet!" },
  organized_crimes: { minLvl: 5, tag: "Lvl 5", msg: "Organized Crimes werden ab Level 5 freigeschaltet!" },
  stocks_view: { minLvl: 5, tag: "Lvl 5", msg: "Der Aktienmarkt öffnet ab Level 5!" },
  mega_heists: { minLvl: 7, tag: "Lvl 7", msg: "Mega-Heists werden erst ab Level 7 freigeschaltet!" },
  auction: { minLvl: 7, tag: "Lvl 7", msg: "Das Auktionshaus öffnet ab Level 7!" }
};

function getFeatureLockInfo(me, sub) {
  const gate = FEATURE_GATES[sub];
  if (!gate || !me) return null;
  const lvl = me.level || 1;
  const crimes = me.crimesDone || 0;
  if (gate.minLvl && lvl < gate.minLvl) return gate;
  if (gate.minCrimes && crimes < gate.minCrimes) return gate;
  return null;
}

function syncNavLocks(me) {
  const subnav = document.getElementById("torn-subnav");
  if (!subnav || !me) return;
  subnav.querySelectorAll(".torn-nav-btn").forEach((btn) => {
    const sub = btn.dataset.sub;
    const lock = getFeatureLockInfo(me, sub);
    btn.classList.toggle("is-locked", Boolean(lock));
    const oldTag = btn.querySelector(".nav-lock-tag");
    if (oldTag) oldTag.remove();
    if (lock) {
      const span = document.createElement("span");
      span.className = "nav-lock-tag";
      span.textContent = lock.tag;
      btn.appendChild(span);
    }
  });
}

export function initTornHub({ getState, showToast }) {
  const subnav = document.getElementById("torn-subnav");
  const soundBtn = document.getElementById("btn-sound-toggle");
  if (soundBtn) {
    soundBtn.textContent = isSoundEnabled() ? "🔊 Sound: AN" : "🔇 Sound: AUS";
    soundBtn.addEventListener("click", () => {
      const on = toggleSound();
      soundBtn.textContent = on ? "🔊 Sound: AN" : "🔇 Sound: AUS";
    });
  }

  if (subnav) {
    subnav.querySelectorAll(".torn-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const st = getState();
        const me = st.players?.[st.uid];
        const lock = getFeatureLockInfo(me, btn.dataset.sub);
        if (lock) {
          playSound("fail");
          showToast(`🔒 ${lock.msg}`, "warn");
          return;
        }
        playSound("click");
        activeSub = btn.dataset.sub;
        subnav.querySelectorAll(".torn-nav-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        showMainSection(activeSub);
        renderTornHub({ getState, showToast, force: true });
      });
    });
  }
}

export function renderTornHub({ getState, showToast, force = false }) {
  const container = document.getElementById("torn-view-container");
  if (!container) return;
  const st = getState();
  const me = st.players[st.uid];
  if (!me) return;

  syncNavLocks(me);

  const tutEl = document.getElementById("tutorial-banner");
  if (tutEl) {
    renderTutorialBanner({
      container: tutEl,
      me,
      onClaimTutorial: async () => {
        const newXp = (me.xp || 0) + 50;
        await updatePlayer(me.uid, { tutorialDone: true, cash: (me.cash || 0) + 500, xp: newXp, level: Math.max(me.level || 1, calcLevelFromXp(newXp)) });
        showToast("Leitfaden abgeschlossen! +500 € & +50 XP erhalten!", "ok");
      }
    });
  }

  if (activeSub === "bank_market" || activeSub === "player_market" || activeSub === "blackmarket" || activeSub === "stocks_view") {
    return;
  }

  // Verhindere unnötiges Neu-Rendern während Input-Fokus oder unverändertem State
  if (!force) {
    const activeEl = document.activeElement;
    if (activeEl && container.contains(activeEl) && (activeEl.tagName === "INPUT" || activeEl.tagName === "SELECT")) {
      return;
    }
    const sig = JSON.stringify({
      activeSub,
      cash: Math.round(me.cash || 0),
      bank: Math.round(me.bank || 0),
      dirtyCash: Math.round(me.dirtyCash || 0),
      level: me.level,
      xp: me.xp,
      nerve: me.nerve,
      energy: me.energy,
      hp: me.hp,
      jailUntil: me.jailUntil,
      hospitalUntil: me.hospitalUntil,
      inv: me.inventory,
      res: me.resources,
      inter: me.intermediates,
      loot: me.loot,
      stats: me.stats,
      gym: me.gym,
      loadout: me.loadout,
      ownedGear: me.ownedGear,
      meds: me.meds,
      drugs: me.drugs,
      job: me.job,
      car: me.car,
      faction: me.faction,
      gangName: me.gangName,
      housing: me.housing,
      companies: me.companies,
      missions: me.claimedMissions,
      merits: me.meritPoints,
      rpgSkills: me.rpgSkills,
      boosters: me.boosters,
      shopBought: me.shopBought,
      boosterCooldownUntil: me.boosterCooldownUntil,
      bloodCooldownUntil: me.bloodCooldownUntil,
      raceCooldownUntil: me.raceCooldownUntil,
      lottoCooldownUntil: me.lottoCooldownUntil,
      ocCooldownUntil: me.ocCooldownUntil,
      districtTaxCooldownUntil: me.districtTaxCooldownUntil,
      mapLootCooldownUntil: me.mapLootCooldownUntil,
      gangBank: me.gangBank,
      gangUpgrades: me.gangUpgrades,
      bankInvest: me.bankInvest,
      staff: me.staff,
      plantationPots: me.plantationPots,
      addiction: me.addiction,
      happy: me.happy,
      heat: me.heat,
      hasPersonalTrainer: me.hasPersonalTrainer,
      weaponUpgrades: me.weaponUpgrades,
      tunnelProgress: me.tunnelProgress,
      caymanBank: me.caymanBank,
      gangVaultItems: me.gangVaultItems,
      latestEventKey: (activeSub === "social" || activeSub === "chat" || activeSub === "events") ? `${(st.events || []).length}:${st.events?.[0]?.id || st.events?.[0]?.createdAt || ""}` : ""
    });
    if (sig === lastRenderSig) return;
    lastRenderSig = sig;
  } else {
    lastRenderSig = "";
  }

  if (window.__ccLiveJailHospTimer) {
    clearInterval(window.__ccLiveJailHospTimer);
    window.__ccLiveJailHospTimer = null;
  }

  if (activeSub !== "plantation") {
    stopPlantationTimer();
  }

  const jailed = isJailed(me);
  const hospitalized = isHospitalized(me);
  const subnavEl = document.getElementById("torn-subnav");
  if (subnavEl) {
    const allowedSub = jailed ? "jail" : hospitalized ? "hospital" : null;
    subnavEl.querySelectorAll(".nav-dropdown").forEach((dd) => {
      if (!allowedSub) {
        dd.style.display = "";
      } else {
        const hasAllowed = Boolean(dd.querySelector(`.torn-nav-btn[data-sub="${allowedSub}"]`));
        dd.style.display = hasAllowed ? "" : "none";
        if (hasAllowed) dd.open = true;
      }
    });
    subnavEl.querySelectorAll(".torn-nav-btn").forEach((btn) => {
      const sub = btn.dataset.sub;
      if (allowedSub) {
        const isAllowed = sub === allowedSub;
        btn.style.display = isAllowed ? "" : "none";
        btn.disabled = !isAllowed;
        btn.classList.toggle("active", isAllowed);
      } else {
        btn.style.display = "";
        btn.disabled = false;
      }
    });
  }

  if (jailed || activeSub === "jail") {
    if (jailed && activeSub !== "jail") {
      showMainSection("jail");
    }
    const remSec = getJailRemainingSec(me);
    const myBail = getBailCost(me);
    const tunnelPct = Math.min(100, me.tunnelProgress || 0);
    const jailedPlayers = Object.values(st.players || {}).filter((p) => p.uid !== me.uid && isJailed(p));
    container.innerHTML = `
      <div class="card">
        <div class="card-head">
          <h2>🔒 Knast</h2>
          <div class="btn-row">
            <span class="badge">⛏️ Tunnel: ${tunnelPct}%</span>
            ${jailed ? `<span class="badge badge-warn" id="jail-live-badge">Inhaftiert: ${remSec}s</span>` : `<span class="badge">Freier Fuß</span>`}
          </div>
        </div>
        ${jailed ? `
          <div class="banner warn" style="margin-bottom:12px">
            <strong>Du sitzt im Gefängnis!</strong> Alle anderen Menüs sind komplett ausgeblendet und gesperrt, bis du frei bist (<span id="jail-live-text">${remSec}s</span> verbleibend).
          </div>
          <div class="row-actions" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">
            <button class="btn primary" id="jail-bail-self-btn">💸 Kaution zahlen (${myBail.toLocaleString("de-DE")} €)</button>
            <button class="btn" id="jail-yard-train-btn">🏋️ Hof-Training (-5 Energy, +2 Str/Def)</button>
            <button class="btn" id="jail-bribe-guard-btn">🕵️ Wärter bestechen (300 €, -50% Zeit)</button>
            <button class="btn" id="jail-smuggle-btn">📦 Knast-Schmuggel (-3 Energy)</button>
          </div>
          <p class="muted" style="font-size:0.82rem;margin-bottom:12px">🔒 Zahle einfach die Kaution, bestich den Wärter oder lass dich von einem Mitschüler <strong>busten</strong>!</p>
        ` : `
          <p class="muted" style="margin-bottom:14px">Du bist aktuell nicht im Knast. Du kannst hier inhaftierte Mitschüler freikaufen oder befreien.</p>
        `}
        <h3>⛓️ Inhaftierte Mitschüler (${jailedPlayers.length})</h3>
        <div class="list-grid" style="display:grid;gap:8px;margin-top:8px">
          ${jailedPlayers.length ? jailedPlayers.map((p) => {
            const pCost = getBailCost(p);
            const pSec = getJailRemainingSec(p);
            return `
              <div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <div>
                  <strong>${p.name}</strong>
                  <div class="muted" style="font-size:0.85rem">Noch <span class="jail-other-sec" data-until="${p.jailUntil || 0}">${pSec}s</span> im Knast</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button class="btn small jail-bail-other-btn" data-uid="${p.uid}" ${jailed ? "disabled" : ""}>💸 Kaution (${pCost.toLocaleString("de-DE")} €)</button>
                  <button class="btn small primary jail-bust-other-btn" data-uid="${p.uid}" ${jailed ? "disabled" : ""}>🔓 Bust (-5 Energy)</button>
                </div>
              </div>
            `;
          }).join("") : `<p class="muted">Aktuell sitzt niemand im Knast.</p>`}
        </div>
      </div>
    `;

    if (jailed || jailedPlayers.length > 0) {
      window.__ccLiveJailHospTimer = setInterval(() => {
        if (jailed) {
          const left = getJailRemainingSec(me);
          const b = document.getElementById("jail-live-badge");
          const t = document.getElementById("jail-live-text");
          if (b) b.textContent = `Inhaftiert: ${left}s`;
          if (t) t.textContent = `${left}s`;
          if (left <= 0) {
            clearInterval(window.__ccLiveJailHospTimer);
            window.__ccLiveJailHospTimer = null;
            renderTornHub({ getState, showToast, force: true });
            return;
          }
        }
        container.querySelectorAll(".jail-other-sec").forEach((el) => {
          const until = Number(el.dataset.until || 0);
          el.textContent = `${Math.max(0, Math.ceil((until - Date.now()) / 1000))}s`;
        });
      }, 1000);
    }

    document.getElementById("jail-bail-self-btn")?.addEventListener("click", async () => {
      const cost = getBailCost(me);
      const spent = spendMoney(me, cost);
      if (!spent) return showToast(`Nicht genug Geld (${cost.toLocaleString("de-DE")} € benötigt)!`, "err");
      playSound("coin");
      await updatePlayer(me.uid, { ...spent, jailUntil: 0 });
      await addEvent(`💸 ${me.name} hat sich per Kaution freigekauft.`);
      showToast("Kaution bezahlt! Du bist frei!", "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    container.querySelectorAll(".jail-bail-other-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = st.players[btn.dataset.uid];
        if (!target) return;
        const cost = getBailCost(target);
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        playSound("coin");
        await updatePlayer(me.uid, spent);
        await updatePlayer(target.uid, { jailUntil: 0 });
        await addEvent(`💸 ${me.name} hat ${target.name} per Kaution aus dem Knast geholt!`);
        showToast(`${target.name} freigekauft!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      });
    });

    container.querySelectorAll(".jail-bust-other-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = st.players[btn.dataset.uid];
        if (!target) return;
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("5 Energy benötigt!", "err");
        openSkillChallenge({
          title: `${target.name} befreien (-5 Energy)`,
          difficulty: 2,
          mode: "lockpick",
          onSuccess: async () => {
            playSound("win");
            const newXp = (me.xp || 0) + 80;
            await updatePlayer(me.uid, {
              energy: curEn - 5,
              cash: (me.cash || 0) + 1500,
              xp: newXp,
              level: Math.max(me.level || 1, calcLevelFromXp(newXp)),
              bustsCount: (me.bustsCount || 0) + 1
            });
            await updatePlayer(target.uid, { jailUntil: 0 });
            await addEvent(`🔓 ${me.name} hat ${target.name} aus dem Knast befreit! (+1.500 € & +80 XP)`);
            showToast(`${target.name} befreit! +1.500 € & +80 XP!`, "ok");
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 5, jailUntil: Date.now() + 30000 });
            await addEvent(`🚨 ${me.name} wurde beim Befreiungsversuch erwischt!`);
            showToast("Erwischt! Du sitzt jetzt 30s im Knast!", "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      });
    });

    if (jailed) return;
    if (activeSub === "jail") return;
  }

  if (hospitalized || activeSub === "hospital") {
    if (hospitalized && activeSub !== "hospital") {
      showMainSection("hospital");
    }
    const remSec = getHospitalRemainingSec(me);
    const curHp = Math.round(me.hp ?? 100);
    const maxHp = 100;
    const ownedMeds = Object.entries(MEDS).filter(([id]) => (me.meds?.[id] || 0) > 0);
    const hospPlayers = Object.values(st.players || {}).filter((p) => p.uid !== me.uid && isHospitalized(p));
    const canRevive = me.job === "doctor" || (me.courses || []).includes("edu_bio");
    const bloodCdSec = Math.max(0, Math.ceil(((me.bloodCooldownUntil || 0) - Date.now()) / 1000));

    container.innerHTML = `
      <div class="card">
        <div class="card-head">
          <h2>🏥 Krankenhaus</h2>
          ${hospitalized ? `<span class="badge badge-warn" id="hosp-live-badge">Stationär: ${remSec}s</span>` : `<span class="badge">HP: ${curHp}/${maxHp} · Sucht: ${Math.round(me.addiction || 0)}%</span>`}
        </div>
        ${hospitalized ? `
          <div class="banner warn" style="margin-bottom:12px">
            <strong>Du liegst im Krankenhaus!</strong> Alle anderen Menüs sind komplett ausgeblendet und gesperrt, bis du entlassen wirst (<span id="hosp-live-text">${remSec}s</span> verbleibend).
          </div>
        ` : `
          <p class="muted" style="margin-bottom:12px">Deine Gesundheit: <strong>${curHp} / ${maxHp} HP</strong> · Sucht-Level: <strong>${Math.round(me.addiction || 0)}%</strong>.</p>
        `}
        <div class="row-actions" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          ${hospitalized ? `<button class="btn btn-gold" id="hosp-pay-leave-btn">💸 Privat-Entlassung (600 € → sofort frei)</button>` : ""}
          ${me.houseUpgrades?.doctor && hospitalized ? `<button class="btn primary" id="hosp-house-doc-btn">🩺 Haus-Arzt rufen (-5 Energy, sofort entlassen)</button>` : ""}
          <button class="btn primary" id="hosp-treat-btn">💉 Arzt-Behandlung (250 €, +50 HP, -45s)</button>
          <button class="btn" id="hosp-blood-btn" ${bloodCdSec > 0 || curHp < 60 ? "disabled" : ""}>🩸 ${bloodCdSec > 0 ? `Blutspende (${bloodCdSec}s Cooldown)` : "Blutspende (-25 HP, -5 En, +180 €)"}</button>
          <button class="btn" id="hosp-rehab-btn">🧘 Reha-Therapie (400 €, -15% Sucht)</button>
        </div>
        <h3>💊 Deine Medizin</h3>
        <div class="list-grid" style="display:grid;gap:8px;margin:8px 0 16px">
          ${ownedMeds.length ? ownedMeds.map(([id, m]) => `
            <div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div>
                <strong>${m.name}</strong> <span class="muted">(x${me.meds[id]})</span>
                <div class="muted" style="font-size:0.85rem">+${m.heal} HP | -${m.reduceSec || 0}s Krankenhauszeit</div>
              </div>
              <button class="btn small primary hosp-use-med-btn" data-id="${id}">Benutzen</button>
            </div>
          `).join("") : `<p class="muted">Keine Medizin im Inventar. Kaufe welche im Arsenal oder crafte sie an der Werkbank.</p>`}
        </div>
        <h3>🚑 Patienten im Krankenhaus (${hospPlayers.length})</h3>
        <div class="list-grid" style="display:grid;gap:8px;margin-top:8px">
          ${hospPlayers.length ? hospPlayers.map((p) => `
            <div class="card" style="padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div>
                <strong>${p.name}</strong>
                <div class="muted" style="font-size:0.85rem">Noch <span class="hosp-other-sec" data-until="${p.hospitalUntil || 0}">${getHospitalRemainingSec(p)}s</span> im Krankenhaus</div>
              </div>
              ${canRevive ? `<button class="btn small primary hosp-revive-btn" data-uid="${p.uid}" ${hospitalized ? "disabled" : ""}>⚡ Wiederbeleben (-10 Energy, +250 €)</button>` : `<span class="muted" style="font-size:0.8rem">Arzt-Job oder Biologie-Kurs für Revive nötig</span>`}
            </div>
          `).join("") : `<p class="muted">Aktuell liegt niemand im Krankenhaus.</p>`}
        </div>
      </div>
    `;

    if (hospitalized || hospPlayers.length > 0) {
      window.__ccLiveJailHospTimer = setInterval(() => {
        if (hospitalized) {
          const left = getHospitalRemainingSec(me);
          const b = document.getElementById("hosp-live-badge");
          const t = document.getElementById("hosp-live-text");
          if (b) b.textContent = `Stationär: ${left}s`;
          if (t) t.textContent = `${left}s`;
          if (left <= 0) {
            clearInterval(window.__ccLiveJailHospTimer);
            window.__ccLiveJailHospTimer = null;
            renderTornHub({ getState, showToast, force: true });
            return;
          }
        }
        container.querySelectorAll(".hosp-other-sec").forEach((el) => {
          const until = Number(el.dataset.until || 0);
          el.textContent = `${Math.max(0, Math.ceil((until - Date.now()) / 1000))}s`;
        });
      }, 1000);
    }

    document.getElementById("hosp-pay-leave-btn")?.addEventListener("click", async () => {
      const spent = spendMoney(me, 600);
      if (!spent) return showToast("600 € für Privat-Entlassung benötigt!", "err");
      playSound("win");
      await updatePlayer(me.uid, { ...spent, hospitalUntil: 0, hp: maxHp });
      showToast("💸 Privat-Entlassung bezahlt! Du bist sofort wieder fit!", "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    document.getElementById("hosp-house-doc-btn")?.addEventListener("click", async () => {
      const curEn = me.energy ?? 100;
      if (curEn < 5) return showToast("5 Energy benötigt!", "err");
      playSound("win");
      await updatePlayer(me.uid, { energy: curEn - 5, hospitalUntil: 0, hp: maxHp });
      showToast("Dein Haus-Arzt hat dich sofort geheilt!", "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    document.getElementById("hosp-treat-btn")?.addEventListener("click", async () => {
      const spent = spendMoney(me, 250);
      if (!spent) return showToast("250 € für Arzt-Behandlung benötigt!", "err");
      const newHp = Math.min(maxHp, curHp + 50);
      const curUntil = me.hospitalUntil || 0;
      const newUntil = curUntil > Date.now() ? Math.max(0, curUntil - 45000) : 0;
      playSound("win");
      await updatePlayer(me.uid, { ...spent, hp: newHp, hospitalUntil: newUntil <= Date.now() ? 0 : newUntil });
      showToast(`💉 Behandlung abgeschlossen! HP: ${newHp}/100 & -45s!`, "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    document.getElementById("hosp-blood-btn")?.addEventListener("click", async () => {
      if (Date.now() < (me.bloodCooldownUntil || 0)) return showToast("Blutspende noch im Cooldown (3 Min.)!", "err");
      if (curHp < 60) return showToast("Mindestens 60 HP für eine Blutspende nötig!", "err");
      const curEn = me.energy ?? 100;
      if (curEn < 5) return showToast("5 Energy für eine Blutspende nötig!", "err");
      playSound("coin");
      await updatePlayer(me.uid, {
        hp: Math.max(10, curHp - 25),
        energy: curEn - 5,
        cash: (me.cash || 0) + 180,
        bloodCooldownUntil: Date.now() + 180000
      });
      showToast("🩸 Blut gespendet! -25 HP, -5 Energy, +180 € (3 Min. Cooldown)", "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    document.getElementById("hosp-rehab-btn")?.addEventListener("click", async () => {
      const spent = spendMoney(me, 400);
      if (!spent) return showToast("400 € für Reha-Therapie benötigt!", "err");
      const addiction = Math.max(0, (me.addiction || 0) - 15);
      playSound("win");
      await updatePlayer(me.uid, { ...spent, addiction });
      showToast(`🧘 Reha-Therapie erfolgreich! Sucht auf ${addiction}% gesenkt.`, "ok");
      renderTornHub({ getState, showToast, force: true });
    });

    container.querySelectorAll(".hosp-use-med-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const m = MEDS[id];
        if (!m || (me.meds?.[id] || 0) <= 0) return;
        const meds = { ...(me.meds || {}), [id]: (me.meds?.[id] || 0) - 1 };
        const newHp = Math.min(maxHp, curHp + m.heal);
        const curUntil = me.hospitalUntil || 0;
        const newUntil = curUntil > Date.now() ? Math.max(0, curUntil - (m.reduceSec || 0) * 1000) : 0;
        const addiction = Math.max(0, (me.addiction || 0) - (m.addictionReduce || 0));
        playSound("coin");
        await updatePlayer(me.uid, {
          meds,
          hp: newHp,
          addiction,
          hospitalUntil: newUntil <= Date.now() ? 0 : newUntil
        });
        showToast(`${m.name} benutzt! HP: ${newHp}/100`, "ok");
        renderTornHub({ getState, showToast, force: true });
      });
    });

    container.querySelectorAll(".hosp-revive-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = st.players[btn.dataset.uid];
        if (!target) return;
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("10 Energy benötigt!", "err");
        playSound("win");
        await updatePlayer(me.uid, { energy: curEn - 10, cash: (me.cash || 0) + 250 });
        await updatePlayer(target.uid, { hospitalUntil: 0, hp: 100 });
        await addEvent(`🩺 ${me.name} hat ${target.name} im Krankenhaus wiederbelebt!`);
        showToast(`${target.name} wiederbelebt! +250 €`, "ok");
        renderTornHub({ getState, showToast, force: true });
      });
    });

    if (hospitalized) return;
    if (activeSub === "hospital") return;
  }

  if (activeSub === "map") {
    renderCityMapView({
      container,
      me,
      onNavigate: (targetSub) => {
        const btn = document.querySelector(`#torn-subnav .torn-nav-btn[data-sub="${targetSub}"]`);
        if (btn) {
          const dd = btn.closest("details.nav-dropdown");
          if (dd) dd.open = true;
          btn.click();
        }
      },
      onContestDistrict: async (distId) => {
        if (!me.gangName) return showToast("Gründe oder tritt erst einer Gang unter 'Gangs' bei!", "err");
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("Nicht genug Energy (10 benötigt)!", "err");
        const dist = MAP_DISTRICTS.find((d) => d.id === distId);
        openSkillChallenge({
          title: `Straßenkampf-Sturm: ${dist?.name || distId} (-10 Energy)`,
          difficulty: 2,
          mode: "timing",
          onSuccess: async () => {
            const res = conquerDistrictForGang(distId, me.gangName, me.gangColor || "#ef4444", me.uid, me.name, 35);
            playSound("win");
            await updatePlayer(me.uid, { energy: curEn - 10, xp: (me.xp || 0) + 35 });
            if (res.captured) {
              await addEvent(`🏴‍☠️ ${me.gangName} (${me.name}) hat ${dist?.name || distId} im Sturm erobert!`);
              showToast(`🎉 ${dist?.name || distId} für ${me.gangName} EROBERT!`, "ok");
            } else if (res.reinforced) {
              showToast(`Bezirk verstärkt! Kontrolle jetzt bei ${res.pct}%!`, "ok");
            } else {
              await addEvent(`⚔️ ${me.name} (${me.gangName}) greift ${dist?.name || distId} an (-${res.dmg}% Kontrolle)!`);
              showToast(`Sturm geglückt! Feindliche Kontrolle auf ${res.pct}% gesenkt!`, "ok");
            }
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 10, hp: Math.max(15, (me.hp ?? 100) - 15) });
            showToast("Sturm abgewehrt! -10 Energy, -15 HP.", "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      },
      onSabotageDistrict: async (distId) => {
        if (!me.gangName) return showToast("Du brauchst eine Gang für Sabotage!", "err");
        const curNv = me.nerve ?? 30;
        if (curNv < 8) return showToast("8 Nerve für Sabotage benötigt!", "err");
        const haveExp = me.intermediates?.explosives || 0;
        if (haveExp < 1) return showToast("Du brauchst 1× Sprengstoff (an der Werkbank craften)!", "err");
        const dist = MAP_DISTRICTS.find((d) => d.id === distId);
        const intermediates = { ...(me.intermediates || {}), explosives: haveExp - 1 };
        const res = sabotageDistrict(distId, me.gangName, me.gangColor || "#ef4444", me.uid, me.name);
        playSound("win");
        await updatePlayer(me.uid, { nerve: curNv - 8, intermediates, xp: (me.xp || 0) + 50 });
        await addEvent(`💣 ${me.name} (${me.gangName}) sabotiert ${dist?.name || distId}!${res.destroyedShield ? " Verteidigungs-Schild zerstört!" : ""}`);
        showToast(res.captured ? `💣 BOOM! ${dist?.name} sabotiert & EROBERT!` : `💣 Sabotage geglückt! -50% Kontrolle${res.destroyedShield ? " & -1 Schild!" : "!"}`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onBribeDistrict: async (distId) => {
        if (!me.gangName) return showToast("Du brauchst eine Gang!", "err");
        if ((me.gangBank || 0) < 1500) return showToast("1.500 € in der Gang-Kasse benötigt!", "err");
        const dist = MAP_DISTRICTS.find((d) => d.id === distId);
        const res = conquerDistrictForGang(distId, me.gangName, me.gangColor || "#ef4444", me.uid, me.name, 30);
        playSound("coin");
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) - 1500 });
        await addEvent(`💸 ${me.gangName} besticht Wachen in ${dist?.name || distId}!`);
        showToast(res.captured ? `💸 Bestechung geglückt! ${dist?.name} übernommen!` : `💸 Wachen geschmiert! Feindliche Kontrolle auf ${res.pct}% gesenkt.`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onBossDuelDistrict: async (distId) => {
        if (!me.gangName) return showToast("Du brauchst eine Gang für ein Boss-Duell!", "err");
        const curEn = me.energy ?? 100;
        if (curEn < 20) return showToast("20 Energy für ein Boss-Duell benötigt!", "err");
        const spent = spendMoney(me, 3000);
        if (!spent) return showToast("3.000 € Einsatz für ein Boss-Duell benötigt!", "err");
        const dist = MAP_DISTRICTS.find((d) => d.id === distId);
        const owner = getTerritoryOwner(distId);
        const enemyPlayer = owner?.ownerUid ? st.players?.[owner.ownerUid] : null;
        openSkillChallenge({
          title: `👑 Boss-Duell um ${dist?.name || distId} (-20 Energy · 3.000 €)`,
          difficulty: 3,
          mode: "timing",
          onSuccess: async () => {
            const myPow = calcBattlePower(me) * (0.95 + Math.random() * 0.35);
            const enPow = (enemyPlayer ? calcBattlePower(enemyPlayer) : 140) * (0.85 + Math.random() * 0.3);
            if (myPow >= enPow) {
              forceTakeoverDistrict(distId, me.gangName, me.gangColor || "#ef4444", me.uid, me.name);
              playSound("win");
              await updatePlayer(me.uid, { ...spent, energy: curEn - 20, pvpWins: (me.pvpWins || 0) + 1, xp: (me.xp || 0) + 90 });
              await addEvent(`👑 ${me.name} (${me.gangName}) besiegt den Boss von ${dist?.name || distId} im Duell — SOFORT-ÜBERNAHME!`);
              showToast(`👑 BOSS-DUELL GEWONNEN! ${dist?.name} gehört sofort ${me.gangName}!`, "ok");
            } else {
              playSound("siren");
              await updatePlayer(me.uid, { ...spent, energy: curEn - 20, hp: 15, hospitalUntil: Date.now() + 60000 });
              showToast(`👑 Boss-Duell knapp verloren (Stärke ${Math.round(myPow)} vs ${Math.round(enPow)})! 60s Krankenhaus.`, "err");
            }
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("siren");
            await updatePlayer(me.uid, { ...spent, energy: curEn - 20, hp: 15, hospitalUntil: Date.now() + 60000 });
            showToast("👑 Im Boss-Duell niedergestreckt! 60s Krankenhaus!", "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      },
      onFortifyDistrict: async (distId) => {
        if (!me.gangName) return;
        if ((me.gangBank || 0) < 1200) return showToast("1.200 € in der Gang-Kasse benötigt!", "err");
        const ok = fortifyDistrict(distId);
        if (!ok) return showToast("Bezirk hat bereits maximales Schild-Level (3/3)!", "err");
        playSound("win");
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) - 1200 });
        showToast("🛡️ Bezirk befestigt! +1 Verteidigungs-Schild & +15% Kontrolle!", "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onClaimDistrictTaxes: async () => {
        if (!me.gangName) return;
        if (Date.now() < (me.districtTaxCooldownUntil || 0)) return showToast("Steuern noch im Cooldown (3 Min.)!", "err");
        const owned = getGangOwnedDistricts(me.gangName);
        if (!owned.length) return showToast("Deine Gang besitzt noch keine Bezirke!", "err");
        const totalTax = owned.reduce((sum, d) => sum + d.tax, 0);
        playSound("coin");
        await updatePlayer(me.uid, {
          cash: (me.cash || 0) + totalTax,
          districtTaxCooldownUntil: Date.now() + 180000
        });
        showToast(`💰 Bezirks-Steuern für ${owned.length} Bezirke abgeholt: +${totalTax.toLocaleString("de-DE")} €!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onCollectMapLoot: async (lootId) => {
        if (Date.now() < (me.mapLootCooldownUntil || 0)) return showToast("Stadt-Fund noch im Cooldown (2 Min.)!", "err");
        const curEn = me.energy ?? 100;
        if (curEn < 2) return showToast("2 Energy zum Durchsuchen benötigt!", "err");
        respawnMapLootSpot(lootId);
        const r = Math.random();
        const patch = { energy: curEn - 2, mapLootCooldownUntil: Date.now() + 120000 };
        let msg = "";
        if (r < 0.45) {
          const gain = 120 + Math.floor(Math.random() * 220);
          patch.cash = (me.cash || 0) + gain;
          msg = `🎁 Stadt-Fund: +${gain} € Bargeld gefunden!`;
        } else if (r < 0.8) {
          const matPool = ["iron", "copper", "silicon", "chemicals", "plants"];
          const mat = matPool[Math.floor(Math.random() * matPool.length)];
          const qty = 2 + Math.floor(Math.random() * 3);
          patch.resources = { ...(me.resources || {}), [mat]: (me.resources?.[mat] || 0) + qty };
          msg = `🎁 Stadt-Fund: +${qty}× ${RESOURCES[mat]?.name || mat} gefunden!`;
        } else {
          patch.inventory = { ...(me.inventory || {}), lockpick: (me.inventory?.lockpick || 0) + 1 };
          msg = `🎁 Stadt-Fund: 1× Dietrich-Set gefunden!`;
        }
        playSound("coin");
        await updatePlayer(me.uid, patch);
        showToast(msg, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onRaidConvoy: async (convoyDist) => {
        if (Date.now() < (me.convoyCooldownUntil || 0)) return showToast("Konvoi-Überfall noch im Cooldown!", "err");
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("10 Energy benötigt!", "err");
        openSkillChallenge({
          title: `🚛 Konvoi-Überfall in ${convoyDist?.name || "Neon-City"} (-10 Energy)`,
          difficulty: 2,
          mode: "timing",
          onSuccess: async () => {
            const cashGain = 900 + Math.floor(Math.random() * 1300);
            const drugs = { ...(me.drugs || {}), coke: (me.drugs?.coke || 0) + 1 };
            const intermediates = { ...(me.intermediates || {}), steelPlates: (me.intermediates?.steelPlates || 0) + 2 };
            playSound("win");
            await updatePlayer(me.uid, {
              energy: curEn - 10,
              cash: (me.cash || 0) + cashGain,
              drugs,
              intermediates,
              convoyCooldownUntil: Date.now() + 180000
            });
            await addEvent(`🚛 ${me.name} überfällt den Drogen- & Waffen-Konvoi in ${convoyDist?.name || "Neon-City"}!`);
            showToast(`🚛 Konvoi geplündert! +${cashGain.toLocaleString("de-DE")} €, +1 Koks & +2 Stahlplatten!`, "ok");
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("siren");
            await updatePlayer(me.uid, { energy: curEn - 10, convoyCooldownUntil: Date.now() + 120000, hp: Math.max(15, (me.hp ?? 100) - 20) });
            showToast("🚨 Konvoi-Wachen haben dich zurückgeschlagen! -20 HP", "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      }
    });
  } else if (activeSub === "skills") {
    renderSkillsView({ container, me });
  } else if (activeSub === "shop" || activeSub === "inventory") {
    window.__ccSellToNpcStore = async (kind, id, slot = "") => {
      let price = 0;
      let label = id;
      let patch = null;
      if (kind === "booster") {
        const b = BOOSTERS[id];
        if (!b || (me.boosters?.[id] || 0) < 1) return showToast("Nicht im Besitz!", "err");
        price = Math.max(10, Math.round(b.cost * 0.15));
        label = b.name;
        patch = { boosters: { ...(me.boosters || {}), [id]: me.boosters[id] - 1 }, cash: (me.cash || 0) + price };
      } else if (kind === "med") {
        const m = MEDS[id];
        if (!m || (me.meds?.[id] || 0) < 1) return showToast("Nicht im Besitz!", "err");
        price = Math.max(10, Math.round(m.cost * 0.15));
        label = m.name;
        patch = { meds: { ...(me.meds || {}), [id]: me.meds[id] - 1 }, cash: (me.cash || 0) + price };
      } else if (kind === "tool") {
        const t = NPC_STARTER_TOOLS.find((x) => x.id === id) || TOOLS[id];
        if (!t || (me.inventory?.[id] || 0) < 1) return showToast("Nicht im Besitz!", "err");
        price = Math.max(10, Math.round((t.cost || 100) * 0.15));
        label = t.name;
        patch = { inventory: { ...(me.inventory || {}), [id]: me.inventory[id] - 1 }, cash: (me.cash || 0) + price };
      } else if (kind === "gear") {
        const g = NPC_BASIC_GEAR.find((x) => x.slot === slot && x.id === id);
        const list = me.ownedGear?.[slot] || [];
        if (!g || !list.includes(id) || me.loadout?.[slot] === id) return showToast("Erst ablegen oder nicht im Besitz!", "err");
        price = Math.max(15, Math.round((g.cost || 150) * 0.15));
        label = g.name;
        patch = { ownedGear: { ...(me.ownedGear || {}), [slot]: list.filter((x) => x !== id) }, cash: (me.cash || 0) + price };
      }
      if (!patch) return;
      playSound("coin");
      await updatePlayer(me.uid, patch);
      showToast(`🏬 1× ${label} für ${price} € (Schrottpreis) an NPC verkauft!`, "ok");
    };

    renderNpcShopAndInventoryView({
      container,
      me,
      section: activeSub === "shop" ? "shop" : "inventory",
      onBuyBooster: async (id) => {
        const b = BOOSTERS[id];
        if (!b) return;
        const curHour = Math.floor(Date.now() / (1000 * 60 * 60));
        const bought = getHourlyShopCount(me, id);
        if (bought >= HOURLY_LIMIT) return showToast("Stündliches Limit erreicht!", "err");
        const spent = spendMoney(me, b.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const shopBought = me.shopHour === curHour ? { ...(me.shopBought || {}) } : {};
        shopBought[id] = bought + 1;
        const boosters = { ...(me.boosters || {}), [id]: (me.boosters?.[id] || 0) + 1 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, shopHour: curHour, shopBought, boosters });
        showToast(`${b.name} gekauft! (${bought + 1}/${HOURLY_LIMIT} diese Stunde)`, "ok");
      },
      onUseBooster: async (id) => {
        const b = BOOSTERS[id];
        if (!b || (me.boosters?.[id] || 0) < 1) return;
        const cd = getBoosterCooldownSec(me);
        if (cd > 0) return showToast(`Booster-Cooldown aktiv: noch ${cd}s warten!`, "err");
        const boosters = { ...(me.boosters || {}), [id]: me.boosters[id] - 1 };
        const patch = { boosters, boosterCooldownUntil: Date.now() + BOOSTER_COOLDOWN_MS };
        if (b.type === "energy") {
          const maxEn = me.gangUpgrades?.energy ? 110 : 100;
          patch.energy = Math.min(maxEn, (me.energy ?? 100) + b.amount);
        } else {
          patch.nerve = Math.min(30, (me.nerve ?? 30) + b.amount);
        }
        playSound("win");
        await updatePlayer(me.uid, patch);
        showToast(`${b.name} benutzt! +${b.amount} ${b.type === "energy" ? "Energy" : "Nerve"} (2 Min. Cooldown)`, "ok");
      },
      onSellBoosterMarket: async (id) => {
        const b = BOOSTERS[id];
        if (!b || (me.boosters?.[id] || 0) < 1) return;
        const boosters = { ...(me.boosters || {}), [id]: me.boosters[id] - 1 };
        const price = Math.round(b.cost * 1.4);
        await updatePlayer(me.uid, { boosters });
        await createMarketListing({ sellerUid: me.uid, sellerName: me.name, itemKey: id, itemName: b.name, price });
        playSound("coin");
        showToast(`${b.name} für ${price} € auf dem Marktplatz angeboten!`, "ok");
      },
      onBuyBasicGear: async (slot, id) => {
        const g = NPC_BASIC_GEAR.find((x) => x.slot === slot && x.id === id);
        if (!g) return;
        const ownedList = [...new Set([...(me.ownedGear?.[slot] || []), ...(me.loadout?.[slot] ? [me.loadout[slot]] : [])])];
        if (ownedList.includes(id)) {
          const loadout = { ...(me.loadout || {}), [slot]: id };
          playSound("click");
          await updatePlayer(me.uid, { loadout });
          showToast(`${g.name} ausgerüstet!`, "ok");
          return;
        }
        const spent = spendMoney(me, g.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const loadout = { ...(me.loadout || {}), [slot]: id };
        const ownedGear = { ...(me.ownedGear || {}), [slot]: [...new Set([...ownedList, id])] };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, loadout, ownedGear });
        showToast(`${g.name} gekauft & ausgerüstet!`, "ok");
      },
      onBuyShopMed: async (id) => {
        const m = MEDS[id];
        if (!m) return;
        const spent = spendMoney(me, m.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const meds = { ...(me.meds || {}), [id]: (me.meds?.[id] || 0) + 1 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, meds });
        showToast(`${m.name} gekauft!`, "ok");
      },
      onBuyShopTool: async (id) => {
        const t = NPC_STARTER_TOOLS.find((x) => x.id === id);
        if (!t) return;
        const spent = spendMoney(me, t.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const inventory = { ...(me.inventory || {}), [id]: (me.inventory?.[id] || 0) + 1 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, inventory });
        showToast(`${t.name} gekauft!`, "ok");
      },
      onEquipGear: async (slot, id) => {
        const loadout = { ...(me.loadout || {}), [slot]: id };
        playSound("click");
        await updatePlayer(me.uid, { loadout });
        showToast("Ausrüstung angelegt!", "ok");
      },
      onUnequipGear: async (slot) => {
        const prev = me.loadout?.[slot];
        const ownedList = [...new Set([...(me.ownedGear?.[slot] || []), ...(prev ? [prev] : [])])];
        const ownedGear = { ...(me.ownedGear || {}), [slot]: ownedList };
        const loadout = { ...(me.loadout || {}), [slot]: null };
        playSound("click");
        await updatePlayer(me.uid, { loadout, ownedGear });
        showToast("Item in den Ausrüstungs-Schrank abgelegt.", "ok");
      },
      onSellGearMarket: async (slot, id) => {
        const map = { primary: WEAPONS_PRIMARY, melee: WEAPONS_MELEE, throwable: WEAPONS_THROWABLE, body: ARMOR_BODY, helmet: ARMOR_HELMET };
        const item = map[slot]?.[id];
        if (!item) return;
        const ownedList = me.ownedGear?.[slot] || [];
        if (!ownedList.includes(id)) return showToast("Item nicht im Schrank gefunden.", "err");
        if (me.loadout?.[slot] === id) return showToast("Lege das Item erst ab, bevor du es verkaufst!", "err");
        const price = Math.max(100, Math.round((item.cost || 1000) * 1.1));
        const nextOwned = ownedList.filter(x => x !== id);
        const ownedGear = { ...(me.ownedGear || {}), [slot]: nextOwned };
        playSound("coin");
        await updatePlayer(me.uid, { ownedGear });
        await createMarketListing({ sellerUid: me.uid, sellerName: me.name, itemKey: id, itemName: item.name, price });
        showToast(`${item.name} für $${price.toLocaleString()} auf dem Marktplatz inseriert!`, "ok");
      },
      onSellItemMarket: async (kind, id) => {
        const cfg = {
          med: { bucket: "meds", def: MEDS[id], min: 50 },
          drug: { bucket: "drugs", def: DRUGS[id], min: 100 },
          tool: { bucket: "inventory", def: TOOLS[id], min: 25 },
          resource: { bucket: "resources", def: RESOURCES[id], min: 20 },
          intermediate: { bucket: "intermediates", def: INTERMEDIATES[id], min: 50 }
        }[kind];
        if (!cfg || (me[cfg.bucket]?.[id] || 0) < 1) return showToast("Item nicht im Inventar!", "err");
        const baseVal = cfg.def?.cost || cfg.def?.basePrice || 100;
        const price = Math.max(cfg.min, Math.round(baseVal * 1.25));
        const nextBucket = { ...(me[cfg.bucket] || {}), [id]: me[cfg.bucket][id] - 1 };
        playSound("coin");
        await updatePlayer(me.uid, { [cfg.bucket]: nextBucket });
        await createMarketListing({ sellerUid: me.uid, sellerName: me.name, itemKey: id, itemName: cfg.def?.name || id, price });
        showToast(`${cfg.def?.name || id} für ${price.toLocaleString("de-DE")} € auf den Marktplatz gestellt!`, "ok");
      },
      onRepairWeapon: async (slot) => {
        if (slot !== "primary" && slot !== "melee") return;
        const needIron = me.job === "mechanic" ? 1 : 2;
        const haveIron = me.resources?.iron || 0;
        if (haveIron < needIron) return showToast(`${needIron}× Eisen zum Reparieren benötigt!`, "err");
        const resources = { ...(me.resources || {}), iron: haveIron - needIron };
        const weaponDurability = { ...(me.weaponDurability || { primary: 100, melee: 100 }), [slot]: 100 };
        playSound("win");
        await updatePlayer(me.uid, { resources, weaponDurability });
        showToast(`🔧 Waffe zu 100% repariert (-${needIron}× Eisen)!`, "ok");
      },
      onOpenCrate: async () => {
        if ((me.blackCrates || 0) < 1) return showToast("Keine Schwarze Kiste vorhanden!", "err");
        if ((me.inventory?.lockpick || 0) < 1) return showToast("1× Dietrich-Set zum Öffnen benötigt!", "err");
        const inventory = { ...(me.inventory || {}), lockpick: me.inventory.lockpick - 1 };
        const crates = me.blackCrates - 1;
        const r = Math.random();
        const patch = { blackCrates: crates, inventory };
        let msg = "";
        if (r < 0.35) {
          const mods = Object.values(WEAPON_MODS);
          const pick = mods[Math.floor(Math.random() * mods.length)];
          patch.weaponMods = { ...(me.weaponMods || {}), [pick.id]: true };
          msg = `📦 Kiste geöffnet: Seltener Waffen-Mod "${pick.name}" gefunden!`;
        } else if (r < 0.70) {
          patch.drugs = { ...(me.drugs || {}), xanax: (me.drugs?.xanax || 0) + 2 };
          msg = `📦 Kiste geöffnet: 2× Xanax gefunden!`;
        } else {
          const cashBonus = 2500 + Math.floor(Math.random() * 4000);
          patch.cash = (me.cash || 0) + cashBonus;
          msg = `📦 Kiste geöffnet: +${cashBonus.toLocaleString("de-DE")} € Schwarzgeld-Bündel!`;
        }
        playSound("win");
        await updatePlayer(me.uid, patch);
        showToast(msg, "ok");
      },
      onUseMed: async (id) => {
        const m = MEDS[id];
        if (!m || (me.meds?.[id] || 0) < 1) return;
        const meds = { ...(me.meds || {}), [id]: me.meds[id] - 1 };
        const hp = Math.min(100, (me.hp ?? 100) + m.heal);
        const addiction = Math.max(0, (me.addiction || 0) - (m.addictionReduce || 0));
        playSound("coin");
        await updatePlayer(me.uid, { meds, hp, addiction, hospitalUntil: 0 });
        showToast(`${m.name} benutzt! HP: ${hp}/100`, "ok");
      },
      onUseDrug: async (id) => {
        const d = DRUGS[id];
        if (!d || (me.drugs?.[id] || 0) < 1) return;
        if (me.drugCooldownUntil && me.drugCooldownUntil > Date.now()) {
          return showToast("Drogen-Cooldown noch aktiv!", "err");
        }
        const drugs = { ...(me.drugs || {}), [id]: me.drugs[id] - 1 };
        if (Math.random() < d.odChance) {
          playSound("siren");
          await updatePlayer(me.uid, { drugs, hp: 10, energy: 0, hospitalUntil: Date.now() + 180000, drugCooldownUntil: Date.now() + DRUG_COOLDOWN_MS });
          return showToast(`Überdosis! Energy auf 0 & 180s Krankenhaus.`, "err");
        }
        const patch = { drugs, addiction: Math.min(100, (me.addiction || 0) + d.addiction), drugCooldownUntil: Date.now() + DRUG_COOLDOWN_MS };
        if (id === "xanax") {
          patch.energy = (me.energy ?? 100) + 75;
          showToast(`Xanax genommen! +75 Energy!`, "ok");
        } else {
          const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
          stats.str = Number((stats.str + 3 * d.gymBoost).toFixed(1));
          patch.stats = stats;
          showToast(`${d.name} genommen! +Strength Boost`, "ok");
        }
        playSound("win");
        await updatePlayer(me.uid, patch);
      }
    });
  } else if (activeSub === "crimes") {
    renderCrimesView({
      container,
      me,
      players: st.players,
      onExecuteCrime: async (crimeId) => {
        const res = resolveCrimeExecution(me, crimeId);
        if (!res.ok && !res.jailed) {
          showToast(res.msg, "err");
          return;
        }
        const difficulty = res.dirtyGain > 5000 ? 3 : res.dirtyGain > 1000 ? 2 : 1;
        const nerveCost = difficulty === 3 ? 6 : difficulty === 2 ? 4 : 2;
        const currentNerve = me.nerve ?? 30;
        if (currentNerve < nerveCost) {
          showToast(`Nicht genug Nerve! (${currentNerve}/${nerveCost} benötigt – regeneriert alle 2 Min.)`, "err");
          return;
        }
        openSkillChallenge({
          title: `Verbrechen (${nerveCost} Nerve)`,
          difficulty,
          mode: getCrimeMinigameMode(res.cat),
          onSuccess: async () => {
            if (!res.ok && res.jailed) {
              await updatePlayer(me.uid, {
                nerve: Math.max(0, currentNerve - nerveCost),
                jailUntil: res.jailUntil,
                heat: Math.min(100, (me.heat || 0) + res.heatGain)
              });
              await addEvent(`🚔 ${me.name} wurde erwischt und sitzt im Knast!`);
              showToast(res.msg, "err");
              return;
            }
            const loot = { ...(me.loot || {}) };
            if (res.lootDropped) loot[res.lootDropped] = (loot[res.lootDropped] || 0) + 1;
            const inventory = { ...(me.inventory || {}) };
            let wearMsg = "";
            if (res.tool && inventory[res.tool] > 0) {
              const tDef = TOOLS[res.tool];
              if (tDef?.consumable || Math.random() < 0.2) {
                inventory[res.tool] -= 1;
                wearMsg = ` (⚠️ 1× ${tDef?.name || res.tool} verbraucht/abgenutzt!)`;
              }
            }
            const prestigeMult = 1 + (me.prestige || 0) * 0.25;
            const cashEarned = Math.round((res.dirtyGain || 0) * prestigeMult);
            const xpEarned = Math.round((res.xpGain || 0) * prestigeMult);
            const newXp = (me.xp || 0) + xpEarned;
            const newLevel = Math.max(me.level || 1, calcLevelFromXp(newXp));
            const rawNextHeat = Math.min(100, (me.heat || 0) + res.heatGain);
            const nextCash = (me.cash || 0) + cashEarned;
            const raid = maybeTriggerHeatRaid(me, rawNextHeat, nextCash);
            if (raid.raided) {
              playSound("siren");
              await updatePlayer(me.uid, {
                nerve: Math.max(0, currentNerve - nerveCost),
                cash: raid.cash,
                xp: newXp,
                level: newLevel,
                heat: raid.heat,
                jailUntil: raid.jailUntil,
                crimesDone: (me.crimesDone || 0) + 1,
                loot,
                inventory
              });
              await addEvent(`🚨 POLIZEI-RAZZIA gegen ${me.name} (Heat ${rawNextHeat}%)! -${raid.lostCash.toLocaleString("de-DE")} € & 90s Knast!`);
              showToast(`🚨 RAZZIA bei ${rawNextHeat}% Heat! -${raid.lostCash.toLocaleString("de-DE")} € & 90s Knast!`, "err");
              return;
            }
            playSound("coin");
            await updatePlayer(me.uid, {
              nerve: Math.max(0, currentNerve - nerveCost),
              cash: nextCash,
              xp: newXp,
              level: newLevel,
              heat: rawNextHeat,
              crimesDone: (me.crimesDone || 0) + 1,
              loot,
              inventory
            });
            showToast(res.msg + wearMsg, "ok");
          },
          onFail: async () => {
            playSound("fail");
            const rawNextHeat = Math.min(100, (me.heat || 0) + 5);
            const raid = maybeTriggerHeatRaid(me, rawNextHeat, me.cash || 0);
            if (raid.raided) {
              playSound("siren");
              await updatePlayer(me.uid, {
                nerve: Math.max(0, currentNerve - nerveCost),
                cash: raid.cash,
                heat: raid.heat,
                jailUntil: raid.jailUntil
              });
              await addEvent(`🚨 POLIZEI-RAZZIA gegen ${me.name} (Heat ${rawNextHeat}%)! -${raid.lostCash.toLocaleString("de-DE")} € & 90s Knast!`);
              showToast(`🚨 RAZZIA bei ${rawNextHeat}% Heat! -${raid.lostCash.toLocaleString("de-DE")} € & 90s Knast!`, "err");
              return;
            }
            await updatePlayer(me.uid, {
              nerve: Math.max(0, currentNerve - nerveCost),
              heat: rawNextHeat
            });
            showToast(`Skill-Check verfehlt! -${nerveCost} Nerve, keine Beute (+5 Heat).`, "err");
          }
        });
      },
      onPayBail: async () => {
        const cost = getBailCost(me);
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug sauberes Geld für Kaution!", "err");
        await updatePlayer(me.uid, { ...spent, jailUntil: 0 });
        showToast(`Kaution bezahlt (${cost} €). Du bist frei!`, "ok");
      },
      onBreakout: async () => {
        if (Math.random() < 0.45) {
          await updatePlayer(me.uid, { jailUntil: 0 });
          await addEvent(`🔓 ${me.name} ist aus dem Knast ausgebrochen!`);
          showToast("Ausbruch geglückt! Du bist frei!", "ok");
        } else {
          await updatePlayer(me.uid, { jailUntil: (me.jailUntil || Date.now()) + 45000 });
          showToast("Ausbruch gescheitert! +45s Haftzeit.", "err");
        }
      },
      onBailOutOther: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const cost = getBailCost(target);
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { jailUntil: 0 });
        await addEvent(`🤝 ${me.name} hat ${target.name} aus dem Knast freigekauft!`);
        showToast(`${target.name} freigekauft!`, "ok");
      },
      onBustOther: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("5 Energy benötigt!", "err");
        openSkillChallenge({
          title: `Ausbruch-Hilfe für ${target.name}`,
          difficulty: 2,
          mode: "timing",
          onSuccess: async () => {
            // Auch bei bestandenem Skill-Check 35% Risiko selbst erwischt zu werden!
            if (Math.random() < 0.35) {
              playSound("siren");
              await updatePlayer(me.uid, { energy: curEn - 5, jailUntil: Date.now() + 75000 });
              await addEvent(`🚔 ${me.name} wurde beim Bust-Versuch für ${target.name} selbst verhaftet!`);
              return showToast("Wachen haben euch bemerkt! Du sitzt 75s im Knast!", "err");
            }
            playSound("win");
            await updatePlayer(me.uid, { energy: curEn - 5, xp: (me.xp || 0) + 45 });
            await updatePlayer(targetUid, { jailUntil: 0 });
            await addEvent(`🔓 ${me.name} hat ${target.name} aus dem Knast gebustet!`);
            showToast(`${target.name} erfolgreich befreit! (+45 XP)`, "ok");
          },
          onFail: async () => {
            playSound("siren");
            await updatePlayer(me.uid, { energy: curEn - 5, jailUntil: Date.now() + 60000 });
            showToast("Bust verfehlt! Du sitzt 60s im Knast.", "err");
          }
        });
      }
    });
  } else if (activeSub === "crafting") {
    renderCraftingTableView({
      container,
      me,
      showToast,
      onCraftRecipe: async (rec, times = 1) => {
        const energyCost = 3 * times;
        const curEn = me.energy ?? 100;
        if (curEn < energyCost) return showToast(`${energyCost} Energy zum Craften benötigt!`, "err");
        for (const [mat, qty] of Object.entries(rec.recipe || {})) {
          const have = (me.resources?.[mat] || 0) + (me.intermediates?.[mat] || 0);
          if (have < qty * times) return showToast("Nicht genug Materialien!", "err");
        }
        const consumed = consumeRecipe(me, rec.recipe, times);
        const sk = addSkillXp(me, "crafting", 30 * times);
        const newXp = (me.xp || 0) + 15 * times;
        const patch = {
          ...consumed,
          energy: curEn - energyCost,
          rpgSkills: sk.rpgSkills,
          xp: newXp,
          level: Math.max(me.level || 1, calcLevelFromXp(newXp))
        };
        if (rec.resultType === "intermediate") {
          patch.intermediates = { ...(consumed.intermediates || {}), [rec.targetId]: (consumed.intermediates?.[rec.targetId] || 0) + (rec.qty || 1) * times };
        } else if (rec.resultType === "tool") {
          patch.inventory = { ...(me.inventory || {}), [rec.targetId]: (me.inventory?.[rec.targetId] || 0) + (rec.qty || 1) * times };
        } else if (rec.resultType === "drug") {
          patch.drugs = { ...(me.drugs || {}), [rec.targetId]: (me.drugs?.[rec.targetId] || 0) + (rec.qty || 1) * times };
        } else if (rec.resultType === "material_craft" && rec.craftDef) {
          const mc = rec.craftDef;
          if (mc.type === "ammo") patch.ammo = { ...(me.ammo || {}), [mc.targetId]: (me.ammo?.[mc.targetId] || 0) + mc.qty * times };
          else if (mc.type === "med") patch.meds = { ...(me.meds || {}), [mc.targetId]: (me.meds?.[mc.targetId] || 0) + mc.qty * times };
          else if (mc.type === "equip") {
            const ownedList = [...new Set([...(me.ownedGear?.[mc.slot] || []), ...(me.loadout?.[mc.slot] ? [me.loadout[mc.slot]] : []), mc.targetId])];
            patch.ownedGear = { ...(me.ownedGear || {}), [mc.slot]: ownedList };
            patch.loadout = { ...(me.loadout || {}), [mc.slot]: mc.targetId };
          } else if (mc.type === "rig") patch.miningRigs = { ...(me.miningRigs || {}), [mc.targetId]: (me.miningRigs?.[mc.targetId] || 0) + mc.qty * times };
        }
        playSound("win");
        await updatePlayer(me.uid, patch);
        showToast(`🔨 ${times}× ${rec.name} gecraftet! (-${energyCost} Energy, +${30 * times} Crafting-XP, +${15 * times} XP)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      }
    });
  } else if (activeSub === "mega_heists") {
    const heistCd = Math.max(0, Math.ceil(((me.megaHeistCooldownUntil || 0) - Date.now()) / 1000));
    const megaList = [
      { id: "mh_casino", name: "🎰 Casino-Tresor Coup", nerve: 12, diff: 2, jailSec: 120, req: ["getawayCar"], minPay: 18000, maxPay: 42000, desc: "Knacke den VIP-Tresorraum der Hafen-Insel." },
      { id: "mh_museum", name: "🖼️ Staatsmuseum-Raub", nerve: 15, diff: 2, jailSec: 180, req: ["getawayCar", "hackKit"], minPay: 45000, maxPay: 95000, desc: "Deaktiviere Laser & stiehl unbezahlbare Meisterwerke." },
      { id: "mh_goldtrain", name: "🚂 Zentralbank-Goldzug", nerve: 20, diff: 3, jailSec: 240, req: ["getawayCar", "hackKit", "explosivePack"], minPay: 110000, maxPay: 240000, desc: "Der ultimative Coup! Hohes Haft-Risiko (4 Min. Knast)." }
    ];
    container.innerHTML = `
      <div class="how-to-box">
        <strong>ℹ️ So funktionieren Mega-Heists:</strong>
        <span>Hier verdienst du die ersten <b>Millionen (€)</b>! Du brauchst Vorbereitungs-Werkzeuge aus der Werkbank, viel Nerve und musst einen schweren Skill-Check bestehen. Bei Fehlschlag drohen <b>2–4 Minuten Knast</b>!</span>
      </div>
      <div class="card">
        <div class="card-head">
          <h4>💎 Mega-Heists (Millionen-Beute)</h4>
          <span class="badge">${heistCd > 0 ? `⏳ Cooldown: ${heistCd}s` : "✅ Bereit"}</span>
        </div>
        <div class="torn-grid-3" style="margin-top:10px">
          ${megaList.map((mh) => {
            const hasTools = mh.req.every((t) => (me.inventory?.[t] || 0) >= 1);
            const toolNames = mh.req.map((t) => `${TOOLS[t]?.name || t} (${me.inventory?.[t] || 0}/1)`).join(", ");
            return `
              <div class="torn-mini-card">
                <div class="card-head"><strong>${mh.name}</strong><span class="badge">-${mh.nerve} Nerve</span></div>
                <p class="muted" style="font-size:0.82rem;margin:6px 0">${mh.desc}</p>
                <div class="mono" style="font-size:0.78rem;color:#4ade80">💰 ${mh.minPay.toLocaleString("de-DE")} – ${mh.maxPay.toLocaleString("de-DE")} €</div>
                <div class="muted" style="font-size:0.76rem;margin:4px 0;color:${hasTools ? "#cbd5e1" : "#f87171"}">Benötigt: ${toolNames}</div>
                <div class="muted" style="font-size:0.74rem;margin-bottom:8px">🚨 Fehlschlag: ${mh.jailSec}s Knast</div>
                <button type="button" class="btn btn-primary btn-sm btn-start-mega-heist" data-id="${mh.id}" ${!hasTools || heistCd > 0 ? "disabled" : ""}>
                  ${heistCd > 0 ? `Warten (${heistCd}s)` : !hasTools ? "Tools fehlen" : "🚀 Mega-Heist starten"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
    container.querySelectorAll(".btn-start-mega-heist").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mh = megaList.find((x) => x.id === btn.dataset.id);
        if (!mh) return;
        if (Date.now() < (me.megaHeistCooldownUntil || 0)) return showToast("Mega-Heist noch im Cooldown!", "err");
        const curNv = me.nerve ?? 30;
        if (curNv < mh.nerve) return showToast(`${mh.nerve} Nerve benötigt!`, "err");
        if (!mh.req.every((t) => (me.inventory?.[t] || 0) >= 1)) return showToast("Vorbereitungs-Tools fehlen!", "err");
        openSkillChallenge({
          title: `${mh.name} (-${mh.nerve} Nerve)`,
          difficulty: mh.diff,
          mode: mh.diff === 3 ? "hack" : "lockpick",
          onSuccess: async () => {
            const gain = Math.round(mh.minPay + Math.random() * (mh.maxPay - mh.minPay));
            const inv = { ...(me.inventory || {}) };
            if (inv.explosivePack) inv.explosivePack = Math.max(0, inv.explosivePack - 1);
            playSound("win");
            await updatePlayer(me.uid, {
              nerve: curNv - mh.nerve,
              cash: (me.cash || 0) + gain,
              inventory: inv,
              blackCrates: (me.blackCrates || 0) + 1,
              heat: Math.min(100, (me.heat || 0) + 18),
              megaHeistCooldownUntil: Date.now() + 90000,
              xp: (me.xp || 0) + 250 * mh.diff
            });
            await addEvent(`💎 ${me.name} zieht "${mh.name}" durch und erbeutet ${gain.toLocaleString("de-DE")} €!`);
            showToast(`MEGA-HEIST GEGLÜCKT! +${gain.toLocaleString("de-DE")} € + 1× 📦 Schwarze Kiste!`, "ok");
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("siren");
            await updatePlayer(me.uid, {
              nerve: curNv - mh.nerve,
              megaHeistCooldownUntil: Date.now() + 90000,
              jailUntil: Date.now() + mh.jailSec * 1000,
              heat: Math.min(100, (me.heat || 0) + 25)
            });
            await addEvent(`🚨 ${me.name} wurde bei "${mh.name}" geschnappt (${mh.jailSec}s Knast)!`);
            showToast(`🚨 Geschnappt! ${mh.jailSec}s Knast!`, "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      });
    });
  } else if (activeSub === "heat_lawyer") {
    const heat = Math.round(me.heat || 0);
    const heatJailBonusPct = Math.round((heat / 100) * 35);
    container.innerHTML = `
      <div class="how-to-box">
        <strong>ℹ️ Polizei-Fahndung &amp; Anwalt:</strong>
        <span>Verbrechen &amp; Mega-Heists erhöhen deinen Heat. Je höher dein Heat, desto höher deine <b>Knast-Chance</b> (+${heatJailBonusPct}% aktuell). Heat sinkt mit der Zeit langsam von selbst!</span>
      </div>
      <div class="card">
        <div class="card-head">
          <h4>🚔 Aktueller Heat &amp; Fahndungsdruck</h4>
          <span class="badge">${heat}% Heat (+${heatJailBonusPct}% Knast-Chance)</span>
        </div>
        <div class="hud-bar" style="height:12px;margin:10px 0">
          <div class="hud-bar-fill" style="width:${heat}%;background:${heat >= 80 ? "#ef4444" : heat >= 40 ? "#f59e0b" : "#22c55e"}"></div>
        </div>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn btn-primary btn-sm" id="btn-heat-hide" ${heat <= 0 ? "disabled" : ""}>🕶️ Im Versteck untertauchen (1.500 € → -25% Heat)</button>
          <button class="btn btn-gold btn-sm" id="btn-heat-lawyer" ${heat <= 0 ? "disabled" : ""}>⚖️ Top-Anwalt anheuern (12.000 € → -65% Heat)</button>
        </div>
      </div>
    `;
    document.getElementById("btn-heat-hide")?.addEventListener("click", async () => {
      const spent = spendMoney(me, 1500);
      if (!spent) return showToast("1.500 € benötigt!", "err");
      const newHeat = Math.max(0, heat - 25);
      playSound("click");
      await updatePlayer(me.uid, { ...spent, heat: newHeat });
      showToast(`🕶️ Untergetaucht! Fahndung auf ${newHeat}% gesenkt.`, "ok");
    });
    document.getElementById("btn-heat-lawyer")?.addEventListener("click", async () => {
      const spent = spendMoney(me, 12000);
      if (!spent) return showToast("12.000 € benötigt!", "err");
      const newHeat = Math.max(0, heat - 65);
      playSound("win");
      await updatePlayer(me.uid, { ...spent, heat: newHeat });
      showToast(`⚖️ Top-Anwalt hat Akten geschreddert! Fahndung auf ${newHeat}% gesenkt.`, "ok");
    });
  } else if (activeSub === "bank") {
    const cash = Math.round(me.cash || 0);
    const bank = Math.round(me.bank || 0);
    const cayman = Math.round(me.caymanBank || 0);
    const hackCd = Math.max(0, Math.ceil(((me.bankHackCooldownUntil || 0) - Date.now()) / 1000));
    container.innerHTML = `
      <div class="how-to-box">
        <strong>ℹ️ City-Bank vs. Cayman Islands:</strong>
        <span>Die <b>City-Bank</b> schützt dein Geld vor normalen Straßen-Überfällen — aber Top-Hacker können den City-Bank-Tresor anzapfen! Nur dein <b>Cayman Islands Offshore-Konto</b> (am Flughafen) ist zu <b>100% unknackbar</b>.</span>
      </div>
      <div class="card">
        <div class="card-head">
          <h2>🏦 Neon-City Bank</h2>
          <span class="badge">Cayman Safe: ${cayman.toLocaleString("de-DE")} €</span>
        </div>
        <div class="torn-grid-2" style="margin:12px 0">
          <div class="torn-mini-card">
            <div class="muted">Bargeld (auf der Hand)</div>
            <strong class="mono" style="font-size:1.3rem">${cash.toLocaleString("de-DE")} €</strong>
          </div>
          <div class="torn-mini-card">
            <div class="muted">City-Bank Guthaben (leicht angreifbar)</div>
            <strong class="mono" style="font-size:1.3rem;color:#4ade80">${bank.toLocaleString("de-DE")} €</strong>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn btn-primary" id="bank-deposit-all-btn" ${cash <= 0 ? "disabled" : ""}>📥 Alles einzahlen (${cash.toLocaleString("de-DE")} €)</button>
          <button class="btn btn-ghost" id="bank-withdraw-all-btn" ${bank <= 0 ? "disabled" : ""}>📤 Alles abheben (${bank.toLocaleString("de-DE")} €)</button>
          <button class="btn btn-danger" id="bank-vault-hack-btn" ${hackCd > 0 ? "disabled" : ""}>💻 ${hackCd > 0 ? `Tresor-Hack (${hackCd}s)` : "City-Bank-Tresor hacken (-15 Nerve)"}</button>
        </div>
      </div>
    `;
    document.getElementById("bank-deposit-all-btn")?.addEventListener("click", async () => {
      if (cash <= 0) return;
      playSound("coin");
      await updatePlayer(me.uid, { cash: 0, bank: bank + cash });
      showToast(`${cash.toLocaleString("de-DE")} € in die City-Bank eingezahlt!`, "ok");
    });
    document.getElementById("bank-withdraw-all-btn")?.addEventListener("click", async () => {
      if (bank <= 0) return;
      playSound("coin");
      await updatePlayer(me.uid, { cash: cash + bank, bank: 0 });
      showToast(`${bank.toLocaleString("de-DE")} € abgehoben!`, "ok");
    });
    document.getElementById("bank-vault-hack-btn")?.addEventListener("click", () => {
      if (Date.now() < (me.bankHackCooldownUntil || 0)) return showToast("Tresor-Hack noch im Cooldown!", "err");
      const curNv = me.nerve ?? 30;
      if (curNv < 15) return showToast("15 Nerve benötigt!", "err");
      openSkillChallenge({
        title: "💻 City-Bank Tresor-Hack (-15 Nerve)",
        difficulty: 3,
        mode: "hack",
        onSuccess: async () => {
          const richTargets = Object.values(st.players || {}).filter((p) => p.uid !== me.uid && (p.bank || 0) >= 50000);
          let stolenTotal = 0;
          for (const t of richTargets) {
            const take = Math.min(250000, Math.round((t.bank || 0) * 0.05));
            if (take > 0) {
              stolenTotal += take;
              await updatePlayer(t.uid, { bank: Math.max(0, (t.bank || 0) - take) });
            }
          }
          if (stolenTotal === 0) stolenTotal = 18000 + Math.floor(Math.random() * 25000);
          playSound("win");
          await updatePlayer(me.uid, {
            nerve: curNv - 15,
            cash: (me.cash || 0) + stolenTotal,
            bankHackCooldownUntil: Date.now() + 180000,
            heat: Math.min(100, (me.heat || 0) + 20)
          });
          await addEvent(`💻 ${me.name} hat die City-Bank gehackt und ${stolenTotal.toLocaleString("de-DE")} € erbeutet!`);
          showToast(`💻 Bank-Hack geglückt! +${stolenTotal.toLocaleString("de-DE")} €!`, "ok");
        },
        onFail: async () => {
          playSound("siren");
          await updatePlayer(me.uid, {
            nerve: curNv - 15,
            bankHackCooldownUntil: Date.now() + 180000,
            jailUntil: Date.now() + 150000
          });
          showToast("🚨 Bank-Firewall ausgelöst! 150s Knast!", "err");
        }
      });
    });
  } else if (activeSub === "economy" || activeSub === "resources" || activeSub === "dealer") {
    renderEconomyView({
      container,
      me,
      section: activeSub === "resources" ? "resources" : activeSub === "dealer" ? "dealer" : "all",
      onGather: async (spotId, isBig = false) => {
        const enCost = isBig ? 12 : 5;
        const curEn = me.energy ?? 100;
        if (curEn < enCost) return showToast(`Nicht genug Energy (${enCost} benötigt)!`, "err");
        const gatherLvl = getSkillLevel(me, "gathering");
        openSkillChallenge({
          title: isBig ? "⚡ Große Rohstoff-Expedition (-12 Energy)" : "⛏️ Rohstoffe abbauen (-5 Energy)",
          difficulty: isBig ? 2 : 1,
          onSuccess: async () => {
            const drop = resolveGather(spotId, gatherLvl, isBig);
            if (!drop) return;
            const resources = { ...(me.resources || {}) };
            const summary = [];
            for (const item of drop.items) {
              resources[item.dropId] = (resources[item.dropId] || 0) + item.qty;
              summary.push(`+${item.qty} ${item.name}`);
            }
            const xpGain = isBig ? 55 : 25;
            const sk = addSkillXp(me, "gathering", xpGain);
            playSound("coin");
            await updatePlayer(me.uid, { energy: curEn - enCost, resources, rpgSkills: sk.rpgSkills });
            showToast(`${summary.join(", ")} gesammelt! (+${xpGain} Sammeln-XP${sk.leveledUp ? ` · 🎉 Lvl ${sk.newLevel}!` : ""})`, "ok");
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - enCost });
            showToast(`Abbau verfehlt! -${enCost} Energy, keine Rohstoffe.`, "err");
          }
        });
      },
      onBuySupplier: async (supId) => {
        const sup = SUPPLIERS[supId];
        const spent = spendMoney(me, sup.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const suppliers = { ...(me.suppliers || {}) };
        suppliers[supId] = (suppliers[supId] || 0) + 1;
        await updatePlayer(me.uid, { ...spent, suppliers });
        showToast(`${sup.name} gekauft!`, "ok");
      },
      onCraftIntermediate: async (interId) => {
        const reqLvl = getCraftReqLevel(interId);
        if (getSkillLevel(me, "crafting") < reqLvl) return showToast(`Benötigt Crafting-Skill Level ${reqLvl}!`, "err");
        const curEn = me.energy ?? 100;
        if (curEn < 3) return showToast("Nicht genug Energy (3 benötigt)!", "err");
        const inter = INTERMEDIATES[interId];
        if (!canAffordRecipe(me, inter.recipe)) return showToast("Rohstoffe fehlen!", "err");
        const { resources, intermediates } = consumeRecipe(me, inter.recipe);
        intermediates[interId] = (intermediates[interId] || 0) + 1;
        const sk = addSkillXp(me, "crafting", 35);
        playSound("coin");
        await updatePlayer(me.uid, { energy: curEn - 3, resources, intermediates, rpgSkills: sk.rpgSkills });
        showToast(`${inter.name} hergestellt! (+35 Crafting-XP${sk.leveledUp ? ` · 🎉 Crafting Lvl ${sk.newLevel}!` : ""})`, "ok");
      },
      onCraftTool: async (toolId) => {
        const reqLvl = getCraftReqLevel(toolId);
        if (getSkillLevel(me, "crafting") < reqLvl) return showToast(`Benötigt Crafting-Skill Level ${reqLvl}!`, "err");
        const curEn = me.energy ?? 100;
        if (curEn < 3) return showToast("Nicht genug Energy (3 benötigt)!", "err");
        const tool = TOOLS[toolId];
        if (!canAffordRecipe(me, tool.recipe)) return showToast("Materialien fehlen!", "err");
        const { resources, intermediates } = consumeRecipe(me, tool.recipe);
        const inventory = { ...(me.inventory || {}) };
        inventory[toolId] = (inventory[toolId] || 0) + 1;
        const sk = addSkillXp(me, "crafting", 45);
        playSound("coin");
        await updatePlayer(me.uid, { energy: curEn - 3, resources, intermediates, inventory, rpgSkills: sk.rpgSkills });
        showToast(`${tool.name} gecraftet! (+45 Crafting-XP${sk.leveledUp ? ` · 🎉 Crafting Lvl ${sk.newLevel}!` : ""})`, "ok");
      },
      onBuyMiningRig: async (rigId) => {
        const rig = MINING_RIGS[rigId];
        const spent = spendMoney(me, rig.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const miningRigs = { ...(me.miningRigs || {}) };
        miningRigs[rigId] = (miningRigs[rigId] || 0) + 1;
        await updatePlayer(me.uid, { ...spent, miningRigs });
        showToast(`${rig.name} installiert!`, "ok");
      },
      onSellCrypto: async () => {
        const coins = me.cryptoCoins || 0;
        const cashGain = Math.round(coins * 45);
        if (cashGain <= 0) return;
        await updatePlayer(me.uid, { cryptoCoins: 0, cash: (me.cash || 0) + cashGain });
        showToast(`Coins für +${cashGain.toLocaleString("de-DE")} € verkauft!`, "ok");
      },
      onCraftMaterial: async (mcId) => {
        const mc = MATERIAL_CRAFTABLES.find((x) => x.id === mcId);
        if (!mc) return;
        if (getSkillLevel(me, "crafting") < mc.reqLvl) return showToast(`Benötigt Crafting Lvl ${mc.reqLvl}!`, "err");
        const curEn = me.energy ?? 100;
        if (curEn < 3) return showToast("3 Energy benötigt!", "err");
        if (!canAffordRecipe(me, mc.recipe)) return showToast("Rohstoffe fehlen!", "err");
        const { resources, intermediates } = consumeRecipe(me, mc.recipe);
        const sk = addSkillXp(me, "crafting", 50);
        const patch = { energy: curEn - 3, resources, intermediates, rpgSkills: sk.rpgSkills };
        if (mc.type === "ammo") patch.ammo = { ...(me.ammo || {}), [mc.targetId]: (me.ammo?.[mc.targetId] || 0) + mc.qty };
        if (mc.type === "med") patch.meds = { ...(me.meds || {}), [mc.targetId]: (me.meds?.[mc.targetId] || 0) + mc.qty };
        if (mc.type === "equip") patch.loadout = { ...(me.loadout || {}), [mc.slot]: mc.targetId };
        if (mc.type === "rig") patch.miningRigs = { ...(me.miningRigs || {}), [mc.targetId]: (me.miningRigs?.[mc.targetId] || 0) + mc.qty };
        playSound("win");
        await updatePlayer(me.uid, patch);
        showToast(`⚒️ ${mc.name} aus Rohstoffen gecraftet! (+50 Crafting-XP)`, "ok");
      },
      onSellDrugNpc: async (drugId) => {
        const d = DRUGS[drugId];
        if (!d || (me.drugs?.[drugId] || 0) < 1) return;
        const drugs = { ...(me.drugs || {}), [drugId]: me.drugs[drugId] - 1 };
        const price = Math.max(10, Math.round(d.cost * 0.20));
        playSound("coin");
        await updatePlayer(me.uid, { drugs, cash: (me.cash || 0) + price });
        showToast(`💊 ${d.name} im Notverkauf an NPC-Dealer (+${price.toLocaleString("de-DE")} € · Tipp: Spieler-Marktplatz zahlt 6× mehr!)`, "warn");
      },
      onSellDrugMarket: async (drugId) => {
        const d = DRUGS[drugId];
        if (!d || (me.drugs?.[drugId] || 0) < 1) return;
        const drugs = { ...(me.drugs || {}), [drugId]: me.drugs[drugId] - 1 };
        const price = Math.round(d.cost * 1.25);
        await updatePlayer(me.uid, { drugs });
        await createMarketListing({ sellerUid: me.uid, sellerName: me.name, itemKey: drugId, itemName: d.name, price });
        playSound("coin");
        showToast(`💊 ${d.name} für ${price} € auf den Marktplatz gestellt!`, "ok");
      },
      onSellLoot: async (lootId) => {
        const item = LOOT_ITEMS[lootId];
        if ((me.loot?.[lootId] || 0) < 1) return;
        const loot = { ...(me.loot || {}) };
        loot[lootId] -= 1;
        const pawnVal = Math.max(15, Math.round(item.value * 0.25));
        await updatePlayer(me.uid, { loot, cash: (me.cash || 0) + pawnVal });
        showToast(`${item.name} im Pfandhaus für +${pawnVal.toLocaleString("de-DE")} € verkauft (25% Schrottpreis).`, "warn");
      },
      onMeltLoot: async (lootId) => {
        const item = LOOT_ITEMS[lootId];
        if ((me.loot?.[lootId] || 0) < 1 || !item.meltGold) return;
        const loot = { ...(me.loot || {}) };
        loot[lootId] -= 1;
        const resources = { ...(me.resources || {}) };
        resources.gold = (resources.gold || 0) + item.meltGold;
        await updatePlayer(me.uid, { loot, resources });
        showToast(`${item.name} zu +${item.meltGold}g Gold eingeschmolzen!`, "ok");
      }
    });
  } else if (activeSub === "combat" || activeSub === "gym" || activeSub === "arsenal" || activeSub === "pvp") {
    renderCombatView({
      container,
      me,
      players: st.players,
      onTrainStat: async (stat) => {
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("Nicht genug Energy (5 benötigt)!", "err");
        const gym = GYMS.find((g) => g.id === (me.gym || "backyard")) || GYMS[0];
        const spent = spendMoney(me, gym.trainCost);
        if (!spent) return showToast("Nicht genug Geld fürs Training!", "err");
        const eduMult = (me.courses || []).includes("edu_sport") ? 1.1 : 1.0;
        const trainerMult = me.hasPersonalTrainer ? 1.35 : 1.0;
        const happyMult = getHappyBonusMult(me);
        const addPen = (me.addiction || 0) >= 25 ? 0.8 : 1.0;
        const evMult = getActiveCityEvent().id === "gym_hour" ? 1.35 : 1.0;
        const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
        const gain = Number((2 * gym.mult * eduMult * trainerMult * happyMult * addPen * evMult).toFixed(1));
        stats[stat] = Number((stats[stat] + gain).toFixed(1));
        const nextHappy = Math.max(100, (me.happy ?? 150) - 15);
        const newXp = (me.xp || 0) + 18;
        const newLevel = Math.max(me.level || 1, calcLevelFromXp(newXp));
        playSound("click");
        await updatePlayer(me.uid, { ...spent, energy: curEn - 5, stats, happy: nextHappy, xp: newXp, level: newLevel });
        showToast(`${stat.toUpperCase()} +${gain} trainiert!${evMult > 1 ? " (🏋️ Happy-Hour +35%!)" : ""} (Happy-Boost ${happyMult.toFixed(2)}× · -5 En)`, "ok");
      },
      onHireTrainer: async () => {
        if (me.hasPersonalTrainer) return;
        const spent = spendMoney(me, 25000);
        if (!spent) return showToast("25.000 € für Personal-Trainer benötigt!", "err");
        playSound("win");
        await updatePlayer(me.uid, { ...spent, hasPersonalTrainer: true });
        showToast("🏋️ Personal-Trainer eingestellt! (+35% Gym-Gains dauerhaft)", "ok");
      },
      onBuyUseHappy: async (itemId) => {
        const h = HAPPY_ITEMS[itemId];
        if (!h) return;
        const spent = spendMoney(me, h.cost);
        if (!spent) return showToast(`Nicht genug Geld (${h.cost.toLocaleString("de-DE")} € benötigt)!`, "err");
        const nextHappy = Math.min(10000, (me.happy ?? 150) + h.happy);
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, happy: nextHappy });
        showToast(`😊 ${h.name} genutzt! Happy jetzt bei ${nextHappy.toLocaleString("de-DE")}!`, "ok");
      },
      onUpgradeWeapon: async () => {
        const curLv = me.weaponUpgrades?.primary || 0;
        if (!me.loadout?.primary) return showToast("Erst eine Primärwaffe ausrüsten!", "err");
        if (curLv >= 5) return showToast("Maximales Upgrade (+5) erreicht!", "err");
        const cost = (curLv + 1) * 25000;
        const spent = spendMoney(me, cost);
        if (!spent) return showToast(`${cost.toLocaleString("de-DE")} € benötigt!`, "err");
        const weaponUpgrades = { ...(me.weaponUpgrades || {}), primary: curLv + 1 };
        playSound("win");
        await updatePlayer(me.uid, { ...spent, weaponUpgrades });
        showToast(`⬆️ Primärwaffe auf +${curLv + 1} aufgewertet (+${(curLv + 1) * 12}% DMG)!`, "ok");
      },
      onFightNpcBoss: async (npcId) => {
        const boss = NPC_BOSSES.find((b) => b.id === npcId);
        if (!boss) return;
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("10 Energy benötigt!", "err");
        await updatePlayer(me.uid, { energy: curEn - 10 });
        startTurnFight(me, { ...boss, isNpc: true });
        renderTornHub({ getState, showToast, force: true });
      },
      onUnlockGym: async (gymId) => {
        const gym = GYMS.find((g) => g.id === gymId);
        const spent = spendMoney(me, gym.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, gym: gymId });
        showToast(`${gym.name} freigeschaltet!`, "ok");
      },
      onBuyAmmo: async (ammoId) => {
        const am = AMMO_TYPES[ammoId];
        if (!am) return;
        const spent = spendMoney(me, am.cost * 10);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const ammo = { ...(me.ammo || {}), [ammoId]: (me.ammo?.[ammoId] || 0) + 10 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, ammo });
        showToast(`+10× ${am.name} gekauft!`, "ok");
      },
      onBuyMod: async (modId) => {
        const mod = WEAPON_MODS[modId];
        if (!mod) return;
        const spent = spendMoney(me, mod.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const weaponMods = { ...(me.weaponMods || {}), [modId]: true };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, weaponMods });
        showToast(`Waffen-Mod "${mod.name}" installiert!`, "ok");
      },
      onBuyEquip: async (slot, id) => {
        const map = { primary: WEAPONS_PRIMARY, melee: WEAPONS_MELEE, throwable: WEAPONS_THROWABLE, body: ARMOR_BODY, helmet: ARMOR_HELMET };
        const item = map[slot]?.[id];
        if (!item) return;
        const ownedList = [...new Set([...(me.ownedGear?.[slot] || []), ...(me.loadout?.[slot] ? [me.loadout[slot]] : [])])];
        if (ownedList.includes(id)) {
          const loadout = { ...(me.loadout || {}), [slot]: id };
          playSound("click");
          await updatePlayer(me.uid, { loadout });
          return showToast(`${item.name} aus dem Schrank ausgerüstet!`, "ok");
        }
        const STARTER_GEAR_IDS = new Set(["pistol", "knuckles", "knife", "leather", "moto", "flashbang", "smoke"]);
        if (!STARTER_GEAR_IDS.has(id)) {
          return showToast("Nur Starter-Waffen im NPC-Shop! Bessere Ausrüstung gibt's an der Werkbank oder am Spieler-Marktplatz.", "err");
        }
        const spent = spendMoney(me, item.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const loadout = { ...(me.loadout || {}), [slot]: id };
        const ownedGear = { ...(me.ownedGear || {}), [slot]: [...new Set([...ownedList, id])] };
        const rarity = slot === "primary" ? WEAPON_RARITIES[Math.floor(Math.random() * WEAPON_RARITIES.length)].name : me.weaponRarity;
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, loadout, ownedGear, weaponRarity: rarity || "Normal" });
        showToast(`${item.name} gekauft & ausgerüstet!`, "ok");
      },
      onBuyMed: async (id) => {
        const m = MEDS[id];
        const spent = spendMoney(me, m.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const meds = { ...(me.meds || {}), [id]: (me.meds?.[id] || 0) + 1 };
        await updatePlayer(me.uid, { ...spent, meds });
        showToast(`${m.name} gekauft!`, "ok");
      },
      onUseMed: async (id) => {
        const m = MEDS[id];
        if ((me.meds?.[id] || 0) < 1) return;
        const meds = { ...(me.meds || {}), [id]: me.meds[id] - 1 };
        const hp = Math.min(100, (me.hp ?? 100) + m.heal);
        const addiction = Math.max(0, (me.addiction || 0) - (m.addictionReduce || 0));
        await updatePlayer(me.uid, { meds, hp, addiction, hospitalUntil: 0 });
        showToast(`${m.name} genutzt! HP: ${hp}/100`, "ok");
      },
      onBuyDrug: async (id) => {
        const d = DRUGS[id];
        const spent = spendMoney(me, d.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const drugs = { ...(me.drugs || {}), [id]: (me.drugs?.[id] || 0) + 1 };
        await updatePlayer(me.uid, { ...spent, drugs });
        showToast(`${d.name} gekauft!`, "ok");
      },
      onUseDrug: async (id) => {
        const d = DRUGS[id];
        if ((me.drugs?.[id] || 0) < 1) return;
        if (me.drugCooldownUntil && me.drugCooldownUntil > Date.now()) {
          return showToast("Drogen-Cooldown noch aktiv!", "err");
        }
        const drugs = { ...(me.drugs || {}), [id]: me.drugs[id] - 1 };
        if (Math.random() < d.odChance) {
          playSound("siren");
          await updatePlayer(me.uid, { drugs, hp: 10, energy: 0, hospitalUntil: Date.now() + 180000, drugCooldownUntil: Date.now() + DRUG_COOLDOWN_MS });
          return showToast(`Überdosis! Energy auf 0 & 180s Krankenhaus.`, "err");
        }
        const nextHappy = Math.min(10000, (me.happy ?? 150) + (d.happyGain || 150));
        const patch = { drugs, happy: nextHappy, addiction: Math.min(100, (me.addiction || 0) + d.addiction), drugCooldownUntil: Date.now() + DRUG_COOLDOWN_MS };
        if (id === "xanax") {
          patch.energy = (me.energy ?? 100) + 75;
          showToast(`Xanax genommen! +75 Energy & +${d.happyGain || 700} Happy!`, "ok");
        } else {
          const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
          stats.str = Number((stats.str + 3 * d.gymBoost).toFixed(1));
          patch.stats = stats;
          showToast(`${d.name} genommen! +Strength & +${d.happyGain || 150} Happy!`, "ok");
        }
        playSound("win");
        await updatePlayer(me.uid, patch);
      },
      onStartFight: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("Nicht genug Energy (10 benötigt)!", "err");
        await updatePlayer(me.uid, { energy: curEn - 10 });
        startTurnFight(me, target);
        renderTornHub({ getState, showToast, force: true });
      },
      onFightMove: async (move) => {
        const f = getActiveFight();
        if (!f || f.won) return;
        if (move === "flee") {
          clearTurnFight();
          showToast("Du bist aus dem Kampf geflohen!", "warn");
          return renderTornHub({ getState, showToast, force: true });
        }
        const target = st.players[f.targetUid];
        const eq = me.loadout || {};
        let dmg = 10 + Math.round((me.stats?.str || 10) * 0.4);
        let label = "Fäuste";
        let modDmg = 0;
        for (const [mId, has] of Object.entries(me.weaponMods || {})) {
          if (has && WEAPON_MODS[mId]) modDmg += WEAPON_MODS[mId].dmgBonus;
        }

        if (move === "primary" && eq.primary) {
          const w = WEAPONS_PRIMARY[eq.primary];
          const ammoType = w.ammoType || "standard";
          if ((me.ammo?.[ammoType] || 0) < 1) return showToast(`Keine ${AMMO_TYPES[ammoType].name} mehr!`, "err");
          const ammo = { ...(me.ammo || {}), [ammoType]: me.ammo[ammoType] - 1 };
          const dur = Math.max(0, (me.weaponDurability?.primary ?? 100) - 3);
          const weaponDurability = { ...(me.weaponDurability || { primary: 100, melee: 100 }), primary: dur };
          await updatePlayer(me.uid, { ammo, weaponDurability });
          const durMult = dur <= 0 ? 0.2 : dur < 30 ? 0.55 : 1.0;
          const upgMult = 1 + (me.weaponUpgrades?.primary || 0) * 0.12;
          dmg = Math.round((w.dmg * upgMult + modDmg + (me.stats?.str || 10) * 0.5) * AMMO_TYPES[ammoType].dmgMult * durMult);
          label = `${w.name}${dur <= 0 ? " (KAPUTT!)" : dur < 30 ? " (Abgenutzt)" : ""}`;
        } else if (move === "secondary") {
          dmg = Math.round(14 + modDmg * 0.5 + (me.stats?.str || 10) * 0.35);
          label = "Backup-Pistole";
        } else if (move === "melee" && eq.melee) {
          const w = WEAPONS_MELEE[eq.melee];
          const dur = Math.max(0, (me.weaponDurability?.melee ?? 100) - 3);
          const weaponDurability = { ...(me.weaponDurability || { primary: 100, melee: 100 }), melee: dur };
          await updatePlayer(me.uid, { weaponDurability });
          const durMult = dur <= 0 ? 0.25 : dur < 30 ? 0.6 : 1.0;
          dmg = Math.round((w.dmg + (me.stats?.str || 10) * 0.45) * durMult);
          label = `${w.name}${dur <= 0 ? " (KAPUTT!)" : ""}`;
        } else if (move === "throwable" && eq.throwable) {
          const w = WEAPONS_THROWABLE[eq.throwable];
          dmg = Math.round(w.dmg + 15);
          label = w.name;
          if (w.effect === "stun") f.enemyStunned = true;
          if (w.effect === "evade") f.myEvade = true;
          if (w.effect === "breach") f.enemyArmorBroken = true;
          const loadout = { ...(me.loadout || {}), throwable: null };
          await updatePlayer(me.uid, { loadout });
        } else if (move === "adrenaline" && !f.adrenalineUsed) {
          f.adrenalineUsed = true;
          f.myHp = Math.min(100, f.myHp + 35);
          f.log.unshift(`💉 Adrenalin-Spritze genutzt! +35 HP (Jetzt ${f.myHp} HP).`);
          renderTornHub({ getState, showToast, force: true });
          return;
        }

        if (f.enemyArmorBroken) dmg = Math.round(dmg * 1.3);
        const isCrit = Math.random() < 0.15;
        if (isCrit) dmg = Math.round(dmg * 1.6);
        f.enemyHp = Math.max(0, f.enemyHp - dmg);
        f.log.unshift(`${isCrit ? "💥 KRITISCHER TREFFER! " : "🎯 "}Du triffst ${f.targetName} mit ${label} für ${dmg} Schaden!`);

        if (f.enemyHp <= 0) {
          f.won = true;
          f.log.unshift(f.isNpc ? `🏆 ${f.targetName} besiegt! Hol dir deine Beute (+${f.npcReward.toLocaleString("de-DE")} €)!` : `🏆 ${f.targetName} besiegt! Wähle: Ausrauben (50%), Krankenhaus (5 Min.), Haus-Einbruch oder Liegen lassen.`);
          playSound("win");
        } else if (f.enemyStunned) {
          f.enemyStunned = false;
          f.log.unshift(`⚡ ${f.targetName} ist betäubt und verpasst seinen Zug!`);
        } else {
          const evadeMult = f.myEvade ? 0.4 : 1.0;
          f.myEvade = false;
          const enemyStr = f.isNpc ? Math.round((f.npcPower || 80) * 0.28) : (target?.stats?.str || 10);
          const enDmg = Math.max(3, Math.round((12 + enemyStr * 0.25 - (me.stats?.def || 10) * 0.15) * evadeMult));
          f.myHp = Math.max(0, f.myHp - enDmg);
          f.log.unshift(`💥 ${f.targetName} kontert für ${enDmg} Schaden!`);
          if (f.myHp <= 0) {
            clearTurnFight();
            playSound("siren");
            await updatePlayer(me.uid, { hp: 10, hospitalUntil: Date.now() + 180000 });
            showToast(`Niederlage gegen ${f.targetName}! 3 Min. Krankenhaus.`, "err");
            return;
          }
        }
        renderTornHub({ getState, showToast, force: true });
      },
      onFinishFight: async (outcome) => {
        const f = getActiveFight();
        if (!f) return;
        const target = st.players[f.targetUid];
        clearTurnFight();
        const sk = addSkillXp(me, "combat", 45);
        if (outcome === "npc_claim" && f.isNpc) {
          const newXp = (me.xp || 0) + (f.npcXp || 50);
          const gotCrate = Math.random() < 0.45;
          playSound("win");
          await updatePlayer(me.uid, {
            cash: (me.cash || 0) + (f.npcReward || 1000),
            xp: newXp,
            level: Math.max(me.level || 1, calcLevelFromXp(newXp)),
            pvpWins: (me.pvpWins || 0) + 1,
            blackCrates: (me.blackCrates || 0) + (gotCrate ? 1 : 0),
            rpgSkills: sk.rpgSkills
          });
          showToast(`🏆 ${f.targetName} besiegt! +${(f.npcReward || 0).toLocaleString("de-DE")} € & +${f.npcXp} XP${gotCrate ? " + 1× 📦 Schwarze Kiste!" : ""}`, "ok");
        } else if (target) {
          const bountyClaim = target.bounty || 0;
          const isGangWar = Boolean(me.gangName && target.gangName && me.gangName !== target.gangName);
          const warPatch = isGangWar ? { gangWarPoints: (me.gangWarPoints || 0) + 10, gangBank: (me.gangBank || 0) + 2500 } : {};
          const arenaPatch = me.inArena ? { arenaPoints: (me.arenaPoints || 0) + 15 } : {};
          const warMsg = isGangWar ? " (+10 🔥 Kriegs-Punkte!)" : "";

          if (outcome === "mug") {
            const lossMult = target.houseUpgrades?.guard ? 0.35 : 0.50;
            const steal = Math.round((target.cash || 0) * lossMult) + bountyClaim;
            await updatePlayer(me.uid, { cash: (me.cash || 0) + steal, pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills, ...warPatch, ...arenaPatch });
            await updatePlayer(target.uid, { cash: Math.max(0, (target.cash || 0) - Math.round((target.cash || 0) * lossMult)), bounty: 0, hospitalUntil: Date.now() + 60000 });
            await addEvent(`💰 ${me.name} hat ${target.name} ausgeraubt (+${steal.toLocaleString("de-DE")} €)!${warMsg}`);
            showToast(`Ausgeraubt! +${steal.toLocaleString("de-DE")} €${warMsg}`, "ok");
          } else if (outcome === "hosp") {
            const hitmanClaim = target.hitmanBounty || 0;
            const totalHospCash = bountyClaim + hitmanClaim;
            await updatePlayer(me.uid, { cash: (me.cash || 0) + totalHospCash, pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills, ...warPatch, ...arenaPatch });
            await updatePlayer(target.uid, { bounty: 0, hitmanBounty: 0, hospitalUntil: Date.now() + 300000 });
            await addEvent(`🏥 ${me.name} hat ${target.name} für 5 Min. ins Krankenhaus geschickt!${totalHospCash ? ` (+${totalHospCash.toLocaleString("de-DE")} € Kopfgeld/Hitman)` : ""}${warMsg}`);
            showToast(`${target.name} liegt für 5 Min. im Krankenhaus!${hitmanClaim ? ` +${hitmanClaim.toLocaleString("de-DE")} € Hitman-Vertrag!` : ""}${warMsg}`, "ok");
          } else if (outcome === "raid") {
            if (target.houseUpgrades?.guard) {
              playSound("siren");
              await addEvent(`🚨 ${me.name} versuchte bei ${target.name} einzubrechen, aber die Wach-Zentrale schlug Alarm!`);
              showToast(`Einbruch abgewehrt! ${target.name} hat eine Wach-Zentrale!`, "err");
              return;
            }
            const alarmDmg = target.houseUpgrades?.alarm ? 20 : 0;
            const stealCash = Math.round((target.cash || 0) * 0.15) + 2500 + bountyClaim;
            const res = { ...(me.resources || {}), plants: (me.resources?.plants || 0) + 5, iron: (me.resources?.iron || 0) + 5 };
            playSound("win");
            await updatePlayer(me.uid, { cash: (me.cash || 0) + stealCash, hp: Math.max(10, (me.hp ?? 100) - alarmDmg), resources: res, pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills, ...warPatch, ...arenaPatch });
            if (bountyClaim > 0) await updatePlayer(target.uid, { bounty: 0 });
            await addEvent(`🏠 ${me.name} ist bei ${target.name} eingebrochen und hat Rohstoffe + ${stealCash.toLocaleString("de-DE")} € geplündert!${warMsg}`);
            showToast(`Haus-Einbruch geglückt! +${stealCash.toLocaleString("de-DE")} €${alarmDmg ? " (Alarmanlage: -20 HP)" : ""}${warMsg}`, "ok");
          } else {
            const newXp = (me.xp || 0) + 120;
            await updatePlayer(me.uid, { cash: (me.cash || 0) + bountyClaim, xp: newXp, level: Math.max(me.level || 1, calcLevelFromXp(newXp)), pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills, ...warPatch, ...arenaPatch });
            if (bountyClaim > 0) await updatePlayer(target.uid, { bounty: 0 });
            showToast(`Kampf beendet! +120 Bonus-XP${bountyClaim ? ` & +${bountyClaim.toLocaleString("de-DE")} € Kopfgeld` : ""}${warMsg}`, "ok");
          }
        }
      },
      onRevivePlayer: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const curEn = me.energy ?? 100;
        if (curEn < 25) return showToast("25 Energy für Revive benötigt!", "err");
        playSound("win");
        await updatePlayer(me.uid, { energy: curEn - 25, cash: (me.cash || 0) + 800, xp: (me.xp || 0) + 50 });
        await updatePlayer(targetUid, { hospitalUntil: 0, hp: 60 });
        await addEvent(`🚑 Dr. ${me.name} hat ${target.name} aus dem Krankenhaus wiederbelebt!`);
        showToast(`${target.name} wiederbelebt! (+800 € & +50 XP)`, "ok");
      },
      onSpy: async (targetUid) => {
        const target = st.players[targetUid];
        const spent = spendMoney(me, 500);
        if (!spent || !target) return showToast("500 € benötigt!", "err");
        await updatePlayer(me.uid, spent);
        showToast(`Spionage ${target.name}: Bargeld ${(target.cash || 0).toLocaleString("de-DE")} €, Kampfkraft ${calcBattlePower(target)}`, "ok");
      },
      onPlaceBounty: async (targetUid, amount = 10000) => {
        const target = st.players[targetUid];
        const amt = Math.max(1000, Number(amount) || 10000);
        const spent = spendMoney(me, amt);
        if (!spent || !target) return showToast(`${amt.toLocaleString("de-DE")} € benötigt!`, "err");
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { bounty: (target.bounty || 0) + amt });
        await addEvent(`🎯 ${amt.toLocaleString("de-DE")} € Kopfgeld auf ${target.name} ausgesetzt!`);
        showToast(`${amt.toLocaleString("de-DE")} € Kopfgeld auf ${target.name} ausgesetzt!`, "ok");
      },
      onJoinArena: async () => {
        if (me.inArena) return;
        const spent = spendMoney(me, 1000);
        if (!spent) return showToast("1.000 € Turnier-Gebühr benötigt!", "err");
        const curPool = Math.max(10000, Number(localStorage.getItem("cc_arena_pool") || 10000));
        localStorage.setItem("cc_arena_pool", String(curPool + 1000));
        playSound("win");
        await updatePlayer(me.uid, { ...spent, inArena: true, arenaPoints: me.arenaPoints || 0 });
        showToast("🎫 Für die Arena-Liga angemeldet! Sammle 100 Punkte durch PvP-Siege!", "ok");
      },
      onClaimArenaPrize: async () => {
        if (!me.inArena || (me.arenaPoints || 0) < 100) return showToast("100 Arena-Punkte benötigt!", "err");
        const pool = Math.max(10000, Number(localStorage.getItem("cc_arena_pool") || 10000));
        localStorage.setItem("cc_arena_pool", "10000");
        playSound("win");
        await updatePlayer(me.uid, { cash: (me.cash || 0) + pool, arenaPoints: 0, inArena: false });
        await addEvent(`🏆 ${me.name} gewinnt das Arena-Turnier und räumt ${pool.toLocaleString("de-DE")} € ab!`);
        showToast(`🏆 ARENA-TURNIER GEWONNEN! +${pool.toLocaleString("de-DE")} €!`, "ok");
      },
      onPlaceHitman: async (targetUid, amount = 15000) => {
        const target = st.players[targetUid];
        const amt = Math.max(5000, Number(amount) || 15000);
        const spent = spendMoney(me, amt);
        if (!spent || !target) return showToast(`${amt.toLocaleString("de-DE")} € für Hitman-Vertrag benötigt!`, "err");
        playSound("coin");
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { hitmanBounty: (target.hitmanBounty || 0) + amt });
        await addEvent(`🕵️ Ein anonymer Hitman-Vertrag (${amt.toLocaleString("de-DE")} €) wurde auf ${target.name} ausgesetzt!`);
        showToast(`🕵️ Geheimer Hitman-Vertrag auf ${target.name} aufgegeben!`, "ok");
      }
    });
    if (activeSub === "gym") filterCardsByHeading(container, ["Gym"]);
    if (activeSub === "arsenal") filterCardsByHeading(container, ["Arsenal", "Medizin"]);
    if (activeSub === "pvp") filterCardsByHeading(container, ["Rundenkampf", "Turnier", "Kopfgeld", "Hitman", "NPC-Unterwelt-Bosse", "PvP-Ziele"]);
  } else if (activeSub === "travel") {
    renderTravelView({
      container,
      me,
      onStartFlight: async (countryId) => {
        const c = TRAVEL_COUNTRIES[countryId];
        if (!c) return;
        if ((me.level || 1) < c.reqLvl) return showToast(`Flug nach ${c.name} erst ab Level ${c.reqLvl}!`, "err");
        const curEn = me.energy ?? 100;
        if (curEn < 15) return showToast("Nicht genug Energy (15 benötigt)!", "err");
        const hasAirstrip = Boolean(me.houseUpgrades?.airstrip || me.housing === "island");
        const airportDisc = hasGangPerk(me, "airport") ? 0.8 : 1.0;
        const effCost = hasAirstrip ? Math.round(c.cost * 0.5 * airportDisc) : Math.round(c.cost * airportDisc);
        const effMin = hasAirstrip ? Math.round(c.min * 0.65) : c.min;
        const spent = effCost > 0 ? spendMoney(me, effCost) : {};
        if (effCost > 0 && !spent) return showToast("Nicht genug Geld für den Flug!", "err");
        playSound("click");
        await updatePlayer(me.uid, {
          ...spent,
          energy: curEn - 15,
          travel: { status: "in_flight", country: countryId, arrivesAt: Date.now() + effMin * 60 * 1000, suitcase: me.travel?.suitcase || {} }
        });
        showToast(`Abflug nach ${c.name}! Flugzeit: ${effMin} Min.`, "ok");
      },
      onBuyAbroadItem: async () => {
        const c = TRAVEL_COUNTRIES[me.travel?.country];
        if (!c) return;
        const suitcase = { ...(me.travel?.suitcase || {}) };
        const total = Object.values(suitcase).reduce((a, b) => a + b, 0);
        if (total >= 10) return showToast("Reisekoffer (max. 10) voll!", "err");
        const spent = spendMoney(me, c.itemCost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        suitcase[c.id] = (suitcase[c.id] || 0) + 1;
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, travel: { ...me.travel, status: "abroad", suitcase } });
        showToast(`1× ${c.item} gekauft!`, "ok");
      },
      onBuyAbroadDrug: async () => {
        const c = TRAVEL_COUNTRIES[me.travel?.country];
        if (!c || !c.drugId) return;
        const spent = spendMoney(me, c.drugCost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const drugs = { ...(me.drugs || {}), [c.drugId]: (me.drugs?.[c.drugId] || 0) + 1 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, drugs });
        showToast(`1× günstiges ${c.drugId.toUpperCase()} gekauft!`, "ok");
      },
      onFlyHome: async () => {
        const c = TRAVEL_COUNTRIES[me.travel?.country];
        const smugLvl = getSkillLevel(me, "smuggling");
        const effRisk = c ? Math.max(0.02, c.risk - (smugLvl - 1) * 0.015) : 0.1;
        if (Math.random() < effRisk) {
          playSound("siren");
          await updatePlayer(me.uid, { travel: { status: "home", country: null, arrivesAt: 0, suitcase: {} }, jailUntil: Date.now() + 60000 });
          return showToast("Zoll-Kontrolle bei Rückkehr! Ware weg & 60s Knast.", "err");
        }
        const sk = addSkillXp(me, "smuggling", 40);
        playSound("win");
        await updatePlayer(me.uid, { travel: { status: "home", country: null, arrivesAt: 0, suitcase: me.travel?.suitcase || {} }, rpgSkills: sk.rpgSkills });
        showToast("Sicher zurück in Neon-City gelandet! (+40 Schmuggeln-XP)", "ok");
      },
      onRehabSwitzerland: async () => {
        const spent = spendMoney(me, 1500);
        if (!spent) return showToast("1.500 € benötigt!", "err");
        playSound("win");
        await updatePlayer(me.uid, { ...spent, addiction: 0 });
        showToast("Schweiz-Rehab abgeschlossen: Sucht auf 0%!", "ok");
      },
      onHuntSouthAfrica: async () => {
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("10 Energy benötigt!", "err");
        const gain = Math.round(400 + Math.random() * 800);
        playSound("coin");
        await updatePlayer(me.uid, { energy: curEn - 10, cash: (me.cash || 0) + gain });
        showToast(`Großwildjagd erfolgreich! +${gain} €`, "ok");
      },
      onCaymanDeposit: async (isDeposit = true) => {
        if (isDeposit) {
          const amt = Math.round(me.cash || 0);
          if (amt <= 0) return showToast("Kein Bargeld zum Sichern dabei!", "err");
          playSound("coin");
          await updatePlayer(me.uid, { cash: 0, caymanBank: (me.caymanBank || 0) + amt });
          showToast(`🏝️ ${amt.toLocaleString("de-DE")} € sicher auf Cayman-Konto geparkt!`, "ok");
        } else {
          const amt = Math.round(me.caymanBank || 0);
          if (amt <= 0) return showToast("Kein Guthaben auf den Cayman Islands!", "err");
          playSound("coin");
          await updatePlayer(me.uid, { cash: (me.cash || 0) + amt, caymanBank: 0 });
          showToast(`🏝️ ${amt.toLocaleString("de-DE")} € vom Cayman-Konto abgehoben!`, "ok");
        }
      },
      onSellSuitcase: async () => {
        const suitcase = me.travel?.suitcase || {};
        let totalCash = 0;
        for (const [cid, qty] of Object.entries(suitcase)) {
          totalCash += (TRAVEL_COUNTRIES[cid]?.itemSell || 400) * qty;
        }
        if (totalCash <= 0) return;
        playSound("win");
        await updatePlayer(me.uid, { cash: (me.cash || 0) + totalCash, travel: { ...me.travel, suitcase: {} } });
        showToast(`Schmuggelware für +${totalCash.toLocaleString("de-DE")} € verkauft!`, "ok");
      }
    });
  } else if (activeSub === "jobs" || activeSub === "courses") {
    renderJobsView({
      container,
      me,
      onTakeJob: async (jobId) => {
        const j = JOBS[jobId];
        if (!j) return;
        if (j.reqCourse && !(me.courses || []).includes(j.reqCourse)) {
          return showToast("Du musst zuerst den benötigten Kurs abschließen!", "err");
        }
        await updatePlayer(me.uid, { job: jobId, jobRank: 1 });
        showToast(`Neuer Beruf: ${j.name}!`, "ok");
      },
      onWorkShift: async () => {
        const j = JOBS[me.job];
        if (!j) return;
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("Nicht genug Energy (10 benötigt)!", "err");
        openSkillChallenge({
          title: `Arbeitsschicht: ${j.name} (-10 Energy)`,
          difficulty: 1,
          mode: "code",
          onSuccess: async () => {
            const pay = Math.round(j.salary * (1 + ((me.jobRank || 1) - 1) * 0.25));
            const ws = { man: 10, int: 10, end: 10, ...(me.workingStats || {}) };
            ws[j.stat || "end"] += 3;
            playSound("coin");
            await updatePlayer(me.uid, { energy: curEn - 10, cash: (me.cash || 0) + pay, jobRank: Math.min(5, (me.jobRank || 1) + 0.2), workingStats: ws });
            showToast(`Schicht beendet: +${pay} € & +3 Working Stats! (-10 Energy)`, "ok");
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 10 });
            showToast("Schicht verpatzt! -10 Energy, kein Lohn.", "err");
          }
        });
      },
      onStartCourse: async (courseId) => {
        const c = COURSES.find((x) => x.id === courseId);
        if (!c || me.activeCourse) return;
        const spent = spendMoney(me, c.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        playSound("click");
        await updatePlayer(me.uid, { ...spent, activeCourse: { id: courseId, endsAt: Date.now() + c.mins * 60 * 1000 } });
        showToast(`Kurs "${c.name}" gestartet (${c.mins} Min.)!`, "ok");
      },
      onClaimCourse: async () => {
        const ac = me.activeCourse;
        if (!ac || Date.now() < ac.endsAt) return;
        const courses = [...(me.courses || []), ac.id];
        playSound("win");
        await updatePlayer(me.uid, { courses, activeCourse: null });
        showToast("Kurs abgeschlossen! Neuer Perk aktiv!", "ok");
      }
    });
    if (activeSub === "jobs") filterCardsByHeading(container, ["Berufe"]);
    if (activeSub === "courses") filterCardsByHeading(container, ["Kurse"]);
  } else if (activeSub === "plantation") {
    renderPlantationView({
      container,
      me,
      onPlantSeed: async (potIdx, strainId) => {
        const curEn = me.energy ?? 100;
        if (curEn < 2) return showToast("2 Energy zum Anpflanzen benötigt!", "err");
        const strain = PLANT_STRAINS[strainId];
        if (!strain) return;
        const spent = spendMoney(me, strain.seedCost);
        if (!spent) return showToast(`Nicht genug Geld (${strain.seedCost} € für Saatgut)!`, "err");
        const plantationPots = {
          ...(me.plantationPots || {}),
          [String(potIdx)]: { strainId, plantedAt: Date.now(), boostSec: 0, waterCount: 0, lastWaterAt: 0, fertilized: false }
        };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, energy: curEn - 2, plantationPots });
        showToast(`🌱 ${strain.name} in Topf #${Number(potIdx) + 1} gepflanzt! (-2 Energy)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onWaterPot: async (potIdx) => {
        const curEn = me.energy ?? 100;
        if (curEn < 2) return showToast("2 Energy zum Gießen benötigt!", "err");
        const pots = { ...(me.plantationPots || {}) };
        const pot = pots[String(potIdx)];
        if (!pot) return;
        if ((pot.waterCount || 0) >= MAX_WATER_PER_POT) return showToast("Dieser Topf wurde bereits maximal gegossen!", "err");
        const cd = getWaterCooldownSec(pot);
        if (cd > 0) return showToast(`Noch ${cd}s warten bis zum nächsten Gießen!`, "err");
        pots[String(potIdx)] = {
          ...pot,
          boostSec: (pot.boostSec || 0) + 15,
          waterCount: (pot.waterCount || 0) + 1,
          lastWaterAt: Date.now()
        };
        playSound("click");
        await updatePlayer(me.uid, { energy: curEn - 2, plantationPots: pots });
        showToast(`💧 Topf #${Number(potIdx) + 1} gegossen! (-15s, -2 Energy, höhere Qualität)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onFertilizePot: async (potIdx) => {
        const curEn = me.energy ?? 100;
        if (curEn < 1) return showToast("1 Energy zum Düngen benötigt!", "err");
        const pots = { ...(me.plantationPots || {}) };
        const pot = pots[String(potIdx)];
        if (!pot || pot.fertilized) return;
        const spent = spendMoney(me, 50);
        if (!spent) return showToast("50 € für Dünger benötigt!", "err");
        pots[String(potIdx)] = { ...pot, fertilized: true };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, energy: curEn - 1, plantationPots: pots });
        showToast(`🧪 Topf #${Number(potIdx) + 1} gedüngt! (+50% Ertrag, -1 Energy)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onHarvestPot: async (potIdx) => {
        const curEn = me.energy ?? 100;
        if (curEn < 2) return showToast("2 Energy zum Ernten benötigt!", "err");
        const pots = { ...(me.plantationPots || {}) };
        const pot = pots[String(potIdx)];
        if (!pot) return;
        const prog = getPotProgress(pot);
        if (!prog.ready) return showToast("Noch nicht erntereif!", "err");
        const strain = PLANT_STRAINS[pot.strainId];
        if (!strain) return;
        const qual = getQualityLabel(pot.waterCount || 0, Boolean(pot.fertilized));
        const fertMult = pot.fertilized ? 1.5 : 1;
        const irrMult = me.houseUpgrades?.irrigation ? 1.25 : 1;
        const plantGain = Math.max(1, Math.round(strain.baseYield * qual.mult * fertMult * irrMult));
        const drugGain = qual.name === "Premium" ? 2 : 1;
        const resources = { ...(me.resources || {}), plants: (me.resources?.plants || 0) + plantGain };
        const drugs = { ...(me.drugs || {}), [strain.drugId]: (me.drugs?.[strain.drugId] || 0) + drugGain };
        const sk = addSkillXp(me, "gathering", 20);
        delete pots[String(potIdx)];
        playSound("win");
        await updatePlayer(me.uid, { energy: curEn - 2, plantationPots: pots, resources, drugs, rpgSkills: sk.rpgSkills });
        showToast(`✂️ ${qual.name}-Ernte! +${plantGain}g Pflanzen & +${drugGain}× ${strain.name} (+20 Sammeln-XP)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      }
    });
  } else if (activeSub === "organized_crimes") {
    const ocCd = Math.max(0, Math.ceil(((me.ocCooldownUntil || 0) - Date.now()) / 1000));
    const ocMissions = [
      { id: "oc_van", name: "Geldtransporter abfangen", nerve: 8, diff: 1, minPay: 1400, maxPay: 2600, desc: "Schneller Überfall auf einen gepanzerten Geldtransporter." },
      { id: "oc_jewel", name: "Juwelier-Tresor räumen", nerve: 12, diff: 2, minPay: 2800, maxPay: 4800, desc: "Koordinierter Einbruch in das Hochsicherheits-Schließfach." },
      { id: "oc_bank", name: "Zentralbank-Konvoi", nerve: 16, diff: 3, minPay: 5200, maxPay: 8500, desc: "Groß-Heist mit massivem Gang-Kassen-Gewinn und hohem Risiko." }
    ];
    container.innerHTML = `
      <div class="torn-section-header">
        <h2>🏴‍☠️ Organized Crimes (Gang-Raubzüge)</h2>
        <p>Starte koordinierte Gang-Überfälle mit Skill-Check! Die Beute fließt direkt in deine Gang-Kasse (${(me.gangBank || 0).toLocaleString("de-DE")} €).</p>
      </div>
      ${!me.gangName ? `
        <div class="card"><p class="muted">Du bist in keiner Gang. Gründe oder tritt zuerst einer Gang unter <strong>Gangs</strong> bei!</p></div>
      ` : `
        <div class="card">
          <div class="card-head">
            <h4>🎯 Verfügbare Gang-Heists (${me.gangName})</h4>
            <span class="badge">${ocCd > 0 ? `⏳ Cooldown: ${ocCd}s` : "✅ Bereit"}</span>
          </div>
          <div class="torn-grid-3" style="margin-top:10px">
            ${ocMissions.map((m) => `
              <div class="torn-mini-card">
                <div class="card-head"><strong>${m.name}</strong><span class="badge">-${m.nerve} Nerve</span></div>
                <p class="muted" style="font-size:0.82rem;margin:6px 0">${m.desc}</p>
                <div class="mono" style="font-size:0.8rem;margin-bottom:8px">💰 Beute: ${m.minPay.toLocaleString("de-DE")} – ${m.maxPay.toLocaleString("de-DE")} €</div>
                <button type="button" class="btn btn-primary btn-sm btn-start-oc-mission" data-oc="${m.id}" ${ocCd > 0 ? "disabled" : ""}>
                  ${ocCd > 0 ? `Warten (${ocCd}s)` : "🚀 Heist starten"}
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      `}
    `;
    container.querySelectorAll(".btn-start-oc-mission").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = ocMissions.find((x) => x.id === btn.dataset.oc);
        if (!m) return;
        if (Date.now() < (me.ocCooldownUntil || 0)) return showToast("Organized Crime noch im Cooldown!", "err");
        const curNv = me.nerve ?? 30;
        if (curNv < m.nerve) return showToast(`${m.nerve} Nerve benötigt!`, "err");
        openSkillChallenge({
          title: `${m.name} (-${m.nerve} Nerve)`,
          difficulty: m.diff,
          mode: m.diff === 3 ? "hack" : m.diff === 2 ? "lockpick" : "timing",
          onSuccess: async () => {
            const gain = Math.round(m.minPay + Math.random() * (m.maxPay - m.minPay));
            playSound("win");
            await updatePlayer(me.uid, {
              nerve: curNv - m.nerve,
              gangBank: (me.gangBank || 0) + gain,
              ocCooldownUntil: Date.now() + 60000,
              xp: (me.xp || 0) + 60 * m.diff
            });
            await addEvent(`🏴‍☠️ ${me.name} (${me.gangName}) erbeutet ${gain.toLocaleString("de-DE")} € bei "${m.name}"!`);
            showToast(`Heist geglückt! +${gain.toLocaleString("de-DE")} € in die Gang-Kasse!`, "ok");
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("siren");
            await updatePlayer(me.uid, {
              nerve: curNv - m.nerve,
              ocCooldownUntil: Date.now() + 60000,
              jailUntil: Date.now() + 45000
            });
            showToast("🚨 Heist gescheitert! 45s Knast!", "err");
            renderTornHub({ getState, showToast, force: true });
          }
        });
      });
    });
  } else if (activeSub === "factions" || activeSub === "factions_gang" || activeSub === "houses" || activeSub === "companies" || activeSub === "gangs") {
    window.__ccWorkCompanyJob = async (job) => {
      const curEn = me.energy ?? 100;
      if (curEn < 10) return showToast("10 Energy benötigt!", "err");
      const owner = st.players[job.ownerUid];
      if (!owner) return showToast("Firmenbesitzer nicht gefunden!", "err");
      if ((owner.cash || 0) + (owner.bank || 0) < job.salary) return showToast("Firmenbesitzer hat nicht genug Geld für Gehalt!", "err");
      openSkillChallenge({
        title: `Firmen-Schicht bei ${job.ownerName} (-10 Energy)`,
        difficulty: 1,
        mode: "timing",
        onSuccess: async () => {
          const ownerSpent = spendMoney(owner, job.salary);
          const ownerPatch = { ...(ownerSpent || {}), cash: ((ownerSpent?.cash ?? owner.cash ?? 0) + 400) };
          if (job.prod === "steelPlates" || job.prod === "microchips") {
            ownerPatch.intermediates = { ...(owner.intermediates || {}), [job.prod]: (owner.intermediates?.[job.prod] || 0) + 2 };
          } else if (job.prod === "standard") {
            ownerPatch.ammo = { ...(owner.ammo || {}), standard: (owner.ammo?.standard || 0) + 5 };
          } else if (job.prod === "bandage") {
            ownerPatch.meds = { ...(owner.meds || {}), bandage: (owner.meds?.bandage || 0) + 3 };
          }
          const newXp = (me.xp || 0) + 35;
          playSound("coin");
          await updatePlayer(me.uid, { energy: curEn - 10, cash: (me.cash || 0) + job.salary, xp: newXp, level: Math.max(me.level || 1, calcLevelFromXp(newXp)) });
          await updatePlayer(owner.uid, ownerPatch);
          showToast(`💼 Schicht beendet! +${job.salary.toLocaleString("de-DE")} € & +35 XP (${job.ownerName} erhält Waren)!`, "ok");
        },
        onFail: async () => {
          playSound("fail");
          await updatePlayer(me.uid, { energy: curEn - 10 });
          showToast("Schicht verpatzt! -10 Energy, kein Gehalt.", "err");
        }
      });
    };
    const addGangXp = (gName, gain) => {
      if (!gName) return;
      let meta = { level: 1, xp: 0 };
      try { meta = JSON.parse(localStorage.getItem(`cc_gang_meta_${gName}`) || "null") || { level: 1, xp: 0 }; } catch {}
      meta.xp += gain;
      while (meta.xp >= meta.level * 250) {
        meta.xp -= meta.level * 250;
        meta.level += 1;
      }
      localStorage.setItem(`cc_gang_meta_${gName}`, JSON.stringify(meta));
    };

    window.__ccGangAction = async (act, payload = {}) => {
      if (!me.gangName) return;
      if (act === "buy_perk") {
        const { perkId, cost } = payload;
        if (!perkId || (me.gangBank || 0) < cost) return showToast("Nicht genug Geld in der Clan-Kasse!", "err");
        let gMeta = { xp: 0, level: 1, perks: {} };
        try { gMeta = JSON.parse(localStorage.getItem(`cc_gang_meta_${me.gangName}`) || "null") || gMeta; } catch {}
        if (!gMeta.perks) gMeta.perks = {};
        if (gMeta.perks[perkId]) return showToast("Perk bereits freigeschaltet!", "err");
        gMeta.perks[perkId] = true;
        localStorage.setItem(`cc_gang_meta_${me.gangName}`, JSON.stringify(gMeta));
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) - cost });
        addGangXp(me.gangName, 40);
        playSound("win");
        showToast("🧬 Clan-Perk freigeschaltet (+40 Clan-XP)!", "ok");
        renderTornHub({ getState, showToast, force: true });
      } else if (act === "clan_inv_dep") {
        const key = String(payload.key || "");
        const parts = key.split(":");
        const kind = parts[0];
        let gArmory = [];
        try { gArmory = JSON.parse(localStorage.getItem(`cc_gang_armory_list_${me.gangName}`) || "[]"); } catch {}
        if (!Array.isArray(gArmory)) gArmory = [];

        let itemName = "";
        let catLabel = "";
        let slot = "";
        let id = parts[1] || "";
        let patch = null;

        if (kind === "tool") {
          if ((me.inventory?.[id] || 0) < 1) return showToast("Werkzeug nicht im Inventar!", "err");
          itemName = TOOLS[id]?.name || id;
          catLabel = "Werkzeug";
          patch = { inventory: { ...(me.inventory || {}), [id]: me.inventory[id] - 1 } };
        } else if (kind === "med") {
          if ((me.meds?.[id] || 0) < 1) return showToast("Medizin nicht im Inventar!", "err");
          itemName = MEDS[id]?.name || id;
          catLabel = "Medizin";
          patch = { meds: { ...(me.meds || {}), [id]: me.meds[id] - 1 } };
        } else if (kind === "drug") {
          if ((me.drugs?.[id] || 0) < 1) return showToast("Droge nicht im Inventar!", "err");
          itemName = DRUGS[id]?.name || id;
          catLabel = "Droge";
          patch = { drugs: { ...(me.drugs || {}), [id]: me.drugs[id] - 1 } };
        } else if (kind === "gear") {
          slot = parts[1] || "";
          id = parts[2] || "";
          const list = me.ownedGear?.[slot] || [];
          if (!list.includes(id) || me.loadout?.[slot] === id) return showToast("Lege das Item erst ab (Schrank)!", "err");
          itemName = id;
          catLabel = `Ausrüstung (${slot})`;
          patch = { ownedGear: { ...(me.ownedGear || {}), [slot]: list.filter((x) => x !== id) } };
        } else {
          return;
        }

        const existing = gArmory.find((x) => x.uid === key);
        if (existing) existing.qty = (existing.qty || 1) + 1;
        else gArmory.push({ uid: key, name: itemName, catLabel, qty: 1, kind, slot, id });

        localStorage.setItem(`cc_gang_armory_list_${me.gangName}`, JSON.stringify(gArmory));
        await updatePlayer(me.uid, patch);
        playSound("click");
        showToast(`📦 1× ${itemName} ins Clan-Inventar gelegt!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      } else if (act === "clan_inv_wd") {
        const uid = String(payload.uid || "");
        let gArmory = [];
        try { gArmory = JSON.parse(localStorage.getItem(`cc_gang_armory_list_${me.gangName}`) || "[]"); } catch {}
        if (!Array.isArray(gArmory)) gArmory = [];
        const idx = gArmory.findIndex((x) => x.uid === uid && (x.qty || 0) >= 1);
        if (idx === -1) return showToast("Nicht im Clan-Inventar!", "err");
        const entry = gArmory[idx];
        entry.qty -= 1;
        if (entry.qty <= 0) gArmory.splice(idx, 1);
        localStorage.setItem(`cc_gang_armory_list_${me.gangName}`, JSON.stringify(gArmory));

        if (entry.kind === "tool") {
          await updatePlayer(me.uid, { inventory: { ...(me.inventory || {}), [entry.id]: (me.inventory?.[entry.id] || 0) + 1 } });
        } else if (entry.kind === "med") {
          await updatePlayer(me.uid, { meds: { ...(me.meds || {}), [entry.id]: (me.meds?.[entry.id] || 0) + 1 } });
        } else if (entry.kind === "drug") {
          await updatePlayer(me.uid, { drugs: { ...(me.drugs || {}), [entry.id]: (me.drugs?.[entry.id] || 0) + 1 } });
        } else if (entry.kind === "gear") {
          const list = me.ownedGear?.[entry.slot] || [];
          await updatePlayer(me.uid, { ownedGear: { ...(me.ownedGear || {}), [entry.slot]: [...new Set([...list, entry.id])] } });
        }
        playSound("click");
        showToast(`📦 1× ${entry.name} aus Clan-Inventar genommen!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      } else if (act === "collect_protection") {
        if (Date.now() < (me.gangProtCooldownUntil || 0)) {
          const rem = Math.ceil(((me.gangProtCooldownUntil || 0) - Date.now()) / 1000);
          return showToast(`Schutzgeld noch ${rem}s im Cooldown!`, "err");
        }
        const owned = getGangOwnedDistricts(me.gangName) || [];
        if (owned.length === 0) return showToast("Dein Clan kontrolliert noch keinen Bezirk auf der Stadt-Karte!", "err");
        const gain = owned.length * 400;
        addGangXp(me.gangName, 20);
        playSound("coin");
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) + gain, gangProtCooldownUntil: Date.now() + 300000 });
        showToast(`💰 Schutzgeld aus ${owned.length} Bezirk(en) eingetrieben: +${gain.toLocaleString("de-DE")} € in Clan-Kasse!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      } else if (act === "sabotage_district") {
        const curEn = me.energy ?? 100;
        if (curEn < 15) return showToast("15 Energy für Bezirks-Sabotage benötigt!", "err");
        const enemyDist = MAP_DISTRICTS.find((d) => {
          const o = getTerritoryOwner(d.id);
          return o && o.gangName && o.gangName !== me.gangName;
        });
        if (!enemyDist) return showToast("Kein rivalisierender Bezirk zum Sabotieren gefunden!", "err");
        const res = sabotageDistrict(enemyDist.id, me.gangName);
        if (!res?.ok) return showToast(res?.msg || "Sabotage fehlgeschlagen!", "err");
        addGangXp(me.gangName, 30);
        playSound("win");
        await updatePlayer(me.uid, { energy: curEn - 15, gangBank: (me.gangBank || 0) + 500, xp: (me.xp || 0) + 45 });
        await addEvent(`💣 ${me.name} (${me.gangName}) sabotiert ${enemyDist.name} (+500 € Clan-Kasse)!`);
        showToast(`💣 ${enemyDist.name} sabotiert! +500 € Clan-Kasse & +30 Clan-XP!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      }
    };

    renderFactionsAndEmpireView({
      container,
      me,
      players: st.players,
      onCreateGang: async (gangName, gangColor) => {
        if ((me.level || 1) < 4) return showToast("Eigene Gang gründen erst ab Level 4 (beitreten geht ab Level 2)!", "err");
        const spent = spendMoney(me, 1000);
        if (!spent) return showToast("1.000 € Gründungskosten benötigt!", "err");
        await updatePlayer(me.uid, { ...spent, gangName, gangColor, faction: gangName });
        await addEvent(`🏴‍☠️ ${me.name} hat die Gang "${gangName}" gegründet!`);
        showToast(`Gang "${gangName}" gegründet!`, "ok");
      },
      onJoinGang: async (gangName, gangColor) => {
        await updatePlayer(me.uid, { gangName, gangColor, faction: gangName });
        showToast(`Du bist "${gangName}" beigetreten!`, "ok");
      },
      onLeaveGang: async () => {
        await updatePlayer(me.uid, { gangName: null, gangColor: null, faction: null });
        showToast("Gang verlassen.", "ok");
      },
      onGangDonate: async (amt, itemKey = null, delta = 0) => {
        if (itemKey && delta !== 0) {
          const inv = { ...(me.inventory || {}) };
          const vault = { ...(me.gangVaultItems || {}) };
          if (delta > 0) {
            if ((inv[itemKey] || 0) < 1) return showToast("Du hast dieses Tool nicht im Inventar!", "err");
            inv[itemKey] -= 1;
            vault[itemKey] = (vault[itemKey] || 0) + 1;
            playSound("coin");
            await updatePlayer(me.uid, { inventory: inv, gangVaultItems: vault });
            showToast(`📦 1× ${TOOLS[itemKey]?.name || itemKey} ins Clan-Inventar gelegt!`, "ok");
          } else {
            if ((vault[itemKey] || 0) < 1) return showToast("Nicht im Clan-Inventar vorhanden!", "err");
            vault[itemKey] -= 1;
            inv[itemKey] = (inv[itemKey] || 0) + 1;
            playSound("click");
            await updatePlayer(me.uid, { inventory: inv, gangVaultItems: vault });
            showToast(`📦 1× ${TOOLS[itemKey]?.name || itemKey} aus Clan-Inventar genommen!`, "ok");
          }
          return;
        }
        const spent = spendMoney(me, amt);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, gangBank: (me.gangBank || 0) + amt });
        showToast(`+${amt.toLocaleString("de-DE")} € in die Gang-Kasse eingezahlt!`, "ok");
      },
      onBuyGangUpgrade: async (type, cost) => {
        if ((me.gangBank || 0) < cost) return showToast(`Nicht genug in der Gang-Kasse (${cost} € benötigt)!`, "err");
        const gangUpgrades = { ...(me.gangUpgrades || {}), [type]: true };
        playSound("win");
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) - cost, gangUpgrades });
        showToast(`Gang-Upgrade "${type}" freigeschaltet!`, "ok");
      },
      onStartOrganizedCrime: async () => {
        const curNv = me.nerve ?? 30;
        if (curNv < 10) return showToast("10 Nerve für Organized Crime benötigt!", "err");
        const gain = Math.round(2000 + Math.random() * 3000);
        playSound("win");
        await updatePlayer(me.uid, { nerve: curNv - 10, gangBank: (me.gangBank || 0) + gain });
        await addEvent(`🏴‍☠️ ${me.name} & ${me.gangName} erbeuten ${gain.toLocaleString("de-DE")} € beim Organized Crime!`);
        showToast(`Organized Crime geglückt! +${gain.toLocaleString("de-DE")} € in die Gang-Kasse!`, "ok");
      },
      onBuyHousing: async (houseId) => {
        const h = HOUSING_TIERS.find((x) => x.id === houseId);
        const spent = spendMoney(me, h.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, housing: houseId });
        showToast(`${h.name} gekauft! (Max-Energy: ${h.maxEnergy})`, "ok");
      },
      onBuyHouseUpgrade: async (upgId) => {
        const u = HOUSE_ROOMS.find((x) => x.id === upgId);
        if (!u) return;
        const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];
        const used = HOUSE_ROOMS.filter((r) => Boolean(me.houseUpgrades?.[r.id])).length;
        if (used >= house.slots) return showToast(`Alle ${house.slots} Raum-Slots belegt! Kaufe ein größeres Haus.`, "err");
        const spent = spendMoney(me, u.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const houseUpgrades = { ...(me.houseUpgrades || {}), [upgId]: true };
        playSound("win");
        await updatePlayer(me.uid, { ...spent, houseUpgrades });
        showToast(`Raum "${u.name}" eingebaut!`, "ok");
      },
      onHarvestPlantation: async () => {
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("5 Energy benötigt!", "err");
        openSkillChallenge({
          title: "Plantage ernten (-5 Energy)",
          difficulty: 1,
          mode: "timing",
          onSuccess: async () => {
            const qty = 3 + Math.floor(Math.random() * 4);
            const resources = { ...(me.resources || {}), plants: (me.resources?.plants || 0) + qty };
            playSound("coin");
            await updatePlayer(me.uid, { energy: curEn - 5, resources });
            showToast(`🌿 +${qty}g Pflanzen geerntet!`, "ok");
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 5 });
            showToast("Ernte vertrocknet! -5 Energy.", "err");
          }
        });
      },
      onCraftDrug: async (drugId) => {
        const rec = DRUG_RECIPES.find((r) => r.id === drugId);
        if (!rec) return;
        if ((me.resources?.plants || 0) < rec.plants || (me.resources?.chemicals || 0) < rec.chemicals) {
          return showToast("Nicht genug Pflanzen oder Chemikalien!", "err");
        }
        const resources = {
          ...(me.resources || {}),
          plants: me.resources.plants - rec.plants,
          chemicals: me.resources.chemicals - rec.chemicals
        };
        const qty = me.job === "chemist" ? 2 : 1;
        const drugs = { ...(me.drugs || {}), [drugId]: (me.drugs?.[drugId] || 0) + qty };
        playSound("win");
        await updatePlayer(me.uid, { resources, drugs });
        showToast(`🧪 ${qty}× ${rec.name} im Drogen-Labor hergestellt!`, "ok");
      },
      onHouseHeal: async () => {
        const hp = Math.min(100, (me.hp ?? 100) + 25);
        playSound("win");
        await updatePlayer(me.uid, { hp, hospitalUntil: 0 });
        showToast(`🏥 Haus-Arzt: HP auf ${hp}/100 geheilt!`, "ok");
      },
      onVaultTransfer: async (delta) => {
        if (delta > 0) {
          const spent = spendMoney(me, delta);
          if (!spent) return showToast("Nicht genug Geld!", "err");
          await updatePlayer(me.uid, { ...spent, vault: (me.vault || 0) + delta });
        } else {
          const amt = Math.min(me.vault || 0, Math.abs(delta));
          await updatePlayer(me.uid, { vault: (me.vault || 0) - amt, cash: (me.cash || 0) + amt });
        }
      },
      onBuyCompany: async (compId) => {
        const c = COMPANIES[compId];
        const spent = spendMoney(me, c.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const companies = { ...(me.companies || {}), [compId]: 1 };
        await updatePlayer(me.uid, { ...spent, companies });
        showToast(`${c.name} gegründet!`, "ok");
      },
      onUpgradeCompany: async (compId) => {
        const c = COMPANIES[compId];
        const lvl = me.companies?.[compId] || 1;
        const cost = c.cost * lvl;
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const companies = { ...(me.companies || {}), [compId]: lvl + 1 };
        await updatePlayer(me.uid, { ...spent, companies });
        showToast(`${c.name} auf Level ${lvl + 1} ausgebaut!`, "ok");
      },
      onHireCompanyNpc: async (compId) => {
        const spent = spendMoney(me, 1500);
        if (!spent) return showToast("1.500 € benötigt!", "err");
        const companyStaff = { ...(me.companyStaff || {}), [compId]: (me.companyStaff?.[compId] || 0) + 1 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, companyStaff });
        showToast("NPC-Mitarbeiter eingestellt! (+20% Ertrag)", "ok");
      },
      onInviteClassmateCompany: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const spent = spendMoney(me, 1000);
        if (!spent) return showToast("1.000 € Einstellungsbonus benötigt!", "err");
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { cash: (target.cash || 0) + 1000, employedBy: me.name });
        await addEvent(`🏢 ${me.name} hat ${target.name} als Mitarbeiter eingestellt (+1.000 € Bonus)!`);
        showToast(`${target.name} angeworben!`, "ok");
      }
    });
    if (activeSub === "houses" || activeSub === "plantation") filterCardsByHeading(container, ["Haus-Innenraum", "Größeres Haus"]);
    if (activeSub === "companies") filterCardsByHeading(container, ["Firmen"]);
    if (activeSub === "gangs" || activeSub === "organized_crimes" || activeSub === "factions_gang") filterCardsByHeading(container, ["Gang", "Clan"]);
  } else if (activeSub === "missions" || activeSub === "merits") {
    renderMissionsView({
      container,
      me,
      onClaimMission: async (mId) => {
        const m = MISSIONS.find((x) => x.id === mId);
        if (!m) return;
        const claimedMissions = [...(me.claimedMissions || []), mId];
        await updatePlayer(me.uid, {
          claimedMissions,
          cash: (me.cash || 0) + m.rewardCash,
          xp: (me.xp || 0) + m.rewardXp,
          meritPoints: (me.meritPoints || 0) + 1
        });
        showToast(`Mission "${m.name}" abgeschlossen! +${m.rewardCash} € & +1 Merit-Punkt`, "ok");
      },
      onSpendMerit: async (uId) => {
        if ((me.meritPoints || 0) < 1) return;
        const merits = { ...(me.merits || {}), [uId]: (me.merits?.[uId] || 0) + 1 };
        await updatePlayer(me.uid, { merits, meritPoints: (me.meritPoints || 0) - 1 });
        showToast(`Merit-Perk verbessert!`, "ok");
      },
      onClaimDukeContract: async (dId) => {
        const d = DUKE_DAILY_CONTRACTS.find((x) => x.id === dId);
        if (!d) return;
        const todayKey = new Date().toISOString().slice(0, 10);
        if (me.dukeDay === todayKey && (me.dukeClaimed || []).includes(dId)) {
          return showToast("Heute bereits abgeholt!", "err");
        }
        if (d.reqField && (me[d.reqField] || 0) < (d.reqMin || 1)) {
          return showToast(`Anforderung noch nicht erfüllt: ${d.desc}`, "err");
        }
        const dukeClaimed = me.dukeDay === todayKey ? [...(me.dukeClaimed || []), dId] : [dId];
        playSound("win");
        await updatePlayer(me.uid, {
          dukeDay: todayKey,
          dukeClaimed,
          missionCredits: (me.missionCredits || 0) + d.credits,
          cash: (me.cash || 0) + d.cash
        });
        showToast(`Duke-Auftrag erledigt! +${d.credits} Credits & +${d.cash} €`, "ok");
      },
      onBuyCreditShop: async (cId) => {
        const item = CREDIT_SHOP.find((x) => x.id === cId);
        if (!item || (me.missionCredits || 0) < item.credits) return showToast("Nicht genug Credits!", "err");
        const patch = { missionCredits: (me.missionCredits || 0) - item.credits };
        if (item.rewardType === "drug") patch.drugs = { ...(me.drugs || {}), [item.rewardId]: (me.drugs?.[item.rewardId] || 0) + 1 };
        if (item.rewardType === "mod") patch.weaponMods = { ...(me.weaponMods || {}), [item.rewardId]: true };
        if (item.rewardType === "cash") patch.cash = (me.cash || 0) + item.amount;
        playSound("coin");
        await updatePlayer(me.uid, patch);
        showToast(`"${item.name}" für ${item.credits} Credits gekauft!`, "ok");
      }
    });
    window.__ccRunDarknetContract = async (cId) => {
      const slot = Math.floor(Date.now() / 180000);
      const CONTRACTS = [
        { id: "dn_courier", name: "📦 Krypto-Stick Kurier", energy: 10, cash: 650, xp: 40, minLvl: 1 },
        { id: "dn_sabotage", name: "💻 Server-Sabotage", energy: 15, cash: 1100, xp: 65, minLvl: 3 },
        { id: "dn_witness", name: "🕶️ Zeugen-Einschüchterung", energy: 20, cash: 1650, xp: 95, minLvl: 5 }
      ];
      const c = CONTRACTS.find((x) => x.id === cId);
      if (!c) return;
      if ((me.level || 1) < c.minLvl) return showToast(`Ab Level ${c.minLvl}!`, "err");
      const doneSlot = me.darknetDoneSlot === slot ? (me.darknetDoneIds || []) : [];
      if (doneSlot.includes(c.id)) return showToast("In dieser Welle bereits erledigt!", "err");
      const curEn = me.energy ?? 100;
      if (curEn < c.energy) return showToast(`${c.energy} Energy benötigt!`, "err");
      const bonusCash = Math.round(c.cash * 1.35);
      playSound("win");
      await updatePlayer(me.uid, {
        energy: curEn - c.energy,
        cash: (me.cash || 0) + bonusCash,
        xp: (me.xp || 0) + c.xp,
        darknetDoneSlot: slot,
        darknetDoneIds: [...doneSlot, c.id]
      });
      showToast(`📱 ${c.name} abgeschlossen! +${bonusCash.toLocaleString("de-DE")} € (+35% Zeitbonus) & +${c.xp} XP!`, "ok");
    };
  } else if (activeSub === "casino") {
    renderCasinoView({
      container,
      me,
      maxBet: casinoMaxBet,
      showToast,
      onCasinoSettle: async (deltaCash, opts = {}) => {
        if (deltaCash < 0) {
          const bet = Math.abs(deltaCash);
          const spent = spendMoney(me, bet);
          if (!spent) {
            showToast("Nicht genug Geld für diesen Einsatz!", "err");
            return false;
          }
          if (opts.betForJackpot) addCasinoJackpot(Math.max(10, Math.round(opts.betForJackpot * 0.05)));
          await updatePlayer(me.uid, spent);
          return true;
        }
        let jackpotBonus = 0;
        if (opts.jackpotHit) {
          jackpotBonus = getCasinoJackpot();
          resetCasinoJackpot();
          await addEvent(`💎 JACKPOT! ${me.name} räumt ${jackpotBonus.toLocaleString("de-DE")} € im Neon-Casino ab!`);
          showToast(`💎 NEON-JACKPOT GEKNACKT! +${jackpotBonus.toLocaleString("de-DE")} €!`, "ok");
        }
        const totalWin = Math.max(0, Math.round(deltaCash)) + jackpotBonus;
        const patch = {};
        if (totalWin > 0) patch.cash = (me.cash || 0) + totalWin;
        if (opts.hospitalSec) patch.hospitalUntil = Date.now() + opts.hospitalSec * 1000;
        if (Object.keys(patch).length > 0) await updatePlayer(me.uid, patch);
        playSound(opts.win ? "coin" : "fail");
        if (opts.msg) showToast(opts.msg, opts.win ? "ok" : "err");
        return true;
      }
    });
  } else if (activeSub === "extras" || activeSub === "newspaper" || activeSub === "events" || activeSub === "auction") {
    renderExtrasView({
      container,
      me,
      players: st.players,
      events: st.events,
      onClaimDaily: async () => {
        const streak = (me.dailyStreak || 0) + 1;
        const bonus = Math.min(1000, streak * 100);
        playSound("coin");
        await updatePlayer(me.uid, {
          cash: (me.cash || 0) + bonus,
          energy: 100,
          nerve: 30,
          dailyStreak: streak,
          lastDailyClaim: Date.now()
        });
        showToast(`Tagesbonus Tag ${streak}: +${bonus.toLocaleString("de-DE")} € + volle Energy & Nerve!`, "ok");
      },
      onStartCoopHeist: async () => {
        const curNerve = me.nerve ?? 30;
        if (curNerve < 8) return showToast("Nicht genug Nerve (8 benötigt)!", "err");
        await updatePlayer(me.uid, { nerve: curNerve - 8 });
        saveCoopLobby({ hostUid: me.uid, hostName: me.name, roles: {}, createdAt: Date.now() });
        playSound("click");
        showToast("🚀 Co-op-Heist-Lobby eröffnet! Wähle deine Spezialrolle!", "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onJoinCoopRole: async (roleId) => {
        const lobby = getCoopLobby();
        if (!lobby) return;
        const roleDef = COOP_ROLES.find((r) => r.id === roleId);
        if (!roleDef || lobby.roles?.[roleId]) return;
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("5 Energy für Rolle benötigt!", "err");
        openSkillChallenge({
          title: `Co-op Rolle: ${roleDef.name} (-5 Energy)`,
          difficulty: 2,
          mode: roleDef.mode,
          onSuccess: async () => {
            const fresh = getCoopLobby() || lobby;
            fresh.roles = fresh.roles || {};
            fresh.roles[roleId] = { uid: me.uid, name: me.name };
            saveCoopLobby(fresh);
            playSound("win");
            await updatePlayer(me.uid, { energy: curEn - 5 });
            showToast(`${roleDef.name} bereit für den Coup!`, "ok");
            renderTornHub({ getState, showToast, force: true });
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 5 });
            showToast(`${roleDef.name}-Check verfehlt! -5 Energy.`, "err");
          }
        });
      },
      onExecuteCoopLobby: async () => {
        const lobby = getCoopLobby();
        if (!lobby) return;
        const entries = Object.entries(lobby.roles || {});
        if (!entries.length) return showToast("Mindestens 1 Rolle benötigt!", "err");
        const hasHacker = Boolean(lobby.roles?.hacker);
        const hasDemo = Boolean(lobby.roles?.demo);
        const hasGunner = Boolean(lobby.roles?.gunner);
        const basePool = 4500 + Math.floor(Math.random() * 5000) + (hasDemo ? 1200 : 0);
        const totalPool = Math.round(basePool * (hasHacker ? 1.2 : 1.0));
        const uniqueUids = [...new Set(entries.map(([, v]) => v.uid))];
        const share = Math.round(totalPool / uniqueUids.length);
        saveCoopLobby(null);
        playSound("win");
        for (const uid of uniqueUids) {
          const p = st.players[uid];
          if (!p) continue;
          const newXp = (p.xp || 0) + 180;
          await updatePlayer(uid, {
            cash: (p.cash || 0) + share,
            xp: newXp,
            level: Math.max(p.level || 1, calcLevelFromXp(newXp)),
            blackCrates: (p.blackCrates || 0) + (hasGunner ? 1 : 0)
          });
        }
        await addEvent(`🤝 CO-OP-HEIST GEGLÜCKT! ${uniqueUids.length} Spieler teilen ${totalPool.toLocaleString("de-DE")} €!`);
        showToast(`💥 CO-OP-COUP GEGLÜCKT! +${share.toLocaleString("de-DE")} € pro Spieler${hasGunner ? " + 1× 📦 Kiste!" : ""}!`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onPlaceAuctionBid: (item, bid) => {
        const spent = spendMoney(me, bid);
        if (!spent) {
          showToast("Nicht genug Geld für dieses Gebot!", "err");
          return false;
        }
        playSound("coin");
        updatePlayer(me.uid, spent);
        addEvent(`🔨 ${me.name} bietet ${bid.toLocaleString("de-DE")} € auf "${item.name}"!`);
        showToast(`Gebot von ${bid.toLocaleString("de-DE")} € abgegeben!`, "ok");
        renderTornHub({ getState, showToast, force: true });
        return true;
      }
    });
    if (activeSub === "newspaper") filterCardsByHeading(container, ["Times"]);
    if (activeSub === "events") filterCardsByHeading(container, ["Stadt-Event", "Login-Streak", "Co-op-Heist"]);
    if (activeSub === "auction") filterCardsByHeading(container, ["Auktion"]);
  } else if (activeSub === "complete" || activeSub === "fixed_deposit" || activeSub === "lotto" || activeSub === "hall_of_fame") {
    renderCityCompleteView({
      container,
      me,
      players: st.players,
      onStartBankInvest: async (amt, sec, rate) => {
        const spent = spendMoney(me, amt);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        playSound("coin");
        await updatePlayer(me.uid, {
          ...spent,
          bankInvest: { amount: amt, payout: Math.round(amt * rate), endsAt: Date.now() + sec * 1000 }
        });
        showToast(`${amt.toLocaleString("de-DE")} € angelegt!`, "ok");
      },
      onClaimBankInvest: async () => {
        const inv = me.bankInvest;
        if (!inv || Date.now() < inv.endsAt) return;
        playSound("win");
        await updatePlayer(me.uid, { bank: (me.bank || 0) + inv.payout, bankInvest: null });
        showToast(`Festgeld ausgezahlt: +${inv.payout.toLocaleString("de-DE")} € auf die Bank!`, "ok");
      },
      onBuyLotto: async () => {
        const spent = spendMoney(me, 150);
        if (!spent) return showToast("150 € benötigt!", "err");
        const r = Math.random();
        let win = 0;
        if (r < 0.02) win = 5000;
        else if (r < 0.12) win = 1500;
        playSound(win > 0 ? "win" : "fail");
        await updatePlayer(me.uid, { ...spent, cash: (spent.cash || 0) + win });
        if (win > 0) {
          await addEvent(`🎟️ ${me.name} gewinnt ${win.toLocaleString("de-DE")} € im Neon-Lotto!`);
          showToast(`JACKPOT! +${win.toLocaleString("de-DE")} € gewonnen!`, "ok");
        } else {
          showToast("Leider eine Niete! Vielleicht beim nächsten Los.", "err");
        }
      },
      onHireStaff: async (staffId) => {
        const s = PROPERTY_STAFF.find((x) => x.id === staffId);
        if (!s) return;
        const spent = spendMoney(me, s.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const staff = { ...(me.staff || {}), [staffId]: true };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, staff });
        showToast(`${s.name} eingestellt!`, "ok");
      }
    });
    if (activeSub === "fixed_deposit") filterCardsByHeading(container, ["Festgeld", "Immobilien-Personal"]);
    if (activeSub === "lotto") filterCardsByHeading(container, ["Lotto"]);
    if (activeSub === "hall_of_fame") filterCardsByHeading(container, ["Abzeichen", "Ruhmeshalle"]);
  } else if (activeSub === "social" || activeSub === "chat" || activeSub === "pms" || activeSub === "trades" || activeSub === "loans") {
    renderSocialView({
      container,
      me,
      players: st.players,
      events: st.events,
      onSendChat: async (txt) => {
        await addEvent(`💬 ${me.name}: ${txt}`);
        playSound("click");
        showToast("Nachricht gesendet!", "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onSendPM: async (targetUid, txt) => {
        const target = st.players[targetUid];
        if (!target) return;
        const pms = [{ from: me.name, text: txt, at: Date.now() }, ...(target.pms || [])].slice(0, 20);
        playSound("click");
        await updatePlayer(targetUid, { pms });
        showToast(`Geheime PM an ${target.name} gesendet!`, "ok");
      },
      onSendMoney: async (targetUid, amount) => {
        if (!Number.isFinite(amount) || amount <= 0) return showToast("Ungültiger Betrag!", "err");
        const spent = spendMoney(me, amount);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const target = st.players[targetUid];
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { cash: (target?.cash || 0) + amount });
        await addEvent(`🤝 ${me.name} hat ${target?.name || "Spieler"} ${amount} € gesendet.`);
        showToast(`${amount} € gesendet!`, "ok");
      },
      onSendTradeOffer: async (targetUid, giveCash, boosterId, askCash) => {
        if (giveCash < 0 || askCash < 0) return showToast("Ungültiger Trade-Betrag!", "err");
        const target = st.players[targetUid];
        if (!target) return;
        if (boosterId && (me.boosters?.[boosterId] || 0) < 1) return showToast("Du hast diesen Booster nicht!", "err");
        const spent = giveCash > 0 ? spendMoney(me, giveCash) : {};
        if (giveCash > 0 && !spent) return showToast("Nicht genug Geld für das Angebot!", "err");
        const boosters = { ...(me.boosters || {}) };
        if (boosterId) boosters[boosterId] -= 1;
        await updatePlayer(me.uid, { ...spent, boosters });
        const incomingTrades = [...(target.incomingTrades || []), { fromUid: me.uid, fromName: me.name, cash: giveCash, boosterId, askCash }];
        await updatePlayer(targetUid, { incomingTrades });
        playSound("click");
        showToast(`Trade-Angebot an ${target.name} gesendet!`, "ok");
      },
      onAcceptTrade: async (idx) => {
        const trades = [...(me.incomingTrades || [])];
        const t = trades[idx];
        if (!t) return;
        const spent = t.askCash > 0 ? spendMoney(me, t.askCash) : {};
        if (t.askCash > 0 && !spent) return showToast("Nicht genug Geld für Gegenleistung!", "err");
        trades.splice(idx, 1);
        const boosters = { ...(me.boosters || {}) };
        if (t.boosterId) boosters[t.boosterId] = (boosters[t.boosterId] || 0) + 1;
        await updatePlayer(me.uid, { ...spent, cash: (spent.cash ?? me.cash ?? 0) + t.cash, boosters, incomingTrades: trades });
        if (t.askCash > 0 && st.players[t.fromUid]) {
          await updatePlayer(t.fromUid, { cash: (st.players[t.fromUid].cash || 0) + t.askCash });
        }
        playSound("win");
        showToast(`Trade mit ${t.fromName} abgeschlossen!`, "ok");
      },
      onDeclineTrade: async (idx) => {
        const trades = [...(me.incomingTrades || [])];
        const t = trades[idx];
        trades.splice(idx, 1);
        await updatePlayer(me.uid, { incomingTrades: trades });
        if (t && st.players[t.fromUid]) {
          const sender = st.players[t.fromUid];
          const refundBoosters = { ...(sender.boosters || {}) };
          if (t.boosterId) refundBoosters[t.boosterId] = (refundBoosters[t.boosterId] || 0) + 1;
          await updatePlayer(t.fromUid, {
            cash: (sender.cash || 0) + (t.cash || 0),
            boosters: refundBoosters
          });
        }
        showToast("Trade abgelehnt (Einsatz an Absender zurückerstattet).", "ok");
      },
      onTakeBankLoan: async (amt) => {
        if ((me.bankLoan || 0) > 0) return showToast("Zahle erst deinen offenen Kredit zurück!", "err");
        playSound("coin");
        await updatePlayer(me.uid, { cash: (me.cash || 0) + amt, bankLoan: Math.round(amt * 1.15) });
        showToast(`5.000 € Kredit erhalten! (Rückzahlung: 5.750 €)`, "ok");
      },
      onRepayBankLoan: async () => {
        const loan = me.bankLoan || 0;
        if (loan <= 0) return;
        const spent = spendMoney(me, loan);
        if (!spent) return showToast(`Du brauchst ${loan} € zur Rückzahlung!`, "err");
        playSound("win");
        await updatePlayer(me.uid, { ...spent, bankLoan: 0 });
        showToast("Bank-Kredit vollständig zurückgezahlt!", "ok");
      }
    });
    if (activeSub === "chat") filterCardsByHeading(container, ["Klassen-Chat"]);
    if (activeSub === "pms") filterCardsByHeading(container, ["Nachrichten-Postfach"]);
    if (activeSub === "trades") filterCardsByHeading(container, ["Tauschverträge"]);
    if (activeSub === "loans") filterCardsByHeading(container, ["Bank-Kredit"]);
  } else if (activeSub === "admin") {
    renderAdminView({
      container,
      me,
      players: st.players,
      casinoMaxBet,
      onSetCasinoLimit: (lim) => {
        casinoMaxBet = lim;
        showToast(`Casino-Limit auf ${lim} € gesetzt.`, "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onAdminUpdatePlayer: async (uid, act) => {
        const p = st.players[uid];
        if (!p) return;
        if (act === "cash5k") await updatePlayer(uid, { cash: (p.cash || 0) + 5000 });
        if (act === "lvl1") await updatePlayer(uid, { level: (p.level || 1) + 1 });
        if (act === "refill") await updatePlayer(uid, { energy: 100, nerve: 30, hp: 100 });
        if (act === "free") await updatePlayer(uid, { jailUntil: 0, hospitalUntil: 0 });
        if (act === "jail") await updatePlayer(uid, { jailUntil: Date.now() + 60000 });
        if (act === "wipe") await updatePlayer(uid, { cash: 0, bank: 0, dirtyCash: 0 });
        showToast(`Admin-Aktion "${act}" für ${p.name} ausgeführt!`, "ok");
      },
      onResetTerritories: () => {
        resetAllTerritories();
        showToast("Alle Stadtbezirke zurückgesetzt!", "ok");
        renderTornHub({ getState, showToast, force: true });
      },
      onResetDemo: () => {
        resetDemoState();
        showToast("Demo-Season zurückgesetzt!", "ok");
      }
    });
  } else if (activeSub === "profile") {
    renderProfileView({
      container,
      me,
      onPrestige: async () => {
        if ((me.level || 1) < 25) return showToast("Prestige erst ab Level 25 möglich!", "err");
        const nextPrestige = (me.prestige || 0) + 1;
        playSound("win");
        await updatePlayer(me.uid, { prestige: nextPrestige, level: 1, xp: 0 });
        await addEvent(`👑 ${me.name} ist ins Prestige ${nextPrestige} aufgestiegen (+${nextPrestige * 25}% Dauer-Bonus)!`);
        showToast(`🌟 PRESTIGE ${nextPrestige} ERREICHT! +${nextPrestige * 25}% XP & Crime-Beute!`, "ok");
      }
    });
  }

  const cityEv = getActiveCityEvent();
  if (cityEv && !container.querySelector(".city-event-banner")) {
    const evBox = document.createElement("div");
    evBox.className = "how-to-box city-event-banner";
    evBox.style.borderColor = "rgba(56,189,248,0.4)";
    evBox.style.background = "rgba(56,189,248,0.08)";
    evBox.innerHTML = `<strong>${cityEv.icon} Stadt-Event: ${cityEv.title}</strong> — <span>${cityEv.desc}</span>`;
    container.prepend(evBox);
  }

  if (HOW_TO_TEXT[activeSub] && !container.querySelector(".how-to-box:not(.city-event-banner)")) {
    const box = document.createElement("div");
    box.className = "how-to-box";
    box.innerHTML = `<strong>ℹ️ Wie funktioniert das?</strong> <span>${HOW_TO_TEXT[activeSub]}</span>`;
    container.prepend(box);
  }
}
