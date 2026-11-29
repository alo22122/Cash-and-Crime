import {
  initService,
  registerWithPassword,
  loginWithPassword,
  logoutUser,
  joinLobby,
  updatePlayer,
  addEvent,
  createMarketListing,
  removeMarketListing,
  resetDemoState,
  getMode,
  getUid
} from "./firebase-service.js";
import { startHackMinigame, startSafeMinigame, runCrashRound } from "./minigames.js";
import { initTornHub, renderTornHub } from "./systems/torn-hub.js?v=45";
import { CITY_STOCKS, WEAPONS_PRIMARY, WEAPONS_MELEE, WEAPONS_THROWABLE, ARMOR_BODY, ARMOR_HELMET, MEDS, DRUGS, TOOLS, LOOT_ITEMS, RESOURCES, INTERMEDIATES } from "./data/catalog.js?v=40";
import { BOOSTERS } from "./systems/npc-shop.js?v=44";
import { getHouseMaxEnergy } from "./systems/factions.js";
import { getMaxNerve, getLevelProgressInfo } from "./systems/crimes.js?v=30";

const ROLES = {
  hacker: { label: "Tech & Hacker", bonusItem: "hackKit" },
  engineer: { label: "Werkstatt & Tresor", bonusItem: "drill" },
  financier: { label: "Finanz & Immobilien", bonusItem: null },
  smuggler: { label: "Schmuggler & Logistik", bonusItem: "getawayCar" }
};

const ITEMS = {
  hackKit: { name: "Hacking-Kit", baseCost: 350, desc: "Verbessert Terminal-Hack & nötig für Krypto-Heist", craftRole: "hacker" },
  drill: { name: "Tresor-Bohrer", baseCost: 450, desc: "Verbessert Tresor-Knacken & nötig für Bank-Heist", craftRole: "engineer" },
  securityModule: { name: "Security-Modul", baseCost: 600, desc: "Erhöht deine Security um +1 gegen PvP-Überfälle", craftRole: "engineer" },
  getawayCar: { name: "Fluchtauto", baseCost: 750, desc: "Nötig für große Heists & senkt Heat", craftRole: "smuggler" }
};

const PROPERTIES = {
  laundromat: { name: "Münz-Wäscherei", cost: 4500, income: 180, launderPerTick: 450 },
  club: { name: "Underground-Club", cost: 16000, income: 620, launderPerTick: 1600 },
  tower: { name: "Syndikat-Tower", cost: 55000, income: 2100, launderPerTick: 5000 }
};

let state = {
  uid: null,
  lobbyCode: "KLA7",
  players: {},
  market: [],
  events: [],
  crafting: false,
  activeCrash: null,
  crashBet: 0
};

function fmt(num) {
  return `${Math.round(num).toLocaleString("de-DE")} €`;
}

function getMe() {
  return state.players[state.uid] || null;
}

function calcNetWorth(p) {
  if (!p) return 0;
  let stockVal = 0;
  for (const [targetUid, count] of Object.entries(p.sharesOwned || {})) {
    const target = state.players[targetUid];
    if (target && targetUid !== p.uid) {
      stockVal += count * (target.stockPrice || 100);
    }
  }
  let propVal = 0;
  for (const [key, count] of Object.entries(p.properties || {})) {
    propVal += count * (PROPERTIES[key]?.cost || 0) * 0.8;
  }
  return Math.round((p.cash || 0) + (p.bank || 0) + (p.dirtyCash || 0) * 0.5 + stockVal + propVal);
}

function showToast(msg, type = "ok") {
  const area = document.getElementById("toast-area");
  if (!area) return;
  while (area.children.length >= 3) {
    area.lastElementChild.remove();
  }
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  area.prepend(el);
  setTimeout(() => el.remove(), 4500);
}

function spendCleanMoney(me, amount) {
  const totalClean = (me.cash || 0) + (me.bank || 0);
  if (totalClean < amount) return null;
  let cash = me.cash || 0;
  let bank = me.bank || 0;
  if (cash >= amount) {
    cash -= amount;
  } else {
    const rem = amount - cash;
    cash = 0;
    bank -= rem;
  }
  return { cash, bank };
}

async function applyHeat(me, rawHeat) {
  const mult = me.role === "smuggler" ? 0.75 : 1;
  let newHeat = Math.min(100, Math.round((me.heat || 0) + rawHeat * mult));
  if (newHeat >= 85 && Math.random() < 0.55) {
    // Razzia!
    const lostDirty = Math.round((me.dirtyCash || 0) * 0.6);
    const fine = Math.min(me.cash || 0, 1200);
    await updatePlayer(me.uid, {
      dirtyCash: Math.max(0, (me.dirtyCash || 0) - lostDirty),
      cash: Math.max(0, (me.cash || 0) - fine),
      heat: 25
    });
    showToast(`RAZZIA! Polizei hat ${fmt(lostDirty)} Schwarzgeld & ${fmt(fine)} Bargeld beschlagnahmt!`, "err");
    await addEvent(`${me.name} wurde bei einer Razzia erwischt (-${fmt(lostDirty + fine)})!`, "crime");
    return;
  }
  await updatePlayer(me.uid, { heat: newHeat });
}

// ---------------- INIT & LOBBY ----------------
async function boot() {
  const banner = document.getElementById("mode-banner");
  const res = await initService();
  state.uid = res.uid;

  if (res.mode === "firebase") {
    banner.innerHTML = `<strong class="text-green">Firebase Live-Modus aktiv:</strong> Echtzeit-Multiplayer über Firestore verbunden.`;
  } else {
    banner.innerHTML = `<strong class="text-gold">Klassen-Demo-Modus aktiv:</strong> Läuft lokal mit 4 simulierten Mitschülern. (Für echtes Online-Spiel trage deine Firebase-Daten in <code>firebase-config.js</code> ein.)`;
  }

  setupTabs();
  setupActions();

  const authErrorEl = document.getElementById("auth-error");
  const submitBtn = document.getElementById("auth-submit-btn");
  const roleSection = document.getElementById("role-section");

  document.querySelectorAll('input[name="auth-mode"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const isLogin = radio.value === "login" && radio.checked;
      roleSection?.classList.toggle("hidden", isLogin);
      submitBtn.textContent = isLogin ? "Einloggen & Lobby betreten" : "Registrieren & bei 0 € starten";
      authErrorEl.classList.add("hidden");
    });
  });

  document.getElementById("btn-logout").addEventListener("click", async () => {
    localStorage.removeItem("cc_player_name");
    await logoutUser();
    location.reload();
  });

  const savedName = localStorage.getItem("cc_player_name");
  if (res.uid && savedName) {
    const savedCode = localStorage.getItem("cc_lobby_code") || "GLOBAL";
    state.lobbyCode = savedCode;
    joinLobby({
      lobbyCode: savedCode,
      playerName: savedName,
      role: "none",
      callbacks: {
        onPlayers: (players) => {
          state.players = players;
          renderAll();
        },
        onMarket: (market) => {
          state.market = market;
          renderMarket();
        },
        onEvents: (events) => {
          state.events = events;
          renderEvents();
        }
      }
    }).then(() => {
      document.getElementById("lobby-screen")?.classList.add("hidden");
      document.getElementById("game-shell")?.classList.remove("hidden");
    }).catch(() => {});
  }

  document.getElementById("join-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    authErrorEl.classList.add("hidden");

    const authMode = document.querySelector('input[name="auth-mode"]:checked').value;
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const name = document.getElementById("player-name").value.trim() || "Spieler";
    const code = document.getElementById("lobby-code").value.trim().toUpperCase() || "GLOBAL";
    const role = document.querySelector('input[name="role"]:checked')?.value || "none";

    try {
      if (authMode === "register") {
        state.uid = await registerWithPassword(email, password);
      } else {
        state.uid = await loginWithPassword(email, password);
      }
    } catch (err) {
      let msg = "Anmeldung fehlgeschlagen: " + (err.message || err.code);
      if (err.code === "auth/email-already-in-use") msg = "Diese E-Mail ist bereits registriert. Bitte wähle 'Einloggen'.";
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") msg = "E-Mail oder Passwort ist falsch.";
      if (err.code === "auth/weak-password") msg = "Das Passwort muss mindestens 6 Zeichen lang sein.";
      if (err.code === "auth/invalid-email") msg = "Bitte gib eine gültige E-Mail-Adresse ein.";
      authErrorEl.textContent = msg;
      authErrorEl.classList.remove("hidden");
      return;
    }

    localStorage.setItem("cc_player_name", name);
    localStorage.setItem("cc_lobby_code", code);
    state.lobbyCode = code;
    await joinLobby({
      lobbyCode: code,
      playerName: name,
      role,
      callbacks: {
        onPlayers: (players) => {
          state.players = players;
          renderAll();
        },
        onMarket: (market) => {
          state.market = market;
          renderMarket();
        },
        onEvents: (events) => {
          state.events = events;
          renderEvents();
        }
      }
    });

    document.getElementById("lobby-screen").classList.add("hidden");
    document.getElementById("game-shell").classList.remove("hidden");
    if (getMode() === "demo") {
      document.getElementById("btn-reset-demo").classList.remove("hidden");
    }
    startPassiveLoop();
  });
}

