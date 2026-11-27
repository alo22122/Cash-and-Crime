// Zentraler Hub für alle 16 Torn-Imperium-Systeme
import { updatePlayer, addEvent, resetDemoState, createMarketListing } from "../firebase-service.js";
import { RESOURCES, INTERMEDIATES, SUPPLIERS, TOOLS, LOOT_ITEMS, MINING_RIGS, WEAPONS_PRIMARY, WEAPONS_MELEE, WEAPONS_THROWABLE, ARMOR_BODY, ARMOR_HELMET, MEDS, DRUGS, COUNTRIES } from "../data/catalog.js";
import { renderCrimesView, resolveCrimeExecution, getBailCost, calcLevelFromXp } from "./crimes.js";
import { renderEconomyView, resolveGather, canAffordRecipe, consumeRecipe, getCraftReqLevel } from "./economy.js";
import { renderCombatView, GYMS, calcBattlePower } from "./combat.js";
import { renderTravelView, COUNTRY_REQ_LEVEL } from "./travel.js";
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
        const gym = GYMS.find((g) => g.id === (me.gym || "backyard")) || GYMS[0];
        const spent = spendMoney(me, gym.trainCost);
        if (!spent) return showToast("Nicht genug Geld fürs Training!", "err");
        const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
        stats[stat] = Number((stats[stat] + 2 * gym.mult).toFixed(1));
        await updatePlayer(me.uid, { ...spent, stats });
        showToast(`${stat.toUpperCase()} trainiert!`, "ok");
      },
      onUnlockGym: async (gymId) => {
        const gym = GYMS.find((g) => g.id === gymId);
        const spent = spendMoney(me, gym.cost);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        await updatePlayer(me.uid, { ...spent, gym: gymId });
        showToast(`${gym.name} freigeschaltet!`, "ok");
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
          await updatePlayer(me.uid, { drugs, hp: 10, hospitalUntil: Date.now() + 90000 });
          return showToast(`Überdosis! Du liegst 90s im Krankenhaus.`, "err");
        }
        const stats = { str: 10, def: 10, spd: 10, dex: 10, ...(me.stats || {}) };
        stats.str = Number((stats.str + 3 * d.gymBoost).toFixed(1));
        await updatePlayer(me.uid, { drugs, stats, addiction: Math.min(100, (me.addiction || 0) + d.addiction) });
        showToast(`${d.name} genommen! +Strength Boost`, "ok");
      },
      onAttack: async (targetUid) => {
        const target = st.players[targetUid];
        if (!target) return;
        const myPow = calcBattlePower(me) * (0.9 + Math.random() * 0.2);
        const enPow = calcBattlePower(target) * (0.9 + Math.random() * 0.2);
        if (myPow >= enPow) {
          const steal = Math.round((target.cash || 0) * 0.25) + (target.bounty || 0);
          await updatePlayer(me.uid, { cash: (me.cash || 0) + steal, pvpWins: (me.pvpWins || 0) + 1 });
          await updatePlayer(targetUid, { cash: Math.max(0, (target.cash || 0) - Math.round((target.cash || 0) * 0.25)), bounty: 0, hospitalUntil: Date.now() + 60000 });
          await addEvent(`⚔️ ${me.name} hat ${target.name} besiegt und ${steal} € erbeutet!`);
          showToast(`Sieg! +${steal.toLocaleString("de-DE")} € erbeutet!`, "ok");
        } else {
          await updatePlayer(me.uid, { hospitalUntil: Date.now() + 60000 });
          showToast(`Niederlage gegen ${target.name}! Du landest im Krankenhaus.`, "err");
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
      onFlyAndSmuggle: async (countryId) => {
        const c = COUNTRIES[countryId];
        const reqLvl = COUNTRY_REQ_LEVEL[countryId] || 3;
        if ((me.level || 1) < reqLvl) return showToast(`Flug nach ${c.name} erst ab Level ${reqLvl}!`, "err");
        const curEn = me.energy ?? 100;
        if (curEn < 15) return showToast("Nicht genug Energy (15 benötigt)!", "err");
        const spent = spendMoney(me, c.flightCost);
        if (!spent) return showToast("Nicht genug Geld für den Flug!", "err");
        const smugLvl = getSkillLevel(me, "smuggling");
        const effRisk = Math.max(0.02, c.customsRisk - (smugLvl - 1) * 0.015);
        if (Math.random() < effRisk) {
          playSound("siren");
          await updatePlayer(me.uid, { ...spent, energy: curEn - 15, jailUntil: Date.now() + 60000 });
          return showToast(`Zoll-Kontrolle in ${c.name}! 60s Knast.`, "err");
        }
        const profit = Math.round(c.flightCost * (1.45 + Math.random() * 0.6));
        const sk = addSkillXp(me, "smuggling", 40);
        playSound("coin");
        await updatePlayer(me.uid, { ...spent, energy: curEn - 15, dirtyCash: (me.dirtyCash || 0) + profit, rpgSkills: sk.rpgSkills });
        showToast(`Schmuggel aus ${c.name} erfolgreich! +${profit} € Schwarzgeld (+40 Schmuggeln-XP).`, "ok");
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
        await updatePlayer(me.uid, { cash: (me.cash || 0) + pay, jobRank: Math.min(5, (me.jobRank || 1) + 0.2) });
        showToast(`Schicht beendet: +${pay} € Gehalt!`, "ok");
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
        await updatePlayer(me.uid, { ...spent, cash: (spent.cash || 0) + res.win });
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
      onSendMoney: async (targetUid, amount) => {
        const spent = spendMoney(me, amount);
        if (!spent) return showToast("Nicht genug Geld!", "err");
        const target = st.players[targetUid];
        await updatePlayer(me.uid, spent);
        await updatePlayer(targetUid, { cash: (target?.cash || 0) + amount });
        await addEvent(`🤝 ${me.name} hat ${target?.name || "Spieler"} ${amount} € gesendet.`);
        showToast(`${amount} € gesendet!`, "ok");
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
