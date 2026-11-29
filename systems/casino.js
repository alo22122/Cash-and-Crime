// Detailliertes Interaktives Tab-Casino mit ausbalancierten Quoten, VIP-Rängen & Glücksrad
export const DEFAULT_CASINO_MAX_BET = 1000000;

export function getCasinoJackpot() {
  const val = Number(localStorage.getItem("cc_casino_jackpot") || 25000);
  return Math.max(25000, Math.round(val));
}

export function addCasinoJackpot(amount) {
  const next = getCasinoJackpot() + Math.max(0, Math.round(amount));
  localStorage.setItem("cc_casino_jackpot", String(next));
  return next;
}

export function resetCasinoJackpot() {
  localStorage.setItem("cc_casino_jackpot", "25000");
}

function getCasinoStats(uid) {
  try {
    return JSON.parse(localStorage.getItem(`cc_casino_stats_${uid}`) || "null") || { rounds: 0, wagered: 0, won: 0 };
  } catch {
    return { rounds: 0, wagered: 0, won: 0 };
  }
}

function addCasinoStat(uid, { rounds = 0, wagered = 0, won = 0 }) {
  const s = getCasinoStats(uid);
  s.rounds += rounds;
  s.wagered += wagered;
  s.won += won;
  localStorage.setItem(`cc_casino_stats_${uid}`, JSON.stringify(s));
  return s;
}

function getVipRank(wagered) {
  if (wagered >= 5000000) return { name: "💎 Diamant-VIP", color: "#38bdf8" };
  if (wagered >= 1000000) return { name: "🏆 Platin-VIP", color: "#e2e8f0" };
  if (wagered >= 250000) return { name: "🥇 Gold-VIP", color: "#f5c451" };
  if (wagered >= 50000) return { name: "🥈 Silber-VIP", color: "#94a3b8" };
  return { name: "🥉 Bronze-Gast", color: "#cd7f32" };
}

// Modul-Zustand für aktive Casino-Session
let activeTab = "blackjack";
let currentBet = 500;
let lastMsg = "Wähle ein Spiel-Tab und setze deinen Einsatz.";
let roulettePick = { type: "red", num: 7 };
let dicePick = { type: "high", num: 6 };
let slotReels = ["7️⃣", "💎", "🍒"];

let bjState = null; // { deck, player, dealer, bet, finished }
let crashState = null; // { bet, mult, crashAt, timer, active }
let rrState = null; // { bet, step, chamberBullet, active }

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const RED_NUMS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const SLOT_SYMBOLS = ["🍒", "🍋", "🔔", "💎", "7️⃣"];