function setupTabs() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });
}

function startPassiveLoop() {
  setInterval(async () => {
    const me = getMe();
    if (!me) return;

    let dirty = me.dirtyCash || 0;
    let bank = me.bank || 0;
    let passiveIncome = 0;
    let laundered = 0;

    for (const [propKey, count] of Object.entries(me.properties || {})) {
      if (!count) continue;
      const def = PROPERTIES[propKey];
      const incomeMult = me.role === "financier" ? 1.25 : 1;
      passiveIncome += count * def.income * incomeMult;
      const canLaunder = Math.min(dirty, count * def.launderPerTick);
      dirty -= canLaunder;
      laundered += canLaunder;
    }

    // Stock Benefit Blocks (ab 10 Aktien Dividende)
    for (const [targetUid, shares] of Object.entries(me.sharesOwned || {})) {
      if (targetUid !== me.uid && shares >= 10) passiveIncome += Math.floor(shares / 10) * 150;
    }
    for (const [sym, shares] of Object.entries(me.cityShares || {})) {
      if (shares >= 10 && CITY_STOCKS[sym]) passiveIncome += Math.floor(shares / 10) * CITY_STOCKS[sym].dividend;
    }

    const totalCleanGain = Math.round(passiveIncome + laundered);
    window.__ccHeatTick = (window.__ccHeatTick || 0) + 1;
    const heat = (window.__ccHeatTick % 3 === 0) ? Math.max(0, (me.heat || 0) - 1) : (me.heat || 0);

    // Recalculate own stock price based on net worth
    const nw = calcNetWorth(me);
    const targetPrice = Math.max(40, Math.round(80 + nw / 220));
    const nextPrice = Math.round((me.stockPrice || 100) * 0.7 + targetPrice * 0.3);

    if (totalCleanGain > 0 || heat !== me.heat || nextPrice !== me.stockPrice) {
      await updatePlayer(me.uid, {
        bank: bank + totalCleanGain,
        dirtyCash: dirty,
        heat,
        stockPrice: nextPrice,
        totalEarned: (me.totalEarned || 0) + totalCleanGain
      });
    }
  }, 5000);
}

