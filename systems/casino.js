// Gedeckeltes Voll-Casino (Würfel, Roulette, Blackjack, Slots, Quick-Crash & Russian Roulette)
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

export function renderCasinoView({ container, me, maxBet = DEFAULT_CASINO_MAX_BET, onPlayCasino }) {
  const jackpot = getCasinoJackpot();
  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ High-Roller Casino (bis ${(maxBet).toLocaleString("de-DE")} € Einsatz):</strong>
      <span>Wähle deinen Einsatz und spiele Würfel, Roulette, Blackjack, Slots, Crash oder Russian Roulette (5% jedes Einsatzes fließen in den Jackpot!).</span>
    </div>
    <div class="card" style="border-color:rgba(245,196,81,0.55);background:rgba(245,196,81,0.08)">
      <div class="card-head">
        <h4>💎 Progressiver Neon-Jackpot</h4>
        <span class="badge" style="color:#f5c451;font-size:1rem">${jackpot.toLocaleString("de-DE")} €</span>
      </div>
      <p class="muted" style="font-size:0.82rem;margin-top:4px">Knacke <strong>Slots 777</strong> (8% Chance bei Slots), um den gesamten Jackpot abzuräumen!</p>
    </div>
    <div class="card">
      <h4>🎰 Untergrund-Casino (Max-Einsatz: ${maxBet.toLocaleString("de-DE")} €)</h4>
      <div class="two-col" style="margin-bottom:0.75rem;">
        <div class="form-group">
          <label for="casino-bet">Einsatz (€)</label>
          <input id="casino-bet" type="number" min="10" max="${maxBet}" value="500" />
          <div class="btn-row" style="margin-top:6px">
            <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="1000">1.000 €</button>
            <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="25000">25.000 €</button>
            <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="250000">250.000 €</button>
            <button type="button" class="btn btn-ghost btn-sm btn-casino-quick" data-amt="1000000">1.000.000 €</button>
          </div>
        </div>
      </div>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm btn-casino" data-game="dice">🎲 Würfel (2×)</button>
        <button class="btn btn-primary btn-sm btn-casino" data-game="roulette">🎡 Roulette (2×)</button>
        <button class="btn btn-primary btn-sm btn-casino" data-game="blackjack">🃏 Blackjack (2.1×)</button>
        <button class="btn btn-primary btn-sm btn-casino" data-game="slots">🎰 Slots (bis 5× + Jackpot!)</button>
        <button class="btn btn-gold btn-sm btn-casino" data-game="crash">📈 Quick-Crash (bis 3×)</button>
        <button class="btn btn-danger btn-sm btn-casino" data-game="russian">🔫 Russian Roulette (1.8× oder Klinik!)</button>
      </div>
      <div id="casino-result" class="subtitle" style="margin-top:0.75rem;">Wähle ein Spiel und setze deinen Einsatz.</div>
    </div>
  `;

  container.querySelectorAll(".btn-casino-quick").forEach((b) => {
    b.addEventListener("click", () => {
      const inp = container.querySelector("#casino-bet");
      if (inp) inp.value = Math.min(maxBet, Number(b.dataset.amt));
    });
  });

  container.querySelectorAll(".btn-casino").forEach((b) => {
    b.addEventListener("click", () => {
      const bet = Math.min(maxBet, Math.max(10, Number(container.querySelector("#casino-bet").value || 100)));
      onPlayCasino(b.dataset.game, bet, (msg) => {
        const res = container.querySelector("#casino-result");
        if (res) res.textContent = msg;
      });
    });
  });
}

export function resolveCasinoGame(game, bet) {
  const r = Math.random();
  if (game === "dice") {
    const roll = 1 + Math.floor(r * 6);
    const win = roll >= 4 ? bet * 2 : 0;
    return { win, msg: `🎲 Gewürfelt: ${roll}. ${win > 0 ? `Gewinn: +${win} €!` : "Leider verloren."}` };
  }
  if (game === "roulette") {
    const win = r < 0.47 ? bet * 2 : 0;
    return { win, msg: `🎡 Roulette: ${win > 0 ? `Treffer! +${win} €!` : "Daneben."}` };
  }
  if (game === "blackjack") {
    const win = r < 0.46 ? Math.round(bet * 2.1) : 0;
    return { win, msg: `🃏 Blackjack: ${win > 0 ? `Gewonnen! +${win} €!` : "Dealer gewinnt."}` };
  }
  if (game === "slots") {
    if (r < 0.08) return { win: bet * 5, jackpotHit: true, msg: `🎰 JACKPOT 777! +${bet * 5} € + NEON-JACKPOT!` };
    if (r < 0.30) return { win: Math.round(bet * 2), msg: `🎰 Kleiner Gewinn! +${bet * 2} €!` };
    return { win: 0, msg: `🎰 Keine Kombination.` };
  }
  if (game === "crash") {
    const mult = r < 0.42 ? 0 : Number((1.2 + Math.random() * 1.8).toFixed(2));
    const win = Math.round(bet * mult);
    return { win, msg: `📈 Crash: ${win > 0 ? `Ausstieg bei ${mult}× -> +${win} €!` : "Sofort gecrasht!"}` };
  }
  if (game === "russian") {
    if (r < 1 / 6) {
      return { win: 0, hospital: true, msg: `🔫 PENG! Du hast die Kugel erwischt und landest für 90s im Krankenhaus!` };
    }
    const win = Math.round(bet * 1.8);
    return { win, msg: `🔫 *Klick* — Glück gehabt! +${win} €!` };
  }
  return { win: 0, msg: "Unbekanntes Spiel." };
}