function buildDeck() {
  const d = [];
  for (const s of SUITS) {
    for (const r of RANKS) d.push({ r, s });
  }
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

function handValue(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.r === "A") { total += 11; aces += 1; }
    else if (["K", "Q", "J"].includes(c.r)) total += 10;
    else total += Number(c.r);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function fmtCard(c) {
  const isRed = c.s === "♥" || c.s === "♦";
  return `<span style="display:inline-block;padding:4px 8px;margin:2px;border-radius:4px;background:#161b26;border:1px solid #2e3748;color:${isRed ? "#f87171" : "#e5e7eb"};font-weight:700">${c.r}${c.s}</span>`;
}

export function renderCasinoView({ container, me, maxBet = DEFAULT_CASINO_MAX_BET, onCasinoSettle, showToast }) {
  const jackpot = getCasinoJackpot();
  const safeBet = Math.min(maxBet, Math.max(10, Math.round(currentBet || 500)));
  const stats = getCasinoStats(me.uid);
  const vip = getVipRank(stats.wagered);

  const tabs = [
    { id: "blackjack", label: "🃏 Blackjack" },
    { id: "roulette", label: "🎡 Roulette" },
    { id: "crash", label: "📈 Live-Crash" },
    { id: "slots", label: "🎰 Neon-Slots" },
    { id: "dice", label: "🎲 Würfel" },
    { id: "russian", label: "🔫 Russian Roulette" },
    { id: "wheel", label: "🎁 Glücksrad" }
  ];

  let gameHtml = "";

  if (activeTab === "blackjack") {
    const pVal = bjState ? handValue(bjState.player) : 0;
    const dVal = bjState ? (bjState.finished ? handValue(bjState.dealer) : handValue([bjState.dealer[0]])) : 0;
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong>🃏 Blackjack (Natural 2.2× · Sieg 1.95× · Push 1×)</strong>
          ${bjState ? `<span class="badge" style="color:#f5c451">Einsatz: ${bjState.bet.toLocaleString("de-DE")} €</span>` : ""}
        </div>
        ${bjState ? `
          <div style="margin-bottom:8px">
            <div class="muted" style="font-size:0.8rem">Dealer (${bjState.finished ? dVal : `${dVal} + ?`}):</div>
            <div>${bjState.dealer.map((c, idx) => (idx === 1 && !bjState.finished) ? `<span style="display:inline-block;padding:4px 8px;margin:2px;border-radius:4px;background:#1e293b;border:1px solid #334155">🂠</span>` : fmtCard(c)).join("")}</div>
          </div>
          <div style="margin-bottom:10px">
            <div class="muted" style="font-size:0.8rem">Deine Hand (${pVal}):</div>
            <div>${bjState.player.map(fmtCard).join("")}</div>
          </div>
          ${!bjState.finished ? `
            <div class="btn-row">
              <button class="btn btn-primary btn-sm" id="bj-hit">🃏 Hit (Karte ziehen)</button>
              <button class="btn btn-gold btn-sm" id="bj-stand">✋ Stand (Halten)</button>
              <button class="btn btn-ghost btn-sm" id="bj-double" ${bjState.player.length !== 2 ? "disabled" : ""}>💰 Double Down (2× Einsatz)</button>
            </div>
          ` : `
            <button class="btn btn-primary btn-sm" id="bj-deal">🔄 Neue Runde starten (${safeBet.toLocaleString("de-DE")} €)</button>
          `}
        ` : `
          <p class="muted" style="font-size:0.84rem;margin-bottom:8px">Spiele mit echten Karten gegen den Dealer. Ziehe bis 21 oder halte rechtzeitig!</p>
          <button class="btn btn-primary btn-sm" id="bj-deal">🃏 Karten geben (${safeBet.toLocaleString("de-DE")} €)</button>
        `}
      </div>
    `;
  } else if (activeTab === "roulette") {
    const picks = [
      { type: "red", label: "🔴 Rot (2×)" },
      { type: "black", label: "⚫ Schwarz (2×)" },
      { type: "even", label: "⚖️ Gerade (2×)" },
      { type: "odd", label: "🎲 Ungerade (2×)" },
      { type: "green", label: "🟢 Grün 0 (32×)" },
      { type: "exact", label: "🎯 Exakte Zahl (35×)" }
    ];
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <strong>🎡 Europäisches Roulette (0–36)</strong>
        <div class="btn-row" style="margin:8px 0">
          ${picks.map((p) => `
            <button class="btn ${roulettePick.type === p.type ? "btn-gold" : "btn-ghost"} btn-sm btn-roul-pick" data-type="${p.type}">${p.label}</button>
          `).join("")}
        </div>
        ${roulettePick.type === "exact" ? `
          <div class="form-group" style="max-width:160px;margin-bottom:8px">
            <label for="roul-exact-num">Zahl (0–36)</label>
            <input id="roul-exact-num" type="number" min="0" max="36" value="${roulettePick.num}" />
          </div>
        ` : ""}
        <button class="btn btn-primary btn-sm" id="roul-spin">🎡 Rad drehen (${safeBet.toLocaleString("de-DE")} €)</button>
      </div>
    `;
  } else if (activeTab === "crash") {
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <strong>📈 Live-Crash (Steigender Multiplikator · bis 10×)</strong>
          <span id="crash-mult-badge" class="badge" style="font-size:1.1rem;color:${crashState?.active ? "#4ade80" : "#f5c451"}">${crashState ? `${crashState.mult.toFixed(2)}×` : "1.00×"}</span>
        </div>
        <p class="muted" style="font-size:0.82rem;margin-bottom:8px">Starte die Rakete und drücke rechtzeitig auf <strong>Auszahlen</strong>, bevor sie crasht!</p>
        <div class="btn-row">
          ${crashState?.active ? `
            <button class="btn btn-gold btn-sm" id="crash-cashout">💰 Auszahlen (${Math.round(crashState.bet * crashState.mult).toLocaleString("de-DE")} €)</button>
          ` : `
            <button class="btn btn-primary btn-sm" id="crash-start">🚀 Rakete starten (${safeBet.toLocaleString("de-DE")} €)</button>
          `}
        </div>
      </div>
    `;
  } else if (activeTab === "slots") {
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <strong>🎰 Neon-Slots (3× 7️⃣ = 6× + JACKPOT · 3× gleich = 3.5× · 2× 7️⃣/💎 = 1.4×)</strong>
        <div style="display:flex;gap:10px;margin:10px 0;font-size:1.8rem">
          ${slotReels.map((s) => `<div style="padding:8px 14px;border-radius:6px;background:#161b26;border:1px solid #f5c451">${s}</div>`).join("")}
        </div>
        <div class="btn-row">
          <button class="btn btn-primary btn-sm" id="slots-spin-1">🎰 1× Drehen (${safeBet.toLocaleString("de-DE")} €)</button>
          <button class="btn btn-gold btn-sm" id="slots-spin-3">⚡ 3× Turbo-Spin (${(safeBet * 3).toLocaleString("de-DE")} €)</button>
        </div>
      </div>
    `;
  } else if (activeTab === "dice") {
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <strong>🎲 High-Low Unterwelt-Würfel (1–6)</strong>
        <div class="btn-row" style="margin:8px 0">
          <button class="btn ${dicePick.type === "low" ? "btn-gold" : "btn-ghost"} btn-sm btn-dice-pick" data-type="low">🔽 Klein 1–3 (1.9×)</button>
          <button class="btn ${dicePick.type === "high" ? "btn-gold" : "btn-ghost"} btn-sm btn-dice-pick" data-type="high">🔼 Groß 4–6 (1.9×)</button>
          <button class="btn ${dicePick.type === "exact" ? "btn-gold" : "btn-ghost"} btn-sm btn-dice-pick" data-type="exact">🎯 Exakte Zahl (5.5×)</button>
        </div>
        ${dicePick.type === "exact" ? `
          <div class="form-group" style="max-width:140px;margin-bottom:8px">
            <label for="dice-exact-num">Augenzahl (1–6)</label>
            <input id="dice-exact-num" type="number" min="1" max="6" value="${dicePick.num}" />
          </div>
        ` : ""}
        <button class="btn btn-primary btn-sm" id="dice-roll">🎲 Würfeln (${safeBet.toLocaleString("de-DE")} €)</button>
      </div>
    `;
  } else if (activeTab === "russian") {
    const mults = [1, 1.15, 1.45, 1.90, 2.75, 4.50];
    const step = rrState?.active ? rrState.step : 0;
    const curMult = mults[Math.min(step, mults.length - 1)];
    const nextMult = mults[Math.min(step + 1, mults.length - 1)];
    const chambers = Array.from({ length: 6 }, (_, i) => (i < step ? "💨" : "⭕")).join(" ");
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong>🔫 Russian Roulette (6 Kammern · Risiko-Streak!)</strong>
          <span style="font-size:1.1rem">${chambers}</span>
        </div>
        <p class="muted" style="font-size:0.82rem;margin-bottom:8px">Jeder sichere Klick erhöht deinen Multiplikator (${mults.slice(1).join("× → ")}×). Triffst du die Kugel, geht's für 90s ins Krankenhaus!</p>
        <div class="btn-row">
          ${rrState?.active ? `
            <button class="btn btn-danger btn-sm" id="rr-pull">🔫 Nochmal abdrücken (Nächster: ${nextMult}×)</button>
            <button class="btn btn-gold btn-sm" id="rr-cashout">💰 Mit ${Math.round(rrState.bet * curMult).toLocaleString("de-DE")} € (${curMult}×) aussteigen</button>
          ` : `
            <button class="btn btn-danger btn-sm" id="rr-start">🔫 Trommel drehen &amp; abdrücken (${safeBet.toLocaleString("de-DE")} €)</button>
          `}
        </div>
      </div>
    `;
  } else if (activeTab === "wheel") {
    const todayKey = new Date().toISOString().slice(0, 10);
    const freeUsed = localStorage.getItem(`cc_wheel_day_${me.uid}`) === todayKey;
    gameHtml = `
      <div style="padding:0.75rem;border-radius:6px;background:#0d1016;border:1px solid #262d3b">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong>🎁 Tägliches Neon-Glücksrad</strong>
          <span class="badge" style="color:${freeUsed ? "#94a3b8" : "#4ade80"}">${freeUsed ? "Gratis-Dreh heute genutzt" : "1× Gratis-Dreh verfügbar!"}</span>
        </div>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">Gewinne Bargeld (+100 € bis +2.500 €), Energy oder XP! Jeder weitere Dreh kostet 1.500 €.</p>
        <div class="btn-row">
          ${!freeUsed ? `<button class="btn btn-gold btn-sm" id="wheel-spin-free">🎁 Gratis drehen!</button>` : ""}
          <button class="btn btn-primary btn-sm" id="wheel-spin-paid">🎡 Extra-Dreh (1.500 €)</button>
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ High-Roller Casino (bis ${maxBet.toLocaleString("de-DE")} € Einsatz):</strong>
      <span>Wähle deinen Einsatz und spiele interaktiv mit echten Unter-Buttons! 5% jedes Einsatzes fließen in den Neon-Jackpot.</span>
    </div>
    <div class="two-col" style="margin-bottom:0.75rem;gap:0.75rem">
      <div class="card" style="margin-bottom:0;border-color:rgba(245,196,81,0.55);background:rgba(245,196,81,0.08)">
        <div class="card-head">
          <h4>💎 Progressiver Neon-Jackpot</h4>
          <span class="badge" style="color:#f5c451;font-size:1rem">${jackpot.toLocaleString("de-DE")} €</span>
        </div>
        <p class="muted" style="font-size:0.8rem;margin-top:4px">Knacke <strong>3× 7️⃣ bei Neon-Slots</strong>, um den gesamten Jackpot abzuräumen!</p>
      </div>
      <div class="card" style="margin-bottom:0">
        <div class="card-head">
          <h4>🏅 Deine Casino-Bilanz</h4>
          <span class="badge" style="color:${vip.color}">${vip.name}</span>
        </div>
        <p class="muted" style="font-size:0.8rem;margin-top:4px">Runden: <strong>${stats.rounds}</strong> · Einsatz: <strong>${stats.wagered.toLocaleString("de-DE")} €</strong> · Gewinn: <strong>${stats.won.toLocaleString("de-DE")} €</strong></p>
      </div>
    </div>
    <div class="card">
      <h4>🎰 Untergrund-Casino (Max-Einsatz: ${maxBet.toLocaleString("de-DE")} €)</h4>
      <div style="margin-bottom:0.75rem;">
        <label for="casino-bet" style="font-size:0.82rem;color:#94a3b8">Einsatz (€)</label>
        <div class="btn-row" style="margin-top:4px;align-items:center">
          <input id="casino-bet" type="number" min="10" max="${maxBet}" value="${safeBet}" style="width:140px" />
          <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="100">100 €</button>
          <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="1000">1.000 €</button>
          <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="25000">25.000 €</button>
          <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="250000">250k €</button>
          <button type="button" class="btn btn-ghost btn-sm btn-casino-mult" data-mult="0.5">½×</button>
          <button type="button" class="btn btn-ghost btn-sm btn-casino-mult" data-mult="2">2×</button>
        </div>
      </div>

      <div class="btn-row" style="margin-bottom:0.75rem;border-bottom:1px solid #262d3b;padding-bottom:0.6rem">
        ${tabs.map((t) => `
          <button class="btn ${activeTab === t.id ? "btn-primary" : "btn-ghost"} btn-sm btn-casino-tab" data-tab="${t.id}">${t.label}</button>
        `).join("")}
      </div>

      ${gameHtml}

      <div id="casino-result" class="subtitle" style="margin-top:0.75rem;">${lastMsg}</div>
    </div>
  `;

  const syncBet = () => {
    const val = Number(container.querySelector("#casino-bet")?.value || 500);
    currentBet = Math.min(maxBet, Math.max(10, Math.round(val)));
    return currentBet;
  };

  const rerender = () => renderCasinoView({ container, me, maxBet, onCasinoSettle, showToast });

  container.querySelector("#casino-bet")?.addEventListener("change", syncBet);
  container.querySelectorAll(".btn-casino-quick").forEach((b) => {
    b.addEventListener("click", () => {
      currentBet = Math.min(maxBet, Number(b.dataset.amt));
      const inp = container.querySelector("#casino-bet");
      if (inp) inp.value = currentBet;
    });
  });
  container.querySelectorAll(".btn-casino-mult").forEach((b) => {
    b.addEventListener("click", () => {
      currentBet = Math.min(maxBet, Math.max(10, Math.round(syncBet() * Number(b.dataset.mult))));
      const inp = container.querySelector("#casino-bet");
      if (inp) inp.value = currentBet;
    });
  });
  container.querySelectorAll(".btn-casino-tab").forEach((b) => {
    b.addEventListener("click", () => {
      if (crashState?.active) return showToast?.("Zahle erst deinen laufenden Crash aus!", "err");
      if (rrState?.active) return showToast?.("Beende erst dein Russian Roulette!", "err");
      if (bjState && !bjState.finished) return showToast?.("Beende erst deine Blackjack-Hand!", "err");
      activeTab = b.dataset.tab;
      rerender();
    });
  });

  // --- BLACKJACK ---
  const finishBj = async () => {
    while (handValue(bjState.dealer) < 17) {
      bjState.dealer.push(bjState.deck.pop());
    }
    bjState.finished = true;
    const pVal = handValue(bjState.player);
    const dVal = handValue(bjState.dealer);
    let payout = 0;
    if (pVal > 21) {
      lastMsg = `🃏 Bust (${pVal})! Einsatz verloren.`;
    } else if (pVal === 21 && bjState.player.length === 2 && !(dVal === 21 && bjState.dealer.length === 2)) {
      payout = Math.round(bjState.bet * 2.2);
      lastMsg = `🃏 BLACKJACK! +${payout.toLocaleString("de-DE")} €!`;
    } else if (dVal > 21 || pVal > dVal) {
      payout = Math.round(bjState.bet * 1.95);
      lastMsg = `🃏 Gewonnen (${pVal} vs ${dVal})! +${payout.toLocaleString("de-DE")} €!`;
    } else if (pVal === dVal) {
      payout = bjState.bet;
      lastMsg = `🃏 Unentschieden (${pVal} vs ${dVal}) — Einsatz zurück!`;
    } else {
      lastMsg = `🃏 Dealer gewinnt (${dVal} vs ${pVal}).`;
    }
    addCasinoStat(me.uid, { won: payout });
    if (payout > 0) await onCasinoSettle(payout, { msg: lastMsg, win: payout > bjState.bet });
    else showToast?.(lastMsg, "err");
    rerender();
  };

  container.querySelector("#bj-deal")?.addEventListener("click", async () => {
    const bet = syncBet();
    const ok = await onCasinoSettle(-bet, { betForJackpot: bet });
    if (!ok) return;
    addCasinoStat(me.uid, { rounds: 1, wagered: bet });
    const deck = buildDeck();
    bjState = { deck, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()], bet, finished: false };
    lastMsg = "🃏 Karten ausgeteilt — Hit, Stand oder Double?";
    if (handValue(bjState.player) === 21) return finishBj();
    rerender();
  });
  container.querySelector("#bj-hit")?.addEventListener("click", async () => {
    if (!bjState || bjState.finished) return;
    bjState.player.push(bjState.deck.pop());
    if (handValue(bjState.player) >= 21) return finishBj();
    rerender();
  });
  container.querySelector("#bj-stand")?.addEventListener("click", () => {
    if (!bjState || bjState.finished) return;
    finishBj();
  });
  container.querySelector("#bj-double")?.addEventListener("click", async () => {
    if (!bjState || bjState.finished || bjState.player.length !== 2) return;
    const ok = await onCasinoSettle(-bjState.bet, { betForJackpot: bjState.bet });
    if (!ok) return;
    addCasinoStat(me.uid, { wagered: bjState.bet });
    bjState.bet *= 2;
    bjState.player.push(bjState.deck.pop());
    finishBj();
  });

  // --- ROULETTE ---
  container.querySelectorAll(".btn-roul-pick").forEach((b) => {
    b.addEventListener("click", () => { roulettePick.type = b.dataset.type; rerender(); });
  });
  container.querySelector("#roul-exact-num")?.addEventListener("change", (e) => {
    roulettePick.num = Math.min(36, Math.max(0, Math.round(Number(e.target.value || 0))));
  });
  container.querySelector("#roul-spin")?.addEventListener("click", async () => {
    const bet = syncBet();
    const ok = await onCasinoSettle(-bet, { betForJackpot: bet });
    if (!ok) return;
    const n = Math.floor(Math.random() * 37);
    const color = n === 0 ? "🟢 Grün" : RED_NUMS.has(n) ? "🔴 Rot" : "⚫ Schwarz";
    let mult = 0;
    if (roulettePick.type === "red" && n !== 0 && RED_NUMS.has(n)) mult = 2;
    else if (roulettePick.type === "black" && n !== 0 && !RED_NUMS.has(n)) mult = 2;
    else if (roulettePick.type === "even" && n !== 0 && n % 2 === 0) mult = 2;
    else if (roulettePick.type === "odd" && n % 2 === 1) mult = 2;
    else if (roulettePick.type === "green" && n === 0) mult = 32;
    else if (roulettePick.type === "exact" && n === roulettePick.num) mult = 35;

    const payout = bet * mult;
    addCasinoStat(me.uid, { rounds: 1, wagered: bet, won: payout });
    lastMsg = `🎡 Kugel fällt auf ${color} ${n}! ${payout > 0 ? `Treffer! +${payout.toLocaleString("de-DE")} €!` : "Leider daneben."}`;
    if (payout > 0) await onCasinoSettle(payout, { msg: lastMsg, win: true });
    else showToast?.(lastMsg, "err");
    rerender();
  });

  // --- LIVE-CRASH ---
  container.querySelector("#crash-start")?.addEventListener("click", async () => {
    if (crashState?.active) return;
    const bet = syncBet();
    const ok = await onCasinoSettle(-bet, { betForJackpot: bet });
    if (!ok) return;
    addCasinoStat(me.uid, { rounds: 1, wagered: bet });
    const r = Math.random();
    const crashAt = r < 0.07 ? 1.0 : Number(Math.min(10, 0.95 / (1 - r)).toFixed(2));
    crashState = { bet, mult: 1.0, crashAt, active: true, timer: null };
    lastMsg = "📈 Rakete gestartet! Rechtzeitig auszahlen!";
    crashState.timer = setInterval(() => {
      if (!crashState || !crashState.active) return;
      crashState.mult = Number((crashState.mult + 0.06 + crashState.mult * 0.03).toFixed(2));
      if (crashState.mult >= crashState.crashAt) {
        clearInterval(crashState.timer);
        const crashedAt = crashState.crashAt;
        crashState = null;
        lastMsg = `💥 CRASH bei ${crashedAt.toFixed(2)}×! Einsatz verloren.`;
        showToast?.(lastMsg, "err");
        rerender();
        return;
      }
      const badge = container.querySelector("#crash-mult-badge");
      const btn = container.querySelector("#crash-cashout");
      if (badge) badge.textContent = `${crashState.mult.toFixed(2)}×`;
      if (btn) btn.textContent = `💰 Auszahlen (${Math.round(crashState.bet * crashState.mult).toLocaleString("de-DE")} €)`;
    }, 180);
    rerender();
  });
  container.querySelector("#crash-cashout")?.addEventListener("click", async () => {
    if (!crashState?.active) return;
    clearInterval(crashState.timer);
    const payout = Math.round(crashState.bet * crashState.mult);
    const m = crashState.mult;
    crashState = null;
    addCasinoStat(me.uid, { won: payout });
    lastMsg = `📈 Ausgezahlt bei ${m.toFixed(2)}× → +${payout.toLocaleString("de-DE")} €!`;
    await onCasinoSettle(payout, { msg: lastMsg, win: true });
    rerender();
  });

  // --- SLOTS ---
  const runSlots = async (spins) => {
    const bet = syncBet();
    const totalCost = bet * spins;
    const ok = await onCasinoSettle(-totalCost, { betForJackpot: totalCost });
    if (!ok) return;
    let totalWin = 0;
    let hitJackpot = false;
    for (let i = 0; i < spins; i++) {
      const r1 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      const r2 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      const r3 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      slotReels = [r1, r2, r3];
      if (r1 === "7️⃣" && r2 === "7️⃣" && r3 === "7️⃣") {
        totalWin += bet * 6;
        hitJackpot = true;
      } else if (r1 === r2 && r2 === r3) {
        totalWin += Math.round(bet * 3.5);
      } else {
        const sevens = slotReels.filter((x) => x === "7️⃣").length;
        const gems = slotReels.filter((x) => x === "💎").length;
        if (sevens >= 2 || gems >= 2) totalWin += Math.round(bet * 1.4);
      }
    }
    addCasinoStat(me.uid, { rounds: spins, wagered: totalCost, won: totalWin });
    lastMsg = hitJackpot
      ? `🎰 JACKPOT 7️⃣7️⃣7️⃣! +${totalWin.toLocaleString("de-DE")} € + NEON-JACKPOT!`
      : totalWin > 0
        ? `🎰 Walzen: ${slotReels.join(" ")} — Gewinn: +${totalWin.toLocaleString("de-DE")} €!`
        : `🎰 Walzen: ${slotReels.join(" ")} — Leider kein Treffer.`;
    if (totalWin > 0 || hitJackpot) await onCasinoSettle(totalWin, { jackpotHit: hitJackpot, msg: lastMsg, win: true });
    else showToast?.(lastMsg, "err");
    rerender();
  };
  container.querySelector("#slots-spin-1")?.addEventListener("click", () => runSlots(1));
  container.querySelector("#slots-spin-3")?.addEventListener("click", () => runSlots(3));

  // --- DICE ---
  container.querySelectorAll(".btn-dice-pick").forEach((b) => {
    b.addEventListener("click", () => { dicePick.type = b.dataset.type; rerender(); });
  });
  container.querySelector("#dice-exact-num")?.addEventListener("change", (e) => {
    dicePick.num = Math.min(6, Math.max(1, Math.round(Number(e.target.value || 6))));
  });
  container.querySelector("#dice-roll")?.addEventListener("click", async () => {
    const bet = syncBet();
    const ok = await onCasinoSettle(-bet, { betForJackpot: bet });
    if (!ok) return;
    const roll = 1 + Math.floor(Math.random() * 6);
    let mult = 0;
    if (dicePick.type === "low" && roll <= 3) mult = 1.9;
    else if (dicePick.type === "high" && roll >= 4) mult = 1.9;
    else if (dicePick.type === "exact" && roll === dicePick.num) mult = 5.5;
    const payout = Math.round(bet * mult);
    addCasinoStat(me.uid, { rounds: 1, wagered: bet, won: payout });
    lastMsg = `🎲 Gewürfelt: ${roll}! ${payout > 0 ? `Gewonnen: +${payout.toLocaleString("de-DE")} €!` : "Leider verloren."}`;
    if (payout > 0) await onCasinoSettle(payout, { msg: lastMsg, win: true });
    else showToast?.(lastMsg, "err");
    rerender();
  });

  // --- RUSSIAN ROULETTE ---
  const pullTrigger = async () => {
    const mults = [1, 1.15, 1.45, 1.90, 2.75, 4.50];
    if (rrState.step === rrState.chamberBullet) {
      rrState = null;
      lastMsg = "🔫 PENG! Du hast die Kugel erwischt — 90s Krankenhaus!";
      await onCasinoSettle(0, { hospitalSec: 90, msg: lastMsg });
      rerender();
      return;
    }
    rrState.step += 1;
    if (rrState.step >= 5) {
      const payout = Math.round(rrState.bet * mults[5]);
      rrState = null;
      addCasinoStat(me.uid, { won: payout });
      lastMsg = `🔫 ALLE 5 KAMMERN ÜBERLEBT! +${payout.toLocaleString("de-DE")} €!`;
      await onCasinoSettle(payout, { msg: lastMsg, win: true });
      rerender();
      return;
    }
    lastMsg = `🔫 *Klick* — Überlebt (${rrState.step}/5)! Weiter abdrücken oder mit ${mults[rrState.step]}× aussteigen?`;
    rerender();
  };
  container.querySelector("#rr-start")?.addEventListener("click", async () => {
    const bet = syncBet();
    const ok = await onCasinoSettle(-bet, { betForJackpot: bet });
    if (!ok) return;
    addCasinoStat(me.uid, { rounds: 1, wagered: bet });
    rrState = { bet, step: 0, chamberBullet: Math.floor(Math.random() * 6), active: true };
    pullTrigger();
  });
  container.querySelector("#rr-pull")?.addEventListener("click", () => {
    if (rrState?.active) pullTrigger();
  });
  container.querySelector("#rr-cashout")?.addEventListener("click", async () => {
    if (!rrState?.active) return;
    const mults = [1, 1.15, 1.45, 1.90, 2.75, 4.50];
    const payout = Math.round(rrState.bet * mults[Math.min(rrState.step, mults.length - 1)]);
    rrState = null;
    addCasinoStat(me.uid, { won: payout });
    lastMsg = `🔫 Rechtzeitig ausgestiegen! +${payout.toLocaleString("de-DE")} €!`;
    await onCasinoSettle(payout, { msg: lastMsg, win: true });
    rerender();
  });

  // --- GLÜCKSRAD ---
  const spinWheel = async (isFree) => {
    if (!isFree) {
      const ok = await onCasinoSettle(-1500, { betForJackpot: 1500 });
      if (!ok) return;
    } else {
      const todayKey = new Date().toISOString().slice(0, 10);
      localStorage.setItem(`cc_wheel_day_${me.uid}`, todayKey);
    }
    const r = Math.random();
    let cashPrize = 100;
    let label = "🎁 Trostpreis (+100 €)";
    if (r < 0.08) { cashPrize = 2500; label = "💎 Hauptgewinn (+2.500 €)"; }
    else if (r < 0.25) { cashPrize = 1200; label = "💰 Gold-Feld (+1.200 €)"; }
    else if (r < 0.55) { cashPrize = 500; label = "💵 Silber-Feld (+500 €)"; }
    addCasinoStat(me.uid, { rounds: 1, wagered: isFree ? 0 : 1500, won: cashPrize });
    lastMsg = `🎁 Glücksrad dreht... ${label}!`;
    await onCasinoSettle(cashPrize, { msg: lastMsg, win: cashPrize >= 500 });
    rerender();
  };
  container.querySelector("#wheel-spin-free")?.addEventListener("click", () => spinWheel(true));
  container.querySelector("#wheel-spin-paid")?.addEventListener("click", () => spinWheel(false));
}

export function resolveCasinoGame(game, bet) {
  const r = Math.random();
  const win = r < 0.46 ? bet * 2 : 0;
  return { win, msg: win > 0 ? `+${win} €` : "Verloren" };
}