// ---------------- ACTIONS ----------------
function setupActions() {
  document.getElementById("btn-reset-demo").addEventListener("click", () => {
    resetDemoState();
    showToast("Demo-Lobby zurückgesetzt!", "warn");
  });

  // Minigame 1: Hack
  document.getElementById("btn-start-hack").addEventListener("click", () => {
    const me = getMe();
    if (!me) return;
    const stage = document.getElementById("minigame-stage");
    stage.classList.remove("hidden");
    const hasHackKit = (me.inventory?.hackKit || 0) > 0;

    startHackMinigame({
      container: stage,
      hasHackKit,
      onComplete: async (res) => {
        stage.classList.add("hidden");
        if (res.cancelled) return;
        const latest = getMe();
        if (res.success) {
          const base = 550 + Math.floor(Math.random() * 550);
          const payout = Math.round(hasHackKit ? base * 2.2 : base);
          await updatePlayer(latest.uid, {
            dirtyCash: (latest.dirtyCash || 0) + payout,
            totalEarned: (latest.totalEarned || 0) + payout
          });
          await applyHeat(latest, 8);
          showToast(`Hack erfolgreich! +${fmt(payout)} Schwarzgeld erbeutet.`, "ok");
          await addEvent(`${latest.name} hat ein Firmen-Terminal gehackt (+${fmt(payout)}).`, "crime");
        } else {
          await applyHeat(latest, 10);
          showToast(`Firewall ausgelöst! Kein Geld, aber +10% Heat.`, "err");
        }
      }
    });
  });

  // Minigame 2: Safe
  document.getElementById("btn-start-safe").addEventListener("click", () => {
    const me = getMe();
    if (!me) return;
    const stage = document.getElementById("minigame-stage");
    stage.classList.remove("hidden");
    const hasDrill = (me.inventory?.drill || 0) > 0;

    startSafeMinigame({
      container: stage,
      hasDrill,
      onComplete: async (res) => {
        stage.classList.add("hidden");
        if (res.cancelled) return;
        const latest = getMe();
        if (res.success) {
          const base = 800 + Math.floor(Math.random() * 750);
          const payout = Math.round(hasDrill ? base * 2.1 : base);
          await updatePlayer(latest.uid, {
            dirtyCash: (latest.dirtyCash || 0) + payout,
            totalEarned: (latest.totalEarned || 0) + payout
          });
          await applyHeat(latest, 12);
          showToast(`Tresor geknackt! +${fmt(payout)} Schwarzgeld.`, "ok");
          await addEvent(`${latest.name} hat einen Tresor geknackt (+${fmt(payout)}).`, "crime");
        } else {
          await applyHeat(latest, 12);
          showToast(`Alarm ausgelöst! Tresor blieb zu (+12% Heat).`, "err");
        }
      }
    });
  });

  // Heist: Crypto
  document.getElementById("btn-heist-crypto").addEventListener("click", async () => {
    const me = getMe();
    if (!me) return;
    const inv = { ...(me.inventory || {}) };
    if ((inv.hackKit || 0) < 1 || (inv.getawayCar || 0) < 1) {
      showToast("Du brauchst 1× Hacking-Kit und 1× Fluchtauto (kaufe sie auf dem Marktplatz)!", "err");
      return;
    }
    inv.hackKit -= 1;
    inv.getawayCar -= 1;
    const payout = 5500 + Math.floor(Math.random() * 2500);
    await updatePlayer(me.uid, {
      inventory: inv,
      dirtyCash: (me.dirtyCash || 0) + payout,
      totalEarned: (me.totalEarned || 0) + payout
    });
    await applyHeat(getMe(), 20);
    showToast(`Krypto-Börsen-Heist gelungen! +${fmt(payout)} Schwarzgeld!`, "ok");
    await addEvent(`${me.name} hat eine Krypto-Börse ausgeraubt (+${fmt(payout)})!`, "crime");
  });

  // Heist: Central Bank
  document.getElementById("btn-heist-bank").addEventListener("click", async () => {
    const me = getMe();
    if (!me) return;
    const inv = { ...(me.inventory || {}) };
    if ((inv.drill || 0) < 1 || (inv.getawayCar || 0) < 1) {
      showToast("Du brauchst 1× Tresor-Bohrer und 1× Fluchtauto!", "err");
      return;
    }
    inv.drill -= 1;
    inv.getawayCar -= 1;
    const payout = 10500 + Math.floor(Math.random() * 4000);
    await updatePlayer(me.uid, {
      inventory: inv,
      dirtyCash: (me.dirtyCash || 0) + payout,
      totalEarned: (me.totalEarned || 0) + payout
    });
    await applyHeat(getMe(), 28);
    showToast(`ZENTRALBANK GEKNACKT! +${fmt(payout)} Schwarzgeld!`, "ok");
    await addEvent(`GROSSCOUP: ${me.name} hat die Zentralbank überfallen (+${fmt(payout)})!`, "crime");
  });

  // Cool Heat
  document.getElementById("btn-cool-heat").addEventListener("click", async () => {
    const me = getMe();
    const spent = spendCleanMoney(me, 600);
    if (!spent) {
      showToast("Nicht genug sauberes Geld (600 € benötigt).", "err");
      return;
    }
    await updatePlayer(me.uid, {
      ...spent,
      heat: Math.max(0, (me.heat || 0) - 25)
    });
    showToast("Untergetaucht! Heat um 25% gesenkt.", "ok");
  });

  // Deposit All
  document.getElementById("btn-deposit-all").addEventListener("click", async () => {
    const me = getMe();
    if (!me || (me.cash || 0) <= 0) {
      showToast("Kein Bargeld zum Einzahlen.", "warn");
      return;
    }
    const amt = me.cash;
    await updatePlayer(me.uid, { cash: 0, bank: (me.bank || 0) + amt });
    showToast(`${fmt(amt)} sicher auf die Bank eingezahlt.`, "ok");
  });

  // Launder All
  document.getElementById("btn-launder-all").addEventListener("click", async () => {
    const me = getMe();
    if (!me || (me.dirtyCash || 0) <= 0) {
      showToast("Kein Schwarzgeld zum Waschen.", "warn");
      return;
    }
    const feeRate = me.role === "financier" ? 0.05 : 0.18;
    const clean = Math.round(me.dirtyCash * (1 - feeRate));
    await updatePlayer(me.uid, {
      dirtyCash: 0,
      bank: (me.bank || 0) + clean
    });
    showToast(`${fmt(me.dirtyCash)} gewaschen → +${fmt(clean)} auf der Bank!`, "ok");
  });

  // Sell on Market
  document.getElementById("sell-item-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const me = getMe();
    const rawVal = document.getElementById("sell-item-key").value;
    const price = parseInt(document.getElementById("sell-item-price").value, 10);
    if (!me || !rawVal || !Number.isFinite(price) || price < 50) {
      showToast("Wähle ein gültiges Item und einen Preis (min. 50 €)!", "err");
      return;
    }
    const [bucket, slot, itemKey] = rawVal.split(":");
    const meta = resolveMarketItemMeta(itemKey, itemKey);
    const mode = window.__ccMarketMode || (meta.illegal ? "blackmarket" : "normal");

    if (bucket === "gear") {
      const list = me.ownedGear?.[slot] || [];
      if (!list.includes(itemKey) || me.loadout?.[slot] === itemKey) {
        return showToast("Lege dieses Item erst im Inventar ab!", "err");
      }
      await updatePlayer(me.uid, {
        ownedGear: { ...(me.ownedGear || {}), [slot]: list.filter((x) => x !== itemKey) }
      });
    } else {
      const curQty = me[bucket]?.[itemKey] || 0;
      if (curQty < 1) return showToast("Du besitzt dieses Item nicht!", "err");
      await updatePlayer(me.uid, {
        [bucket]: { ...(me[bucket] || {}), [itemKey]: curQty - 1 }
      });
    }

    await createMarketListing({
      sellerUid: me.uid,
      sellerName: me.name,
      itemKey,
      itemName: meta.name,
      marketType: mode,
      quantity: 1,
      unitPrice: price
    });
    showToast(`1× ${meta.name} für ${fmt(price)} im ${mode === "blackmarket" ? "Schwarzmarkt" : "Spieler-Markt"} angeboten.`, "ok");
  });

  // Casino: Crash
  const crashBtn = document.getElementById("btn-crash-start");
  const cashoutBtn = document.getElementById("btn-crash-cashout");
  const crashDisplay = document.getElementById("crash-display");
  const crashStatus = document.getElementById("crash-status");

  crashBtn.addEventListener("click", async () => {
    const me = getMe();
    const bet = parseInt(document.getElementById("crash-bet").value, 10);
    if (!bet || bet < 50) return;
    const spent = spendCleanMoney(me, bet);
    if (!spent) {
      showToast("Nicht genug sauberes Geld für diesen Einsatz!", "err");
      return;
    }
    await updatePlayer(me.uid, spent);
    state.crashBet = bet;
    crashBtn.classList.add("hidden");
    cashoutBtn.classList.remove("hidden");
    crashDisplay.className = "crash-display mono text-green";
    crashStatus.textContent = "Läuft... Klicke rechtzeitig auf Auszahlen!";

    state.activeCrash = runCrashRound({
      onTick: (mult) => {
        crashDisplay.textContent = `${mult.toFixed(2)}x`;
      },
      onCrash: (at) => {
        crashDisplay.textContent = `CRASH @ ${at.toFixed(2)}x`;
        crashDisplay.className = "crash-display mono text-red";
        crashStatus.textContent = `Verloren! Einsatz (${fmt(state.crashBet)}) weg.`;
        crashBtn.classList.remove("hidden");
        cashoutBtn.classList.add("hidden");
        state.activeCrash = null;
      }
    });
  });

  cashoutBtn.addEventListener("click", async () => {
    if (!state.activeCrash) return;
    const mult = state.activeCrash.stop();
    state.activeCrash = null;
    crashBtn.classList.remove("hidden");
    cashoutBtn.classList.add("hidden");
    if (mult) {
      const win = Math.round(state.crashBet * mult);
      const me = getMe();
      await updatePlayer(me.uid, {
        bank: (me.bank || 0) + win,
        totalEarned: (me.totalEarned || 0) + win
      });
      crashDisplay.className = "crash-display mono text-gold";
      crashStatus.textContent = `Ausgezahlt bei ${mult.toFixed(2)}x → +${fmt(win)}!`;
      showToast(`Casino-Gewinn: +${fmt(win)}!`, "ok");
    }
  });

  // Casino: Dice
  document.getElementById("btn-dice-roll").addEventListener("click", async () => {
    const me = getMe();
    const bet = parseInt(document.getElementById("dice-bet").value, 10);
    if (!bet || bet < 50) return;
    const spent = spendCleanMoney(me, bet);
    if (!spent) {
      showToast("Nicht genug sauberes Geld!", "err");
      return;
    }
    const won = Math.random() < 0.48;
    const resultEl = document.getElementById("dice-result");
    if (won) {
      const payout = bet * 2;
      await updatePlayer(me.uid, {
        ...spent,
        bank: spent.bank + payout,
        totalEarned: (me.totalEarned || 0) + bet
      });
      resultEl.textContent = `GEWONNEN (+${fmt(payout)})`;
      resultEl.className = "dice-result mono text-green";
    } else {
      await updatePlayer(me.uid, spent);
      resultEl.textContent = `VERLOREN (-${fmt(bet)})`;
      resultEl.className = "dice-result mono text-red";
    }
  });
}

