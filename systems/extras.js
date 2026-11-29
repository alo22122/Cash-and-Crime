// Extras: Neon-City Times, Tägliche Login-Streaks, Zufalls-Events, Co-op-Heists & Schwarzmarkt-Auktionen

export const CITY_EVENTS = [
  { id: "gold_rush", title: "🔥 Goldrausch", desc: "+25% Bonus auf Rohstoff- & Hehler-Verkäufe!" },
  { id: "police_raid", title: "🚨 Polizei-Großrazzia", desc: "Vorsicht: Verbrechen geben aktuell +20% mehr Heat!" },
  { id: "cyber_week", title: "💻 Darknet-Boom", desc: "Krypto-Mining & Cybercrimes sind besonders lukrativ!" }
];

export function getActiveCityEvent() {
  const idx = Math.floor(Date.now() / (1000 * 60 * 15)) % CITY_EVENTS.length;
  return CITY_EVENTS[idx];
}

const AUCTION_POOL = [
  { id: "auc_gold", name: "2× Goldbarren-Paket", baseBid: 4500 },
  { id: "auc_sniper", name: "Scharfschützengewehr (Selten)", baseBid: 18000 },
  { id: "auc_bonds", name: "Inhaberschuldverschreibung", baseBid: 5200 }
];

let localAuctionState = {
  idx: 0,
  highestBid: 4500,
  highestBidder: "Niemand",
  endsAt: Date.now() + 120000
};

export function getAuctionState() {
  if (Date.now() > localAuctionState.endsAt) {
    localAuctionState.idx = (localAuctionState.idx + 1) % AUCTION_POOL.length;
    const item = AUCTION_POOL[localAuctionState.idx];
    localAuctionState.highestBid = item.baseBid;
    localAuctionState.highestBidder = "Niemand";
    localAuctionState.endsAt = Date.now() + 120000;
  }
  return {
    item: AUCTION_POOL[localAuctionState.idx],
    ...localAuctionState,
    remSec: Math.max(0, Math.ceil((localAuctionState.endsAt - Date.now()) / 1000))
  };
}

export const COOP_ROLES = [
  { id: "hacker", name: "💻 Hacker", mode: "code", bonus: "+20% Beute" },
  { id: "driver", name: "🚗 Fahrer", mode: "timing", bonus: "-50% Flucht-Risiko" },
  { id: "gunner", name: "🔫 Schütze", mode: "sequence", bonus: "+1× 📦 Schwarze Kiste" },
  { id: "demo", name: "💣 Sprengmeister", mode: "timing", bonus: "+3.000 € Tresor-Bonus" }
];

export function getCoopLobby() {
  try { return JSON.parse(localStorage.getItem("cc_coop_lobby") || "null"); } catch { return null; }
}

export function saveCoopLobby(lobby) {
  if (!lobby) localStorage.removeItem("cc_coop_lobby");
  else localStorage.setItem("cc_coop_lobby", JSON.stringify(lobby));
}

