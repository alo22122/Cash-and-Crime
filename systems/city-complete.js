// Vollständiges Neon-City Zusatzpaket: Bank-Festgeld, Lotto, Ruhmeshalle (Hall of Fame), Immobilien-Personal & Awards

export const PROPERTY_STAFF = [
  { id: "guard", name: "Wachpersonal", cost: 4500, perk: "-30% Bargeld-Verlust bei PvP-Überfällen" },
  { id: "medic", name: "Privat-Arzt", cost: 6000, perk: "Sofort-Heilung im eigenen Haus" },
  { id: "pilot", name: "Privat-Pilot", cost: 9500, perk: "-25% Flugkosten ins Ausland" }
];

export const AWARDS = [
  { id: "aw_crime1", name: "Erster Coup", icon: "🔫", check: (p) => (p.crimesDone || 0) >= 1 },
  { id: "aw_crime25", name: "Unterwelt-Profi", icon: "💀", check: (p) => (p.crimesDone || 0) >= 25 },
  { id: "aw_rich", name: "50.000 € Club", icon: "💰", check: (p) => ((p.cash || 0) + (p.bank || 0)) >= 50000 },
  { id: "aw_gang", name: "Syndikat-Mitglied", icon: "🏴‍☠️", check: (p) => Boolean(p.gangName) },
  { id: "aw_lvl5", name: "Level 5 Veteran", icon: "⭐", check: (p) => (p.level || 1) >= 5 },
  { id: "aw_pvp3", name: "Straßenkämpfer", icon: "🥊", check: (p) => (p.pvpWins || 0) >= 3 }
];

export function renderCityCompleteView({
  container,
  me,
  players,
  onStartBankInvest,
  onClaimBankInvest,
  onBuyLotto,
  onHireStaff
}) {
  const inv = me.bankInvest || null;
  const invReady = inv && Date.now() >= inv.endsAt;
  const invRem = inv ? Math.max(0, Math.ceil((inv.endsAt - Date.now()) / 1000)) : 0;

  const allPlayers = Object.values(players || {});
  const topRich = [...allPlayers].sort((a, b) => ((b.cash || 0) + (b.bank || 0)) - ((a.cash || 0) + (a.bank || 0))).slice(0, 5);
  const topCrimes = [...allPlayers].sort((a, b) => (b.crimesDone || 0) - (a.crimesDone || 0)).slice(0, 5);
  const topLvl = [...allPlayers].sort((a, b) => (b.level || 1) - (a.level || 1)).slice(0, 5);

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert Neon-City Extra (Bank, Lotto, Ruhmeshalle &amp; Awards)?</strong>
      <span>Lege Geld sicher als <b>Festgeld</b> an (+8% bis +20% Zinsen), spiele <b>Neon-Lotto</b>, stelle <b>Personal</b> für deine Immobilie ein und sammle <b>Awards</b> für die Ruhmeshalle.</span>
    </div>

    <div class="card">
      <h4>🏛️ Bank-Festgeld (Sichere Zins-Anlage)</h4>
      ${inv
        ? `
          <p class="subtitle">Laufende Anlage: <strong>${inv.amount.toLocaleString("de-DE")} €</strong> → Auszahlung: <strong>${inv.payout.toLocaleString("de-DE")} €</strong></p>
          <button class="btn btn-gold btn-sm" id="btn-claim-invest" ${!invReady ? "disabled" : ""}>
            ${invReady ? `Auszahlen (+${inv.payout.toLocaleString("de-DE")} €)` : `⏳ Läuft noch ${invRem}s`}
          </button>
        `
        : `
          <div class="btn-row">
            <button class="btn btn-primary btn-sm btn-invest" data-amt="2000" data-sec="300" data-rate="1.08">2.000 € anlegen (5 Min · +8%)</button>
            <button class="btn btn-gold btn-sm btn-invest" data-amt="5000" data-sec="900" data-rate="1.20">5.000 € anlegen (15 Min · +20%)</button>
          </div>
        `}
    </div>

    <div class="card">
      <h4>🎟️ Neon-Lotto (Jackpot-Chance)</h4>
      <p class="subtitle">Kaufe ein Los für <strong>150 €</strong> – mit Glück gewinnst du sofort <strong>1.500 €</strong> oder den <strong>5.000 € Jackpot</strong>!</p>
      <button class="btn btn-primary btn-sm" id="btn-buy-lotto">Lotto-Los kaufen (150 €)</button>
    </div>

    <div class="card">
      <h4>👔 Immobilien-Personal</h4>
      <div class="crime-grid">
        ${PROPERTY_STAFF.map((s) => {
          const hired = Boolean(me.staff?.[s.id]);
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${s.name}</strong><span class="badge">${hired ? "Aktiv ✅" : `${s.cost.toLocaleString("de-DE")} €`}</span></div>
              <div class="crime-meta"><span>${s.perk}</span></div>
              <button class="btn btn-ghost btn-sm btn-hire-staff" data-id="${s.id}" ${hired ? "disabled" : ""}>${hired ? "Eingestellt" : "Einstellen"}</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏅 Deine Abzeichen (Awards)</h4>
      <div class="resource-chips">
        ${AWARDS.map((a) => {
          const unlocked = a.check(me);
          return `<span class="chip" style="opacity:${unlocked ? "1" : "0.4"};border-color:${unlocked ? "#f5c451" : "rgba(255,255,255,0.08)"}">${a.icon} ${a.name}</span>`;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏆 Ruhmeshalle (Hall of Fame)</h4>
      <div class="crime-grid">
        <div class="crime-item">
          <strong>💰 Reichste Spieler</strong>
          ${topRich.map((p, i) => `<div class="crime-meta"><span>#${i + 1} ${p.name}</span><span>${((p.cash || 0) + (p.bank || 0)).toLocaleString("de-DE")} €</span></div>`).join("")}
        </div>
        <div class="crime-item">
          <strong>⭐ Höchstes Level</strong>
          ${topLvl.map((p, i) => `<div class="crime-meta"><span>#${i + 1} ${p.name}</span><span>Lvl ${p.level || 1}</span></div>`).join("")}
        </div>
        <div class="crime-item">
          <strong>🔫 Meiste Verbrechen</strong>
          ${topCrimes.map((p, i) => `<div class="crime-meta"><span>#${i + 1} ${p.name}</span><span>${p.crimesDone || 0}</span></div>`).join("")}
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll(".btn-invest").forEach((b) => {
    b.addEventListener("click", () => onStartBankInvest(Number(b.dataset.amt), Number(b.dataset.sec), Number(b.dataset.rate)));
  });
  container.querySelector("#btn-claim-invest")?.addEventListener("click", () => onClaimBankInvest());
  container.querySelector("#btn-buy-lotto")?.addEventListener("click", () => onBuyLotto());
  container.querySelectorAll(".btn-hire-staff").forEach((b) => {
    b.addEventListener("click", () => onHireStaff(b.dataset.id));
  });
}