// ---------------- RENDERING ----------------
function renderAll() {
  const me = getMe();
  if (!me) return;

  document.getElementById("hud-lobby").textContent = state.lobbyCode;
  document.getElementById("hud-mode-tag").textContent = getMode().toUpperCase();
  document.getElementById("hud-role-tag").textContent = ROLES[me.role]?.label || me.role;
  document.getElementById("hud-cash").textContent = fmt(me.cash || 0);
  document.getElementById("hud-bank").textContent = fmt(me.bank || 0);
  const dirtyEl = document.getElementById("hud-dirty");
  if (dirtyEl) dirtyEl.textContent = fmt(me.dirtyCash || 0);
  const happyEl = document.getElementById("hud-happy");
  if (happyEl) happyEl.textContent = Math.round(me.happy ?? 150).toLocaleString("de-DE");
  document.getElementById("hud-heat").textContent = `${me.heat || 0}%`;
  document.getElementById("hud-sec").textContent = `Lv. ${me.security || 1}`;
  document.getElementById("launder-fee-label").textContent = me.role === "financier" ? "5% (Finanz-Bonus)" : "18%";

  renderCraftList(me);
  renderProperties(me);
  renderStocks(me);
  renderPvP(me);
  renderLeaderboard(me);
  const maxEn = getHouseMaxEnergy(me);
  const maxNv = getMaxNerve(me);
  const curEn = me.energy ?? 100;
  const curNv = me.nerve ?? 30;
  const curHp = me.hp ?? 100;

  const enEl = document.getElementById("hud-energy");
  if (enEl) enEl.textContent = `${curEn}/${maxEn}`;
  const nvEl = document.getElementById("hud-nerve");
  if (nvEl) nvEl.textContent = `${curNv}/${maxNv}`;
  const hpEl = document.getElementById("hud-hp");
  if (hpEl) hpEl.textContent = `${curHp}/100`;

  const barEn = document.getElementById("bar-energy");
  if (barEn) barEn.style.width = `${Math.min(100, Math.max(0, (curEn / maxEn) * 100))}%`;
  const barNv = document.getElementById("bar-nerve");
  if (barNv) barNv.style.width = `${Math.min(100, Math.max(0, (curNv / maxNv) * 100))}%`;
  const barHp = document.getElementById("bar-hp");
  if (barHp) barHp.style.width = `${Math.min(100, Math.max(0, curHp))}%`;

  const lvlInfo = getLevelProgressInfo(me);
  const lvlEl = document.getElementById("hud-level");
  if (lvlEl) lvlEl.textContent = `${lvlInfo.level}/25`;
  const xpEl = document.getElementById("hud-xp-text");
  if (xpEl) xpEl.textContent = lvlInfo.isMax ? `${lvlInfo.xp} XP (MAX)` : `${lvlInfo.xp.toLocaleString("de-DE")}/${lvlInfo.nextXp.toLocaleString("de-DE")} XP`;
  const barXp = document.getElementById("bar-xp");
  if (barXp) barXp.style.width = `${lvlInfo.pct}%`;

  renderInventory(me);
  checkMonopoly(me);
  renderTornHub({ getState: () => state, showToast });
}

function renderCraftList(me) {
  const list = document.getElementById("craft-list");
  list.innerHTML = "";
  const isSabotaged = (me.sabotagedUntil || 0) > Date.now();

  for (const [key, item] of Object.entries(ITEMS)) {
    const isSpec = item.craftRole === me.role || (me.role === "engineer" && key === "securityModule");
    const durationMs = isSpec ? 3500 : 10000;
    const cost = isSpec ? Math.round(item.baseCost * 0.7) : item.baseCost;

    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>${item.name} ${isSpec ? '<span class="tag tag-gold">3× Bonus</span>' : ""}</strong>
        <span>${item.desc} · Kosten: ${fmt(cost)} · ${(durationMs / 1000).toFixed(1)}s</span>
      </div>
      <button class="btn btn-primary btn-sm" ${state.crafting || isSabotaged ? "disabled" : ""}>
        ${isSabotaged ? "Sabotiert!" : "Bauen"}
      </button>
    `;

    row.querySelector("button").addEventListener("click", () => startCrafting(key, item, cost, durationMs));
    list.appendChild(row);
  }
}

async function startCrafting(key, item, cost, durationMs) {
  const me = getMe();
  if (state.crafting) return;
  const spent = spendCleanMoney(me, cost);
  if (!spent) {
    showToast(`Nicht genug sauberes Geld (${fmt(cost)} nötig).`, "err");
    return;
  }
  state.crafting = true;
  await updatePlayer(me.uid, spent);
  renderCraftList(getMe());

  const statusEl = document.getElementById("craft-status");
  const labelEl = document.getElementById("craft-label");
  const progEl = document.getElementById("craft-progress");
  statusEl.classList.remove("hidden");
  labelEl.textContent = `Produziere ${item.name}...`;

  const start = performance.now();
  const timer = setInterval(async () => {
    const pct = Math.min(100, ((performance.now() - start) / durationMs) * 100);
    progEl.style.width = `${pct}%`;
    if (pct >= 100) {
      clearInterval(timer);
      statusEl.classList.add("hidden");
      state.crafting = false;
      const latest = getMe();
      if (key === "securityModule") {
        // Can either keep in inventory or auto-apply? Let's put in inventory and also allow selling or equipping
        const inv = { ...(latest.inventory || {}), [key]: (latest.inventory?.[key] || 0) + 1 };
        await updatePlayer(latest.uid, {
          inventory: inv,
          security: (latest.security || 1) + 1
        });
        showToast(`${item.name} gebaut! Security +1 & im Inventar.`, "ok");
      } else {
        const inv = { ...(latest.inventory || {}), [key]: (latest.inventory?.[key] || 0) + 1 };
        await updatePlayer(latest.uid, { inventory: inv });
        showToast(`${item.name} fertiggestellt!`, "ok");
      }
      renderAll();
    }
  }, 80);
}

function renderProperties(me) {
  const list = document.getElementById("property-list");
  list.innerHTML = "";
  for (const [key, prop] of Object.entries(PROPERTIES)) {
    const owned = me.properties?.[key] || 0;
    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>${prop.name} (${owned}×)</strong>
        <span>+${fmt(prop.income)}/Tick · Wäscht ${fmt(prop.launderPerTick)}/Tick · Preis: ${fmt(prop.cost)}</span>
      </div>
      <button class="btn btn-gold btn-sm">Kaufen</button>
    `;
    row.querySelector("button").addEventListener("click", async () => {
      const latest = getMe();
      const spent = spendCleanMoney(latest, prop.cost);
      if (!spent) {
        showToast(`Nicht genug sauberes Geld (${fmt(prop.cost)}).`, "err");
        return;
      }
      const props = { ...(latest.properties || {}), [key]: (latest.properties?.[key] || 0) + 1 };
      await updatePlayer(latest.uid, { ...spent, properties: props });
      showToast(`${prop.name} gekauft!`, "ok");
      await addEvent(`${latest.name} hat eine Immobilie (${prop.name}) gekauft.`, "economy");
    });
    list.appendChild(row);
  }
}

function resolveMarketItemMeta(itemKey, itemName) {
  if (WEAPONS_PRIMARY[itemKey]) return { name: WEAPONS_PRIMARY[itemKey].name, cat: "weapons", bucket: "gear", slot: "primary", illegal: true };
  if (WEAPONS_MELEE[itemKey]) return { name: WEAPONS_MELEE[itemKey].name, cat: "weapons", bucket: "gear", slot: "melee", illegal: true };
  if (WEAPONS_THROWABLE[itemKey]) return { name: WEAPONS_THROWABLE[itemKey].name, cat: "weapons", bucket: "gear", slot: "throwable", illegal: true };
  if (ARMOR_BODY[itemKey]) return { name: ARMOR_BODY[itemKey].name, cat: "armor", bucket: "gear", slot: "body", illegal: true };
  if (ARMOR_HELMET[itemKey]) return { name: ARMOR_HELMET[itemKey].name, cat: "armor", bucket: "gear", slot: "helmet", illegal: true };
  if (BOOSTERS[itemKey]) return { name: BOOSTERS[itemKey].name, cat: "consumables", bucket: "boosters", illegal: false };
  if (MEDS[itemKey]) return { name: MEDS[itemKey].name, cat: "consumables", bucket: "meds", illegal: false };
  if (DRUGS[itemKey]) return { name: DRUGS[itemKey].name, cat: "consumables", bucket: "drugs", illegal: true };
  if (LOOT_ITEMS[itemKey]) return { name: LOOT_ITEMS[itemKey].name, cat: "tools", bucket: "loot", illegal: true };
  if (TOOLS[itemKey]) return { name: TOOLS[itemKey].name, cat: "tools", bucket: "inventory", illegal: false };
  if (RESOURCES[itemKey]) return { name: RESOURCES[itemKey].name, cat: "tools", bucket: "resources", illegal: false };
  if (INTERMEDIATES[itemKey]) return { name: INTERMEDIATES[itemKey].name, cat: "tools", bucket: "intermediates", illegal: false };
  if (ITEMS[itemKey]) return { name: ITEMS[itemKey].name, cat: "tools", bucket: "inventory", illegal: false };
  return { name: itemName || itemKey, cat: "tools", bucket: "inventory", illegal: false };
}

