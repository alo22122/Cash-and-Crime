// Zentraler Hub für alle 16 Torn-Imperium-Systeme
import { updatePlayer, addEvent, resetDemoState, createMarketListing } from "../firebase-service.js";
import { RESOURCES, INTERMEDIATES, SUPPLIERS, TOOLS, LOOT_ITEMS, MINING_RIGS, WEAPONS_PRIMARY, WEAPONS_MELEE, WEAPONS_THROWABLE, ARMOR_BODY, ARMOR_HELMET, AMMO_TYPES, MEDS, DRUGS, COUNTRIES } from "../data/catalog.js";
import { renderCrimesView, resolveCrimeExecution, getBailCost, calcLevelFromXp } from "./crimes.js";
import { renderEconomyView, resolveGather, canAffordRecipe, consumeRecipe, getCraftReqLevel } from "./economy.js";
import { renderCombatView, GYMS, HAPPY_ITEMS, calcBattlePower, startTurnFight, getActiveFight, clearTurnFight } from "./combat.js";
import { renderTravelView, TRAVEL_COUNTRIES, COUNTRY_REQ_LEVEL } from "./travel.js";
import { renderJobsView, JOBS, COURSES } from "./jobs.js";
import { renderRacingView, CARS, TUNING_PARTS, calcCarPower } from "./racing.js";
import { renderFactionsAndEmpireView, HOUSING_TIERS, COMPANIES } from "./factions.js";
import { renderMissionsView, MISSIONS } from "./missions.js";
import { renderCasinoView, resolveCasinoGame, DEFAULT_CASINO_MAX_BET } from "./casino.js";
import { renderSocialView } from "./social.js";
import { renderAdminView } from "./admin.js";
import { openSkillChallenge } from "./skill-challenge.js";
import { renderTutorialBanner } from "./tutorial.js";
import { renderCityMapView, conquerDistrictForGang, resetAllTerritories } from "./city-map.js";
import { playSound, toggleSound, isSoundEnabled } from "./sound.js";
import { renderExtrasView } from "./extras.js";
import { renderSkillsView, addSkillXp, getSkillLevel } from "./skills.js";
import { renderNpcShopAndInventoryView, BOOSTERS, NPC_BASIC_GEAR, HOURLY_LIMIT, BOOSTER_COOLDOWN_MS, getHourlyShopCount, getBoosterCooldownSec } from "./npc-shop.js";
import { renderCityCompleteView, PROPERTY_STAFF } from "./city-complete.js";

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