export function renderExtrasView({
  container,
  me,
  players,
  events,
  onClaimDaily,
  onStartCoopHeist,
  onJoinCoopRole,
  onExecuteCoopLobby,
  onPlaceAuctionBid
}) {
  const cityEv = getActiveCityEvent();
  const auc = getAuctionState();

  const lastClaim = me.lastDailyClaim || 0;
  const canClaimDaily = Date.now() - lastClaim > 20 * 60 * 60 * 1000;
  const streak = me.dailyStreak || 0;
  const nextDailyCash = Math.min(1000, (streak + 1) * 100);
  const lobby = getCoopLobby();

  const topPlayers = Object.values(players || {})
    .sort((a, b) => ((b.cash || 0) + (b.bank || 0)) - ((a.cash || 0) + (a.bank || 0)))
    .slice(0, 3);

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert Neon-City Extra?</strong>
      <span>Hier findest du die <b>Neon-City Times</b> (Schlagzeilen), deinen <b>täglichen Login-Streak</b>, das aktuelle <b>Stadt-Event</b>, <b>Co-op-Heists mit Spezialrollen</b> und die <b>Schwarzmarkt-Auktion</b>.</span>
    </div>

    <div class="card">
      <h4>${cityEv.title} (Aktuelles Stadt-Event)</h4>
      <p class="subtitle">${cityEv.desc}</p>
    </div>

    <div class="card">
      <h4>🎁 Täglicher Login-Streak (Aktuell: ${streak} Tage)</h4>
      <p class="subtitle">Hole dir jeden Tag deinen Bonus ab (+${nextDailyCash.toLocaleString("de-DE")} € + voller Energy/Nerve-Refill!).</p>
      <button class="btn btn-gold btn-sm" id="btn-claim-daily" ${!canClaimDaily ? "disabled" : ""}>
        ${canClaimDaily ? `Tagesbonus abholen (+${nextDailyCash.toLocaleString("de-DE")} €)` : "Heute bereits abgeholt ✅"}
      </button>
    </div>

    <div class="card" style="border-color:rgba(245,196,81,0.45)">
      <div class="card-head">
        <h4>🤝 Co-op-Heist-Lobby: Zentralbank-Konvoi (Spezialrollen)</h4>
        <span class="badge">${lobby ? `${Object.keys(lobby.roles || {}).length}/4 Rollen besetzt` : "Keine Lobby offen"}</span>
      </div>
      ${!lobby ? `
        <p class="subtitle">Erstelle eine Co-op-Lobby (ab Level 2). Bis zu 4 Spieler übernehmen eine Rolle (Hacker, Fahrer, Schütze, Sprengmeister), lösen ihren Skill-Check und teilen 12.000–25.000 € + Kiste!</p>
        <button class="btn btn-danger btn-sm" id="btn-coop-heist" ${(me.level || 1) < 2 ? "disabled" : ""}>
          ${(me.level || 1) < 2 ? "🔒 Ab Level 2" : "🚀 Co-op-Lobby eröffnen (-8 Nerve)"}
        </button>
      ` : `
        <p class="subtitle" style="margin-bottom:8px">Host: <strong>${lobby.hostName}</strong> · Wähle deine Rolle und schließe deinen Skill-Check ab:</p>
        <div class="crime-grid" style="margin-bottom:10px">
          ${COOP_ROLES.map((r) => {
            const taken = lobby.roles?.[r.id];
            return `
              <div class="crime-item" style="${taken ? "border-color:rgba(34,197,94,0.5)" : ""}">
                <div class="crime-top"><strong>${r.name}</strong><span class="badge">${taken ? `✓ ${taken.name}` : "Frei"}</span></div>
                <div class="crime-meta"><span>Bonus: ${r.bonus}</span></div>
                <button class="btn ${taken ? "btn-ghost" : "btn-primary"} btn-sm btn-coop-role" data-role="${r.id}" ${taken ? "disabled" : ""}>
                  ${taken ? "Bereit ✓" : "Rolle übernehmen (-5 En)"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
        <button class="btn btn-gold btn-sm" id="btn-coop-execute" ${Object.keys(lobby.roles || {}).length < 1 ? "disabled" : ""}>
          💥 Coup jetzt durchziehen! (${Object.keys(lobby.roles || {}).length} Teilnehmer)
        </button>
      `}
    </div>

    <div class="card">
      <h4>🔨 Schwarzmarkt-Auktion (Endet in ${auc.remSec}s)</h4>
      <p>Aktuelles Los: <strong>${auc.item.name}</strong></p>
      <p class="subtitle">Höchstgebot: <strong>${auc.highestBid.toLocaleString("de-DE")} €</strong> (von ${auc.highestBidder})</p>
      <button class="btn btn-primary btn-sm" id="btn-bid-auction">Bieten (${(auc.highestBid + 500).toLocaleString("de-DE")} €)</button>
    </div>

    <div class="card">
      <h4>📰 Neon-City Times — Schlagzeilen</h4>
      <div class="list-grid">
        ${topPlayers.map((p, i) => `<div class="list-item"><span>🏆 #${i + 1} Reichster Boss: <strong>${p.name}</strong> (${((p.cash || 0) + (p.bank || 0)).toLocaleString("de-DE")} €)</span></div>`).join("")}
        ${(events || []).slice(0, 8).map((e) => `<div class="list-item"><span>🗞️ ${e.text || e.msg || ""}</span></div>`).join("")}
      </div>
    </div>
  `;

  container.querySelector("#btn-claim-daily")?.addEventListener("click", () => onClaimDaily());
  container.querySelector("#btn-coop-heist")?.addEventListener("click", () => onStartCoopHeist());
  container.querySelectorAll(".btn-coop-role").forEach((b) => b.addEventListener("click", () => onJoinCoopRole && onJoinCoopRole(b.dataset.role)));
  container.querySelector("#btn-coop-execute")?.addEventListener("click", () => onExecuteCoopLobby && onExecuteCoopLobby());
  container.querySelector("#btn-bid-auction")?.addEventListener("click", () => {
    const nextBid = auc.highestBid + 500;
    const ok = onPlaceAuctionBid(auc.item, nextBid);
    if (ok) {
      localAuctionState.highestBid = nextBid;
      localAuctionState.highestBidder = me.name;
    }
  });
}