function getMarketHistory() {
  try { return JSON.parse(localStorage.getItem("cc_market_history") || "[]"); } catch { return []; }
}

function recordMarketSale(name, price) {
  const hist = getMarketHistory();
  hist.unshift({ name, price, at: Date.now() });
  localStorage.setItem("cc_market_history", JSON.stringify(hist.slice(0, 15)));
}

function applyMarketItemToPlayer(player, m, meta, qty) {
  if (meta.bucket === "gear") {
    const prevList = player.ownedGear?.[meta.slot] || [];
    const ownedGear = { ...(player.ownedGear || {}), [meta.slot]: [...new Set([...prevList, m.itemKey])] };
    return { ownedGear };
  }
  const bucketName = meta.bucket;
  const cur = player[bucketName] || {};
  const nextBucket = { ...cur, [m.itemKey]: (cur[m.itemKey] || 0) + qty };
  const patch = { [bucketName]: nextBucket };
  if (m.itemKey === "securityModule") patch.security = (player.security || 1) + qty;
  return patch;
}

function getBuyOrders() {
  try { return JSON.parse(localStorage.getItem("cc_buy_orders") || "[]"); } catch { return []; }
}

function saveBuyOrders(list) {
  localStorage.setItem("cc_buy_orders", JSON.stringify(list));
}

function hasItemForOrder(player, itemKey, meta) {
  if (!player) return false;
  if (meta.bucket === "gear") {
    return (player.ownedGear?.[meta.slot] || []).includes(itemKey) && player.loadout?.[meta.slot] !== itemKey;
  }
  return (player[meta.bucket]?.[itemKey] || 0) >= 1;
}

function consumeItemForOrder(player, itemKey, meta) {
  if (meta.bucket === "gear") {
    const nextList = (player.ownedGear?.[meta.slot] || []).filter((x) => x !== itemKey);
    return { ownedGear: { ...(player.ownedGear || {}), [meta.slot]: nextList } };
  }
  const cur = player[meta.bucket] || {};
  return { [meta.bucket]: { ...cur, [itemKey]: Math.max(0, (cur[itemKey] || 0) - 1) } };
}