function showMainSection(sub) {
  const tabTorn = document.getElementById("tab-torn");
  const tabEco = document.getElementById("tab-economy");
  const tabStocks = document.getElementById("tab-stocks");
  [tabTorn, tabEco, tabStocks].forEach((el) => el?.classList.remove("active"));

  if (sub === "bank_market") {
    tabEco?.classList.add("active");
  } else if (sub === "stocks_view") {
    tabStocks?.classList.add("active");
  } else {
    tabTorn?.classList.add("active");
  }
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

  const tutEl = document.getElementById("tutorial-banner");
  if (tutEl) {
    renderTutorialBanner({
      container: tutEl,
      me,
      onClaimTutorial: async () => {
        await updatePlayer(me.uid, { tutorialDone: true, cash: (me.cash || 0) + 1000 });
        showToast("Tutorial abgeschlossen! +1.000 € Startbonus erhalten!", "ok");
      }
    });
  }

  if (activeSub === "bank_market" || activeSub === "stocks_view") {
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
      loadout: me.loadout,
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
      gangBank: me.gangBank,
      gangUpgrades: me.gangUpgrades,
      bankInvest: me.bankInvest,
      staff: me.staff,
      happy: me.happy,
      ammo: me.ammo,
      travel: me.travel,
      pms: (me.pms || []).length,
      incomingTrades: (me.incomingTrades || []).length,
      bankLoan: me.bankLoan,
      workingStats: me.workingStats,
      eventsLen: activeSub === "social" ? (st.events || []).length : 0
    });
    if (sig === lastRenderSig) return;
    lastRenderSig = sig;
  } else {
    lastRenderSig = "";
  }

  if (activeSub === "map") {
    renderCityMapView({
      container,
      me,
      onNavigate: (targetSub) => {
        const btn = document.querySelector(`#torn-subnav .torn-nav-btn[data-sub="${targetSub}"]`);
        if (btn) btn.click();
      },
      onContestDistrict: async (distId) => {
        if (!me.gangName) return showToast("Gründe oder tritt erst einer Gang unter 'Kartelle & Imperium' bei!", "err");
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("Nicht genug Energy (10 benötigt)!", "err");
        conquerDistrictForGang(distId, me.gangName, me.gangColor || "#ef4444");
        playSound("win");
        await updatePlayer(me.uid, { energy: curEn - 10 });
        await addEvent(`🏴‍☠️ ${me.name} (${me.gangName}) kämpft um Bezirk ${distId}!`);
        showToast(`Einfluss für ${me.gangName} verschoben! (-10 Energy)`, "ok");
        renderTornHub({ getState, showToast, force: true });
      }
    });
  } else if (activeSub === "skills") {
    renderSkillsView({ container, me });
  } else if (activeSub === "shop") {
    renderNpcShopAndInventoryView({
      container,
      me,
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
        const spent = spendMoney(me, g.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const loadout = { ...(me.loadout || {}), [slot]: id };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, loadout });
        showToast(`${g.name} gekauft & ausgerüstet!`, "ok");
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
          showToast(`Nicht genug Nerve! (${currentNerve}/${nerveCost} benötigt – regeneriert alle 30s)`, "err");
          return;
        }
        openSkillChallenge({
          title: `Verbrechen (${nerveCost} Nerve)`,
          difficulty,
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
            const newXp = (me.xp || 0) + res.xpGain;
            const newLevel = Math.max(me.level || 1, calcLevelFromXp(newXp));
            await updatePlayer(me.uid, {
              nerve: Math.max(0, currentNerve - nerveCost),
              dirtyCash: (me.dirtyCash || 0) + res.dirtyGain,
              xp: newXp,
              level: newLevel,
              heat: Math.min(100, (me.heat || 0) + res.heatGain),
              crimesDone: (me.crimesDone || 0) + 1,
              loot
            });
            showToast(res.msg, "ok");
          },
          onFail: async () => {
            await updatePlayer(me.uid, {
              nerve: Math.max(0, currentNerve - nerveCost),
              heat: Math.min(100, (me.heat || 0) + 5)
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
      }
    });
  } else if (activeSub === "economy") {
    renderEconomyView({
      container,
      me,
      onGather: async (spotId) => {
        const curEn = me.energy ?? 100;
        if (curEn < 5) return showToast("Nicht genug Energy (5 benötigt)!", "err");
        openSkillChallenge({
          title: "Rohstoffe abbauen (-5 Energy)",
          difficulty: 1,
          onSuccess: async () => {
            const drop = resolveGather(spotId);
            if (!drop) return;
            const resources = { ...(me.resources || {}) };
            resources[drop.dropId] = (resources[drop.dropId] || 0) + drop.qty;
            const sk = addSkillXp(me, "gathering", 25);
            playSound("coin");
            await updatePlayer(me.uid, { energy: curEn - 5, resources, rpgSkills: sk.rpgSkills });
            showToast(`+${drop.qty} ${drop.name} gesammelt! (+25 Sammeln-XP${sk.leveledUp ? ` · 🎉 Sammeln Lvl ${sk.newLevel}!` : ""})`, "ok");
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { energy: curEn - 5 });
            showToast("Abbau verfehlt! -5 Energy, keine Rohstoffe.", "err");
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
        const cashGain = Math.round(coins * 120);
        if (cashGain <= 0) return;
        await updatePlayer(me.uid, { cryptoCoins: 0, cash: (me.cash || 0) + cashGain });
        showToast(`Coins für +${cashGain.toLocaleString("de-DE")} € verkauft!`, "ok");
      },
      onSellLoot: async (lootId) => {
        const item = LOOT_ITEMS[lootId];
        if ((me.loot?.[lootId] || 0) < 1) return;
        const loot = { ...(me.loot || {}) };
        loot[lootId] -= 1;
        await updatePlayer(me.uid, { loot, cash: (me.cash || 0) + item.value });
        showToast(`${item.name} für +${item.value} € verkauft!`, "ok");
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
  } else if (activeSub === "combat") {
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
        const happyMult = 1 + (me.happy ?? 100) / 500;
        const eduMult = (me.courses || []).includes("edu_sport") ? 1.1 : 1.0;
        const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
        const gain = Number((2 * gym.mult * happyMult * eduMult).toFixed(1));
        stats[stat] = Number((stats[stat] + gain).toFixed(1));
        playSound("click");
        await updatePlayer(me.uid, { ...spent, energy: curEn - 5, stats });
        showToast(`${stat.toUpperCase()} +${gain} trainiert! (-5 Energy)`, "ok");
      },
      onUnlockGym: async (gymId) => {
        const gym = GYMS.find((g) => g.id === gymId);
        const spent = spendMoney(me, gym.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, gym: gymId });
        showToast(`${gym.name} freigeschaltet!`, "ok");
      },
      onBuyHappyItem: async (id) => {
        const h = HAPPY_ITEMS[id];
        if (!h) return;
        const spent = spendMoney(me, h.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const newHappy = (me.happy ?? 100) + h.happyGain;
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, happy: newHappy });
        showToast(`${h.name} genutzt! Happy: ${newHappy}`, "ok");
      },
      onBuyAmmo: async (ammoId) => {
        const am = AMMO_TYPES[ammoId];
        if (!am) return;
        const cost = am.cost * 10;
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const ammo = { ...(me.ammo || {}), [ammoId]: (me.ammo?.[ammoId] || 0) + 10 };
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, ammo });
        showToast(`+10× ${am.name} gekauft!`, "ok");
      },
      onBuyEquip: async (slot, id) => {
        const map = { primary: WEAPONS_PRIMARY, melee: WEAPONS_MELEE, throwable: WEAPONS_THROWABLE, body: ARMOR_BODY, helmet: ARMOR_HELMET };
        const item = map[slot]?.[id];
        if (!item) return;
        const spent = spendMoney(me, item.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const loadout = { ...(me.loadout || {}), [slot]: id };
        await updatePlayer(me.uid, { ...spent, loadout });
        showToast(`${item.name} ausgerüstet!`, "ok");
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
        const drugs = { ...(me.drugs || {}), [id]: me.drugs[id] - 1 };
        if (Math.random() < d.odChance) {
          playSound("siren");
          await updatePlayer(me.uid, { drugs, hp: 10, energy: 0, happy: 0, hospitalUntil: Date.now() + 90000 });
          return showToast(`Überdosis! Ressourcen auf 0 & 90s Krankenhaus.`, "err");
        }
        const patch = { drugs, addiction: Math.min(100, (me.addiction || 0) + d.addiction) };
        if (id === "xanax") {
          patch.energy = (me.energy ?? 100) + 250;
          showToast(`Xanax genommen! +250 Energy!`, "ok");
        } else if (id === "ecstasy") {
          patch.happy = (me.happy ?? 100) * 2;
          showToast(`Ecstasy genommen! Happy verdoppelt (${patch.happy})!`, "ok");
        } else {
          const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
          stats.str = Number((stats.str + 3 * d.gymBoost).toFixed(1));
          patch.stats = stats;
          showToast(`${d.name} genommen! +Strength Boost`, "ok");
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
        const target = st.players[f.targetUid];
        const eq = me.loadout || {};
        let dmg = 10 + Math.round((me.stats?.str || 10) * 0.4);
        let label = "Fäuste";

        if (move === "primary" && eq.primary) {
          const w = WEAPONS_PRIMARY[eq.primary];
          const ammoType = w.ammoType || "standard";
          if ((me.ammo?.[ammoType] || 0) < 1) {
            return showToast(`Keine ${AMMO_TYPES[ammoType].name} mehr! Kaufe Munition im Shop.`, "err");
          }
          const ammo = { ...(me.ammo || {}), [ammoType]: me.ammo[ammoType] - 1 };
          await updatePlayer(me.uid, { ammo });
          dmg = Math.round((w.dmg + (me.stats?.str || 10) * 0.5) * AMMO_TYPES[ammoType].dmgMult);
          label = w.name;
        } else if (move === "melee" && eq.melee) {
          const w = WEAPONS_MELEE[eq.melee];
          dmg = Math.round(w.dmg + (me.stats?.str || 10) * 0.45);
          label = w.name;
        } else if (move === "throwable" && eq.throwable) {
          const w = WEAPONS_THROWABLE[eq.throwable];
          dmg = Math.round(w.dmg + 15);
          label = w.name;
          const loadout = { ...(me.loadout || {}), throwable: null };
          await updatePlayer(me.uid, { loadout });
        }

        f.enemyHp = Math.max(0, f.enemyHp - dmg);
        f.log.unshift(`🎯 Du triffst ${f.targetName} mit ${label} für ${dmg} Schaden!`);

        if (f.enemyHp <= 0) {
          f.won = true;
          f.log.unshift(`🏆 ${f.targetName} ist besiegt! Wähle: Ausrauben, Krankenhaus oder Liegen lassen.`);
          playSound("win");
        } else {
          const enDmg = Math.max(4, Math.round(12 + (target?.stats?.str || 10) * 0.25 - (me.stats?.def || 10) * 0.15));
          f.myHp = Math.max(0, f.myHp - enDmg);
          f.log.unshift(`💥 ${f.targetName} kontert für ${enDmg} Schaden!`);
          if (f.myHp <= 0) {
            clearTurnFight();
            playSound("siren");
            await updatePlayer(me.uid, { hp: 10, hospitalUntil: Date.now() + 60000 });
            showToast(`Du wurdest von ${f.targetName} besiegt! 60s Krankenhaus.`, "err");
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
        if (outcome === "mug" && target) {
          const lossMult = target.staff?.guard ? 0.18 : 0.25;
          const steal = Math.round((target.cash || 0) * lossMult) + (target.bounty || 0);
          await updatePlayer(me.uid, { cash: (me.cash || 0) + steal, pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills });
          await updatePlayer(target.uid, { cash: Math.max(0, (target.cash || 0) - Math.round((target.cash || 0) * lossMult)), bounty: 0, hospitalUntil: Date.now() + 60000 });
          await addEvent(`💰 ${me.name} hat ${target.name} ausgeraubt (+${steal.toLocaleString("de-DE")} €)!`);
          showToast(`Ausgeraubt! +${steal.toLocaleString("de-DE")} €`, "ok");
        } else if (outcome === "hosp" && target) {
          await updatePlayer(me.uid, { pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills });
          await updatePlayer(target.uid, { hospitalUntil: Date.now() + 120000 });
          await addEvent(`🏥 ${me.name} hat ${target.name} für 120s ins Krankenhaus geschickt!`);
          showToast(`${target.name} liegt für 120s im Krankenhaus!`, "ok");
        } else {
          await updatePlayer(me.uid, { xp: (me.xp || 0) + 80, pvpWins: (me.pvpWins || 0) + 1, rpgSkills: sk.rpgSkills });
          showToast(`Kampf beendet! +80 Bonus-XP & +45 Kampf-XP`, "ok");
        }
      },
      onSpy: async (targetUid) => {
        const target = st.players[targetUid];
        const spent = spendMoney(me, 500);
        if (!spent || !target) return showToast("500 € benötigt!", "err");
        await updatePlayer(me.uid, spent);
        showToast(`Spionage ${target.name}: Bargeld ${target.cash || 0} €, Kampfkraft ${calcBattlePower(target)}`, "ok");
      },
      onPlaceBounty: async (targetUid) => {
        const target = st.players[targetUid];
        const spent = spendMoney(me, 1000);
        if (!spent || !target) return showToast("1.000 € benötigt!", "err");
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { bounty: (target.bounty || 0) + 1000 });
        await addEvent(`🎯 1.000 € Kopfgeld auf ${target.name} ausgesetzt!`);
        showToast(`Kopfgeld auf ${target.name} ausgesetzt!`, "ok");
      }
    });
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
        const hasPilot = Boolean(me.staff?.pilot || me.housing === "island");
        const effCost = hasPilot ? Math.round(c.cost * 0.75) : c.cost;
        const effMin = hasPilot ? Math.round(c.min * 0.75) : c.min;
        const spent = spendMoney(me, effCost);
        if (!spent) return showToast("Nicht genug Geld für den Flug!", "err");
        playSound("click");
        await updatePlayer(me.uid, {
          ...spent,
          energy: curEn - 15,
          travel: { status: "in_flight", country: countryId, arrivesAt: Date.now() + effMin * 60 * 1000, suitcase: me.travel?.suitcase || {} }
        });
        showToast(`Abflug nach ${c.name}! Flugzeit: ${effMin} Minuten.`, "ok");
      },
      onBuyAbroadItem: async () => {
        const c = TRAVEL_COUNTRIES[me.travel?.country];
        if (!c) return;
        const suitcase = { ...(me.travel?.suitcase || {}) };
        const total = Object.values(suitcase).reduce((a, b) => a + b, 0);
        if (total >= 10) return showToast("Dein Reisekoffer (max. 10 Items) ist voll!", "err");
        const spent = spendMoney(me, c.itemCost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        suitcase[c.id] = (suitcase[c.id] || 0) + 1;
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, travel: { ...me.travel, status: "abroad", suitcase } });
        showToast(`1× ${c.item} in den Koffer gepackt!`, "ok");
      },
      onFlyHome: async () => {
        const c = TRAVEL_COUNTRIES[me.travel?.country];
        const smugLvl = getSkillLevel(me, "smuggling");
        const effRisk = c ? Math.max(0.02, c.risk - (smugLvl - 1) * 0.015) : 0.1;
        if (Math.random() < effRisk) {
          playSound("siren");
          await updatePlayer(me.uid, { travel: { status: "home", country: null, arrivesAt: 0, suitcase: {} }, jailUntil: Date.now() + 60000 });
          return showToast("Zoll-Kontrolle bei der Rückkehr! Ware beschlagnahmt & 60s Knast.", "err");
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
        showToast("Schweiz-Rehab abgeschlossen: Sucht auf 0% geheilt!", "ok");
      },
      onHuntSouthAfrica: async () => {
        const curEn = me.energy ?? 100;
        if (curEn < 10) return showToast("10 Energy benötigt!", "err");
        const gain = Math.round(400 + Math.random() * 800);
        playSound("coin");
        await updatePlayer(me.uid, { energy: curEn - 10, cash: (me.cash || 0) + gain });
        showToast(`Großwildjagd erfolgreich! +${gain} € Beute`, "ok");
      },
      onCaymanDeposit: async () => {
        const spent = spendMoney(me, 2000);
        if (!spent) return showToast("2.000 € benötigt!", "err");
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, caymanBank: (me.caymanBank || 0) + 2000 });
        showToast("2.000 € sicher auf dem Cayman-Konto geparkt!", "ok");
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
        showToast(`Alle Souvenirs für +${totalCash.toLocaleString("de-DE")} € an Sammler verkauft!`, "ok");
      }
    });
  } else if (activeSub === "jobs") {
    renderJobsView({
      container,
      me,
      onTakeJob: async (jobId) => {
        await updatePlayer(me.uid, { job: jobId, jobRank: 1 });
        showToast(`Neuer Beruf: ${JOBS[jobId].name}!`, "ok");
      },
      onWorkShift: async () => {
        const j = JOBS[me.job];
        if (!j) return;
        const pay = Math.round(j.salary * (1 + ((me.jobRank || 1) - 1) * 0.25));
        const ws = { man: 10, int: 10, end: 10, ...(me.workingStats || {}) };
        ws[j.stat || "end"] += 3;
        playSound("coin");
        await updatePlayer(me.uid, { cash: (me.cash || 0) + pay, jobRank: Math.min(5, (me.jobRank || 1) + 0.2), workingStats: ws });
        showToast(`Schicht beendet: +${pay} € & +3 Working Stats!`, "ok");
      },
      onTakeCourse: async (courseId) => {
        const c = COURSES.find((x) => x.id === courseId);
        const spent = spendMoney(me, c.cost);
        if (!spent) return showToast("Nicht genug Geld für den Kurs!", "err");
        const courses = [...(me.courses || []), courseId];
        await updatePlayer(me.uid, { ...spent, courses });
        showToast(`Kurs "${c.name}" abgeschlossen!`, "ok");
      }
    });
  } else if (activeSub === "racing") {
    renderRacingView({
      container,
      me,
      players: st.players,
      onBuyCar: async (carId) => {
        const c = CARS[carId];
        const spent = spendMoney(me, c.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, car: carId });
        showToast(`${c.name} gekauft!`, "ok");
      },
      onTuneCar: async (partId) => {
        const p = TUNING_PARTS[partId];
        const cost = Math.round(p.cost * (me.job === "mechanic" ? 0.7 : 1));
        const spent = spendMoney(me, cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const carParts = { ...(me.carParts || {}), [partId]: (me.carParts?.[partId] || 0) + 1 };
        await updatePlayer(me.uid, { ...spent, carParts });
        showToast(`${p.name} eingebaut!`, "ok");
      },
      onRace: async (targetUid) => {
        const bet = targetUid ? 1000 : 500;
        const spent = spendMoney(me, bet);
        if (!spent) return showToast("Nicht genug Geld für Einsatz!", "err");
        const myPow = calcCarPower(me) * (0.85 + Math.random() * 0.3);
        const enPow = targetUid ? calcCarPower(st.players[targetUid]) * (0.85 + Math.random() * 0.3) : 120 * (0.85 + Math.random() * 0.3);
        if (myPow >= enPow) {
          await updatePlayer(me.uid, { ...spent, cash: (spent.cash || 0) + bet * 2 });
          showToast(`Rennen gewonnen! +${bet * 2} €`, "ok");
        } else {
          await updatePlayer(me.uid, spent);
          showToast("Rennen verloren!", "err");
        }
      },
      onPinkSlipRace: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target || !target.car || !me.car) return;
        const myPow = calcCarPower(me) * (0.85 + Math.random() * 0.3);
        const enPow = calcCarPower(target) * (0.85 + Math.random() * 0.3);
        if (myPow >= enPow) {
          playSound("win");
          await updatePlayer(me.uid, { car: target.car, carParts: target.carParts || {} });
          await updatePlayer(targetUid, { car: null, carParts: {} });
          await addEvent(`🔥 ${me.name} gewinnt ein Pink-Slip-Rennen und übernimmt ${target.name}s Auto!`);
          showToast(`PINK-SLIP GEWONNEN! Du hast ${target.name}s Auto übernommen!`, "ok");
        } else {
          playSound("fail");
          await updatePlayer(targetUid, { car: me.car, carParts: me.carParts || {} });
          await updatePlayer(me.uid, { car: null, carParts: {} });
          await addEvent(`🔥 ${me.name} verliert sein Auto im Pink-Slip-Rennen an ${target.name}!`);
          showToast(`Pink-Slip verloren! Dein Auto gehört jetzt ${target.name}!`, "err");
        }
      }
    });
  } else if (activeSub === "factions") {
    renderFactionsAndEmpireView({
      container,
      me,
      players: st.players,
      onCreateGang: async (gangName, gangColor) => {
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
      onGangDonate: async (amt) => {
        const spent = spendMoney(me, amt);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, gangBank: (me.gangBank || 0) + amt });
        showToast(`+${amt} € in die Gang-Kasse eingezahlt!`, "ok");
      },
      onBuyGangUpgrade: async (type, cost) => {
        if ((me.gangBank || 0) < cost) return showToast(`Nicht genug in der Gang-Kasse (${cost} € benötigt)!`, "err");
        const gangUpgrades = { ...(me.gangUpgrades || {}), [type]: true };
        playSound("win");
        await updatePlayer(me.uid, { gangBank: (me.gangBank || 0) - cost, gangUpgrades });
        showToast(`Gang-Upgrade "${type}" freigeschaltet!`, "ok");
      },
      onBuyHousing: async (houseId) => {
        const h = HOUSING_TIERS.find((x) => x.id === houseId);
        const spent = spendMoney(me, h.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, housing: houseId });
        showToast(`${h.name} gekauft!`, "ok");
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
      }
    });
  } else if (activeSub === "missions") {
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
      }
    });
  } else if (activeSub === "casino") {
    renderCasinoView({
      container,
      me,
      maxBet: casinoMaxBet,
      onPlayCasino: async (game, bet, setResult) => {
        const spent = spendMoney(me, bet);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const res = resolveCasinoGame(game, bet);
        playSound(res.win > 0 ? "coin" : "fail");
        const patch = { ...spent, cash: (spent.cash || 0) + res.win };
        if (res.hospital) patch.hospitalUntil = Date.now() + 90000;
        await updatePlayer(me.uid, patch);
        setResult(res.msg);
      }
    });
  } else if (activeSub === "extras") {
    renderExtrasView({
      container,
      me,
      players: st.players,
      events: st.events,
      onClaimDaily: async () => {
        const streak = (me.dailyStreak || 0) + 1;
        const bonus = streak * 500;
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
        const spent = spendMoney(me, 1000);
        if (!spent) return showToast("1.000 € Einsatz benötigt!", "err");
        openSkillChallenge({
          title: "Co-op-Heist: Zentralbank-Konvoi",
          difficulty: 2,
          onSuccess: async () => {
            const gain = Math.round(2500 + Math.random() * 2500);
            playSound("win");
            await updatePlayer(me.uid, {
              ...spent,
              nerve: curNerve - 8,
              dirtyCash: (me.dirtyCash || 0) + gain,
              xp: (me.xp || 0) + 120
            });
            await addEvent(`🤝 ${me.name} hat beim Co-op-Heist ${gain.toLocaleString("de-DE")} € Schwarzgeld erbeutet!`);
            showToast(`Co-op-Heist geglückt! +${gain.toLocaleString("de-DE")} € Schwarzgeld (+120 XP)`, "ok");
          },
          onFail: async () => {
            playSound("fail");
            await updatePlayer(me.uid, { ...spent, nerve: curNerve - 8 });
            showToast("Co-op-Heist verfehlt! -8 Nerve & Einsatz verloren.", "err");
          }
        });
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
  } else if (activeSub === "complete") {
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
  } else if (activeSub === "social") {
    renderSocialView({
      container,
      me,
      players: st.players,
      events: st.events,
      onSendChat: async (txt) => {
        await addEvent(`💬 ${me.name}: ${txt}`);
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
        const spent = spendMoney(me, amount);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const target = st.players[targetUid];
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { cash: (target?.cash || 0) + amount });
        await addEvent(`🤝 ${me.name} hat ${target?.name || "Spieler"} ${amount} € gesendet.`);
        showToast(`${amount} € gesendet!`, "ok");
      },
      onSendTradeOffer: async (targetUid, giveCash, boosterId, askCash) => {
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
        trades.splice(idx, 1);
        await updatePlayer(me.uid, { incomingTrades: trades });
        showToast("Trade abgelehnt.", "ok");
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
  }

  if (HOW_TO_TEXT[activeSub] && !container.querySelector(".how-to-box")) {
    const box = document.createElement("div");
    box.className = "how-to-box";
    box.innerHTML = `<strong>ℹ️ Wie funktioniert das?</strong> <span>${HOW_TO_TEXT[activeSub]}</span>`;
    container.prepend(box);
  }
}