function renderBuyOrders() {
  const list = document.getElementById("buy-orders-list");
  const me = getMe();
  if (!list || !me) return;
  const orders = getBuyOrders();
  list.innerHTML = "";
  if (orders.length === 0) {
    list.innerHTML = `<p class="muted">Keine offenen Kaufgesuche. Stelle ein Gesuch auf, wenn du etwas Bestimmtes suchst!</p>`;
    return;
  }
  for (const o of orders) {
    const meta = resolveMarketItemMeta(o.itemKey, o.itemName);
    const isMine = o.buyerUid === me.uid;
    const canDeliver = !isMine && hasItemForOrder(me, o.itemKey, meta);
    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>🔍 Suche 1× ${meta.name} — Zahle ${fmt(o.price)}</strong>
        <span>Auftraggeber: ${o.buyerName}</span>
      </div>
      <button class="btn ${isMine ? "btn-ghost" : canDeliver ? "btn-gold" : "btn-ghost"} btn-sm" ${!isMine && !canDeliver ? "disabled" : ""}>
        ${isMine ? "Zurückziehen" : canDeliver ? "✓ Liefern & Kassieren" : "Item nicht im Schrank"}
      </button>
    `;
    row.querySelector("button").addEventListener("click", async () => {
      const latest = getMe();
      const curOrders = getBuyOrders();
      const idx = curOrders.findIndex((x) => x.id === o.id);
      if (idx === -1) return renderBuyOrders();
      if (isMine) {
        curOrders.splice(idx, 1);
        saveBuyOrders(curOrders);
        await updatePlayer(latest.uid, { bank: (latest.bank || 0) + o.price });
        showToast(`Auftrag zurückgezogen (+${fmt(o.price)} erstattet).`, "warn");
        return renderBuyOrders();
      }
      if (!hasItemForOrder(latest, o.itemKey, meta)) return showToast("Item nicht (abgelegt) im Inventar!", "err");
      const removePatch = consumeItemForOrder(latest, o.itemKey, meta);
      await updatePlayer(latest.uid, { ...removePatch, bank: (latest.bank || 0) + o.price });
      const buyer = state.players[o.buyerUid];
      if (buyer) {
        const givePatch = applyMarketItemToPlayer(buyer, { itemKey: o.itemKey }, meta, 1);
        await updatePlayer(buyer.uid, givePatch);
      }
      recordMarketSale(meta.name, o.price);
      curOrders.splice(idx, 1);
      saveBuyOrders(curOrders);
      showToast(`1× ${meta.name} geliefert! +${fmt(o.price)} auf die Bank!`, "ok");
      await addEvent(`📋 ${latest.name} hat 1× ${meta.name} an ${o.buyerName} geliefert (${fmt(o.price)})!`, "economy");
      renderBuyOrders();
    });
    list.appendChild(row);
  }
}

function populateSellDropdown(me, mode) {
  const sel = document.getElementById("sell-item-key");
  const btn = document.getElementById("btn-sell-item-submit");
  if (!sel || !me) return;
  const prevVal = sel.value;
  const items = [];

  const pushBucket = (bucket, obj) => {
    for (const [id, qty] of Object.entries(obj || {})) {
      if ((qty || 0) <= 0) continue;
      const meta = resolveMarketItemMeta(id, id);
      items.push({ val: `${bucket}::${id}`, label: meta.name, qty, illegal: Boolean(meta.illegal) });
    }
  };

  pushBucket("inventory", me.inventory);
  pushBucket("resources", me.resources);
  pushBucket("intermediates", me.intermediates);
  pushBucket("meds", me.meds);
  pushBucket("boosters", me.boosters);
  pushBucket("drugs", me.drugs);
  pushBucket("loot", me.loot);

  for (const slot of ["primary", "melee", "throwable", "body", "helmet"]) {
    for (const id of (me.ownedGear?.[slot] || [])) {
      if (me.loadout?.[slot] === id) continue;
      const meta = resolveMarketItemMeta(id, id);
      items.push({ val: `gear:${slot}:${id}`, label: `${meta.name} (${slot})`, qty: 1, illegal: true });
    }
  }

  const filtered = items.filter((it) => (mode === "blackmarket" ? it.illegal : !it.illegal));
  if (filtered.length === 0) {
    sel.innerHTML = `<option value="">Keine passenden Items im Inventar</option>`;
    if (btn) btn.disabled = true;
  } else {
    sel.innerHTML = filtered.map((it) => `<option value="${it.val}">${it.label} (${it.qty}×)</option>`).join("");
    if (filtered.some((it) => it.val === prevVal)) sel.value = prevVal;
    if (btn) btn.disabled = false;
  }
}

let buyOrderDropdownReady = false;
function populateBuyOrderDropdown() {
  if (buyOrderDropdownReady) return;
  const sel = document.getElementById("buy-order-key");
  if (!sel) return;
  buyOrderDropdownReady = true;
  const groups = [
    ["🔫 Primärwaffen", Object.values(WEAPONS_PRIMARY)],
    ["🔪 Nahkampf & Wurfwaffen", [...Object.values(WEAPONS_MELEE), ...Object.values(WEAPONS_THROWABLE)]],
    ["🛡️ Rüstung & Helme", [...Object.values(ARMOR_BODY), ...Object.values(ARMOR_HELMET)]],
    ["💊 Medizin & Booster", [...Object.values(MEDS), ...Object.values(BOOSTERS)]],
    ["🌿 Drogen", Object.values(DRUGS)],
    ["🛠️ Werkzeuge & Heist-Items", [...Object.values(TOOLS), ...Object.entries(ITEMS).filter(([k]) => !TOOLS[k]).map(([id, v]) => ({ id, name: v.name }))]],
    ["⛏️ Rohstoffe & Zwischenprodukte", [...Object.values(RESOURCES), ...Object.values(INTERMEDIATES)]],
    ["💎 Raub-Loot & Kisten", Object.values(LOOT_ITEMS)]
  ];
  sel.innerHTML = groups.map(([label, list]) => {
    const opts = list.map((it) => `<option value="${it.id}">${it.name}</option>`).join("");
    return `<optgroup label="${label}">${opts}</optgroup>`;
  }).join("");
}

let marketFilterWired = false;
function renderMarket() {
  window.__ccRenderMarket = renderMarket;
  populateBuyOrderDropdown();
  const list = document.getElementById("market-list");
  const histEl = document.getElementById("market-history-list");
  const searchEl = document.getElementById("market-search");
  const catEl = document.getElementById("market-cat");
  const sortEl = document.getElementById("market-sort");
  const titleEl = document.getElementById("market-panel-title");
  const descEl = document.getElementById("market-panel-desc");
  const me = getMe();
  if (!list || !me) return;

  const mode = window.__ccMarketMode || "normal";
  if (titleEl) {
    titleEl.textContent = mode === "blackmarket" ? "🕶️ Schwarzmarkt (Illegaler Spieler-Handel)" : "🏪 Spieler-Markt (Normaler Handel)";
  }
  if (descEl) {
    descEl.textContent = mode === "blackmarket"
      ? "Illegaler Spieler-Marktplatz für Drogen, Waffen, Rüstung & Raub-Loot. Unten siehst du nur deine eigenen illegalen Items."
      : "Legaler Spieler-Marktplatz für Werkzeuge, Rohstoffe, Zwischenprodukte, Medizin & Booster. Unten siehst du nur deine eigenen legalen Items.";
  }

  populateSellDropdown(me, mode);

  if (!marketFilterWired) {
    marketFilterWired = true;
    searchEl?.addEventListener("input", () => renderMarket());
    catEl?.addEventListener("change", () => renderMarket());
    sortEl?.addEventListener("change", () => renderMarket());
    const buyForm = document.getElementById("buy-order-form");
    buyForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const latest = getMe();
      if (!latest) return;
      const itemKey = document.getElementById("buy-order-key")?.value;
      const price = Math.max(200, Math.round(Number(document.getElementById("buy-order-price")?.value || 0)));
      const meta = resolveMarketItemMeta(itemKey, itemKey);
      const spent = spendCleanMoney(latest, price);
      if (!spent) return showToast("Nicht genug sauberes Geld für dieses Kaufgesuch!", "err");
      await updatePlayer(latest.uid, spent);
      const orders = getBuyOrders();
      orders.unshift({ id: `bo_${Date.now()}`, buyerUid: latest.uid, buyerName: latest.name, itemKey, itemName: meta.name, price });
      saveBuyOrders(orders);
      showToast(`Auftrag „Suche ${meta.name} für ${fmt(price)}“ aufgegeben!`, "ok");
      renderBuyOrders();
    });
  }

  renderBuyOrders();

  if (histEl) {
    const hist = getMarketHistory();
    histEl.innerHTML = hist.length
      ? hist.slice(0, 8).map((h) => `<span class="chip">🏷️ ${h.name}: <strong>${fmt(h.price)}</strong></span>`).join("")
      : `<span class="muted">Noch keine abgeschlossenen Verkäufe aufgezeichnet.</span>`;
  }

  const q = (searchEl?.value || "").trim().toLowerCase();
  const cat = catEl?.value || "all";
  const sort = sortEl?.value || "newest";

  const enriched = state.market.map((m) => {
    const meta = resolveMarketItemMeta(m.itemKey, m.itemName);
    const qty = m.quantity || 1;
    const price = m.unitPrice ?? m.price ?? 1000;
    return { m, meta, qty, price };
  }).filter(({ meta, m }) => {
    const isIllegal = m.marketType ? m.marketType === "blackmarket" : Boolean(meta.illegal);
    if (mode === "blackmarket" && !isIllegal) return false;
    if (mode === "normal" && isIllegal) return false;
    if (cat !== "all" && meta.cat !== cat) return false;
    if (q && !meta.name.toLowerCase().includes(q) && !(m.sellerName || "").toLowerCase().includes(q)) return false;
    return true;
  });

  if (sort === "price_asc") enriched.sort((a, b) => a.price - b.price);
  else if (sort === "price_desc") enriched.sort((a, b) => b.price - a.price);

  list.innerHTML = "";
  if (enriched.length === 0) {
    list.innerHTML = `<p class="muted">Keine passenden Angebote auf dem Marktplatz.</p>`;
    return;
  }

  for (const { m, meta, qty, price } of enriched) {
    const isMine = m.sellerUid === me.uid;
    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>${qty}× ${meta.name} — ${fmt(price)}</strong>
        <span>Verkäufer: ${m.sellerName}</span>
      </div>
      <button class="btn ${isMine ? "btn-ghost" : "btn-primary"} btn-sm">${isMine ? "Zurückziehen" : "Kaufen"}</button>
    `;

    row.querySelector("button").addEventListener("click", async () => {
      const latest = getMe();
      if (isMine) {
        const patch = applyMarketItemToPlayer(latest, m, meta, qty);
        await updatePlayer(latest.uid, patch);
        await removeMarketListing(m.id);
        showToast("Angebot zurückgezogen.", "warn");
        return;
      }
      const spent = spendCleanMoney(latest, price);
      if (!spent) {
        showToast("Nicht genug sauberes Geld!", "err");
        return;
      }
      const patch = applyMarketItemToPlayer(latest, m, meta, qty);
      await updatePlayer(latest.uid, { ...spent, ...patch });

      const seller = state.players[m.sellerUid];
      if (seller) {
        await updatePlayer(seller.uid, { bank: (seller.bank || 0) + price });
      }
      recordMarketSale(meta.name, price);
      await removeMarketListing(m.id);
      showToast(`${meta.name} für ${fmt(price)} gekauft!`, "ok");
      await addEvent(`${latest.name} kaufte ${meta.name} von ${m.sellerName} (${fmt(price)}).`, "economy");
    });

    list.appendChild(row);
  }
}

const stockHistory = {};

function renderStockSparkline(key, price) {
  if (!stockHistory[key]) {
    stockHistory[key] = Array.from({ length: 10 }, (_, i) => Math.max(20, Math.round(price * (0.92 + Math.sin(i + key.length) * 0.06))));
  }
  const hist = stockHistory[key];
  if (hist[hist.length - 1] !== price) {
    hist.push(price);
    if (hist.length > 14) hist.shift();
  }
  const min = Math.min(...hist);
  const max = Math.max(...hist);
  const span = Math.max(1, max - min);
  const pts = hist.map((v, i) => {
    const x = Math.round((i / Math.max(1, hist.length - 1)) * 96);
    const y = Math.round(24 - ((v - min) / span) * 20);
    return `${x},${y}`;
  }).join(" ");
  const up = hist[hist.length - 1] >= hist[0];
  return `<svg width="96" height="28" viewBox="0 0 96 28" style="vertical-align:middle;margin-right:8px;"><polyline fill="none" stroke="${up ? "#22c55e" : "#ef4444"}" stroke-width="2" points="${pts}" /></svg>`;
}

function renderStocks(me) {
  const list = document.getElementById("stocks-list");
  list.innerHTML = "";

  // Fiktive Stadt-Aktien (mit Kurs-Graph & Benefit Blocks ab 10 Aktien)
  for (const st of Object.values(CITY_STOCKS)) {
    const owned = me.cityShares?.[st.id] || 0;
    const blocks = Math.floor(owned / 10);
    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>📈 ${st.name} (${st.id}) ${blocks > 0 ? `<span class="tag tag-gold">${blocks}× Benefit Block (+${blocks * st.dividend} €)</span>` : ""}</strong>
        <span class="mono">${renderStockSparkline(st.id, st.price)}Kurs: ${fmt(st.price)} · Deine Aktien: ${owned} (Benefit ab 10×)</span>
      </div>
      <div class="inline-form">
        <button class="btn btn-primary btn-sm" data-cact="buy5">+5 Kaufen</button>
        <button class="btn btn-ghost btn-sm" data-cact="sell5" ${owned < 5 ? "disabled" : ""}>-5 Verkaufen</button>
      </div>
    `;
    row.querySelector('[data-cact="buy5"]').addEventListener("click", async () => {
      const latest = getMe();
      const cost = 5 * st.price;
      const spent = spendCleanMoney(latest, cost);
      if (!spent) return showToast(`Nicht genug sauberes Geld (${fmt(cost)} nötig).`, "err");
      const cityShares = { ...(latest.cityShares || {}), [st.id]: (latest.cityShares?.[st.id] || 0) + 5 };
      await updatePlayer(latest.uid, { ...spent, cityShares });
      showToast(`5× ${st.name} gekauft!`, "ok");
    });
    row.querySelector('[data-cact="sell5"]').addEventListener("click", async () => {
      const latest = getMe();
      if ((latest.cityShares?.[st.id] || 0) < 5) return;
      const cityShares = { ...(latest.cityShares || {}), [st.id]: latest.cityShares[st.id] - 5 };
      await updatePlayer(latest.uid, { bank: (latest.bank || 0) + 5 * st.price, cityShares });
      showToast(`5× ${st.name} verkauft!`, "ok");
    });
    list.appendChild(row);
  }

  const all = Object.values(state.players).sort((a, b) => (b.stockPrice || 100) - (a.stockPrice || 100));

  for (const target of all) {
    const myShares = me.sharesOwned?.[target.uid] || 0;
    const isMe = target.uid === me.uid;
    const hasControl = !isMe && myShares > 50;

    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>
          ${target.name} ${isMe ? "(Du)" : ""}
          ${hasControl ? '<span class="tag tag-gold">&gt;50% KONTROLLE</span>' : ""}
        </strong>
        <span class="mono">${renderStockSparkline(target.uid, target.stockPrice || 100)}Kurs: ${fmt(target.stockPrice || 100)} / Aktie · Deine Anteile: ${myShares}/100</span>
      </div>
      <div class="inline-form">
        <button class="btn btn-primary btn-sm" data-act="buy5">+5 Kaufen</button>
        <button class="btn btn-ghost btn-sm" data-act="sell5" ${myShares < 5 || isMe ? "disabled" : ""}>-5 Verkaufen</button>
      </div>
    `;

    row.querySelector('[data-act="buy5"]').addEventListener("click", async () => {
      const latest = getMe();
      const cost = 5 * (target.stockPrice || 100);
      const spent = spendCleanMoney(latest, cost);
      if (!spent) {
        showToast(`Nicht genug sauberes Geld (${fmt(cost)} nötig).`, "err");
        return;
      }
      const owned = { ...(latest.sharesOwned || {}), [target.uid]: (latest.sharesOwned?.[target.uid] || 0) + 5 };
      await updatePlayer(latest.uid, { ...spent, sharesOwned: owned });
      await updatePlayer(target.uid, { stockPrice: (target.stockPrice || 100) + 6 });
      showToast(`5 Aktien von ${target.name} gekauft!`, "ok");
    });

    row.querySelector('[data-act="sell5"]').addEventListener("click", async () => {
      const latest = getMe();
      const cur = latest.sharesOwned?.[target.uid] || 0;
      if (cur < 5) return;
      const gain = 5 * (target.stockPrice || 100);
      const owned = { ...(latest.sharesOwned || {}), [target.uid]: cur - 5 };
      await updatePlayer(latest.uid, { bank: (latest.bank || 0) + gain, sharesOwned: owned });
      await updatePlayer(target.uid, { stockPrice: Math.max(25, (target.stockPrice || 100) - 5) });
      showToast(`5 Aktien von ${target.name} verkauft (+${fmt(gain)}).`, "ok");
    });

    list.appendChild(row);
  }
}

function renderPvP(me) {
  const list = document.getElementById("pvp-list");
  list.innerHTML = "";
  const targets = Object.values(state.players).filter((p) => p.uid !== me.uid);

  for (const t of targets) {
    const exposed = (t.cash || 0) + (t.dirtyCash || 0);
    const row = document.createElement("div");
    row.className = "row-item";
    row.innerHTML = `
      <div class="row-info">
        <strong>${t.name} (Security Lv. ${t.security || 1}) ${t.bounty > 0 ? `<span class="tag tag-red">Kopfgeld: ${fmt(t.bounty)}</span>` : ""}</strong>
        <span>Ungesichertes Geld: ~${fmt(exposed)} · Bank ist sicher</span>
      </div>
      <div class="inline-form">
        <button class="btn btn-danger btn-sm" data-act="raid">Überfallen</button>
        <button class="btn btn-ghost btn-sm" data-act="sabotage">Sabotieren (2.500 €)</button>
        <button class="btn btn-gold btn-sm" data-act="bounty">+500 € Kopfgeld</button>
      </div>
    `;

    row.querySelector('[data-act="raid"]').addEventListener("click", async () => {
      const latest = getMe();
      const attackPower = 1 + ((latest.inventory?.hackKit || 0) > 0 ? 1 : 0) + ((latest.inventory?.drill || 0) > 0 ? 1 : 0);
      const chance = Math.max(0.25, Math.min(0.85, 0.55 + (attackPower - (t.security || 1)) * 0.12));

      if (Math.random() < chance) {
        const stolenCash = Math.round((t.cash || 0) * 0.35);
        const stolenDirty = Math.round((t.dirtyCash || 0) * 0.35);
        const bountyGain = t.bounty || 0;
        const total = stolenCash + stolenDirty + bountyGain;

        await updatePlayer(t.uid, {
          cash: Math.max(0, (t.cash || 0) - stolenCash),
          dirtyCash: Math.max(0, (t.dirtyCash || 0) - stolenDirty),
          bounty: 0
        });
        await updatePlayer(latest.uid, {
          cash: (latest.cash || 0) + stolenCash + bountyGain,
          dirtyCash: (latest.dirtyCash || 0) + stolenDirty,
          totalEarned: (latest.totalEarned || 0) + total
        });
        await applyHeat(getMe(), 15);
        showToast(`Überfall auf ${t.name} erfolgreich! +${fmt(total)} erbeutet!`, "ok");
        await addEvent(`${latest.name} hat ${t.name} überfallen und ${fmt(total)} gestohlen!`, "pvp");
      } else {
        const penalty = Math.min(latest.cash || 0, 750);
        await updatePlayer(latest.uid, { cash: Math.max(0, (latest.cash || 0) - penalty) });
        await applyHeat(getMe(), 14);
        showToast(`Überfall abgewehrt! Security von ${t.name} war zu stark (-${fmt(penalty)}).`, "err");
      }
    });

    row.querySelector('[data-act="sabotage"]').addEventListener("click", async () => {
      const latest = getMe();
      const spent = spendCleanMoney(latest, 2500);
      if (!spent) {
        showToast("2.500 € sauberes Geld benötigt!", "err");
        return;
      }
      await updatePlayer(latest.uid, spent);
      await updatePlayer(t.uid, { sabotagedUntil: Date.now() + 45000 });
      showToast(`${t.name} für 45 Sekunden sabotiert!`, "warn");
      await addEvent(`${latest.name} hat die Produktion von ${t.name} sabotiert!`, "pvp");
    });

    row.querySelector('[data-act="bounty"]').addEventListener("click", async () => {
      const latest = getMe();
      const spent = spendCleanMoney(latest, 500);
      if (!spent) {
        showToast("500 € benötigt!", "err");
        return;
      }
      await updatePlayer(latest.uid, spent);
      await updatePlayer(t.uid, { bounty: (t.bounty || 0) + 500 });
      showToast(`+500 € Kopfgeld auf ${t.name} ausgesetzt!`, "ok");
      await addEvent(`${latest.name} hat 500 € Kopfgeld auf ${t.name} ausgesetzt.`, "pvp");
    });

    list.appendChild(row);
  }
}

function renderLeaderboard(me) {
  const list = document.getElementById("leaderboard-list");
  list.innerHTML = "";
  const sorted = Object.values(state.players)
    .map((p) => ({ p, nw: calcNetWorth(p) }))
    .sort((a, b) => b.nw - a.nw);

  sorted.forEach(({ p, nw }, idx) => {
    const row = document.createElement("div");
    row.className = `lb-row ${p.uid === me.uid ? "me" : ""}`;
    row.innerHTML = `
      <span>#${idx + 1} ${p.name}</span>
      <strong class="mono text-gold">${fmt(nw)}</strong>
    `;
    list.appendChild(row);
  });
}

function renderInventory(me) {
  const list = document.getElementById("inventory-list");
  list.innerHTML = "";
  for (const [key, def] of Object.entries(ITEMS)) {
    const count = me.inventory?.[key] || 0;
    const row = document.createElement("div");
    row.className = "inv-row";
    row.innerHTML = `<span>${def.name}</span><strong class="mono">${count}×</strong>`;
    list.appendChild(row);
  }
}

function renderEvents() {
  const feed = document.getElementById("events-feed");
  if (!feed) return;
  feed.innerHTML = "";
  for (const e of state.events) {
    const el = document.createElement("div");
    el.className = `evt-item ${e.type || "info"}`;
    el.textContent = e.text;
    feed.appendChild(el);
  }
}

function checkMonopoly() {
  // 50%-Monopol-Sofortsieg deaktiviert (Full Torn-Scale)
  const banner = document.getElementById("monopoly-banner");
  if (banner) banner.classList.add("hidden");
}

initTornHub({ getState: () => state, showToast });
document.querySelector('[data-tab="torn"]')?.addEventListener("click", () => {
  renderTornHub({ getState: () => state, showToast });
});

boot();

// Offline-fähige Energy & Nerve Regeneration (+5 Energy, +2 Nerve alle 2 Minuten)
setInterval(async () => {
  const me = getMe();
  if (!me || !state.uid) return;
  const now = Date.now();
  const last = me.lastRegenAt || now;
  const ticks = Math.floor((now - last) / 120000);
  if (ticks <= 0) {
    if (!me.lastRegenAt) await updatePlayer(me.uid, { lastRegenAt: now });
    return;
  }
  const maxEn = getHouseMaxEnergy(me);
  const maxNv = getMaxNerve(me);
  const curEn = me.energy ?? 100;
  const curNv = me.nerve ?? 30;
  await updatePlayer(me.uid, {
    energy: curEn < maxEn ? Math.min(maxEn, curEn + ticks * 5) : curEn,
    nerve: curNv < maxNv ? Math.min(maxNv, curNv + ticks * 2) : curNv,
    lastRegenAt: last + ticks * 120000
  });
}, 15000);

// Live-Aktienkurse mit Zufalls-Schwankungen & Crashs alle 45 Sekunden
setInterval(() => {
  for (const st of Object.values(CITY_STOCKS)) {
    const r = Math.random();
    let pct = 0.94 + Math.random() * 0.13; // -6% bis +7%
    if (r < 0.06) pct = 0.75; // Markt-Crash (-25%)
    else if (r > 0.94) pct = 1.22; // Boom (+22%)
    st.price = Math.max(35, Math.round(st.price * pct));
  }
  const me = getMe();
  if (me) renderStocks(me);
}, 45000);

function formatDurationMs(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

let regenPopupTimer = null;
function showRegenTimerPopup(type) {
  document.getElementById("regen-timer-popup")?.remove();
  if (regenPopupTimer) { clearInterval(regenPopupTimer); regenPopupTimer = null; }

  const pop = document.createElement("div");
  pop.id = "regen-timer-popup";
  pop.className = "skill-modal-overlay";
  pop.innerHTML = `<div class="skill-modal" style="max-width:380px"><div id="regen-pop-body"></div><div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn btn-primary btn-sm" id="regen-pop-close">Schließen</button></div></div>`;
  document.body.appendChild(pop);

  const updateBody = () => {
    const me = getMe();
    const body = document.getElementById("regen-pop-body");
    if (!me || !body) return;
    const isEn = type === "energy";
    const maxVal = isEn ? getHouseMaxEnergy(me) : getMaxNerve(me);
    const curVal = isEn ? (me.energy ?? 100) : (me.nerve ?? 30);
    const perTick = isEn ? 5 : 2;
    const now = Date.now();
    const last = me.lastRegenAt || now;
    const elapsed = Math.max(0, now - last);
    const nextTickMs = 120000 - (elapsed % 120000);
    const missing = Math.max(0, maxVal - curVal);
    const ticksNeeded = Math.ceil(missing / perTick);
    const fullMs = missing <= 0 ? 0 : nextTickMs + Math.max(0, ticksNeeded - 1) * 120000;
    const fullTimeStr = new Date(now + fullMs).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

    body.innerHTML = `
      <h3 style="margin-top:0">${isEn ? "⚡ Energy-Regeneration" : "🔥 Nerve-Regeneration"}</h3>
      <p class="subtitle">Aktuell: <strong class="mono">${curVal} / ${maxVal}</strong> (+${perTick} alle 2 Min.)</p>
      <div class="how-to-box" style="margin:10px 0">
        <div>⏱️ <strong>Nächster Tick (+${perTick}):</strong> <span class="mono">${missing <= 0 ? "Bereits voll!" : `in ${formatDurationMs(nextTickMs)}`}</span></div>
        <div style="margin-top:6px">🔋 <strong>Komplett voll (${maxVal}/${maxVal}):</strong> <span class="mono">${missing <= 0 ? "✅ Voll!" : `in ${formatDurationMs(fullMs)} (um ${fullTimeStr})`}</span></div>
      </div>
    `;
  };

  updateBody();
  regenPopupTimer = setInterval(updateBody, 1000);
  const close = () => {
    if (regenPopupTimer) { clearInterval(regenPopupTimer); regenPopupTimer = null; }
    pop.remove();
  };
  pop.querySelector("#regen-pop-close")?.addEventListener("click", close);
  pop.addEventListener("click", (e) => { if (e.target === pop) close(); });
}

document.getElementById("pill-energy")?.addEventListener("click", () => showRegenTimerPopup("energy"));
document.getElementById("pill-nerve")?.addEventListener("click", () => showRegenTimerPopup("nerve"));
