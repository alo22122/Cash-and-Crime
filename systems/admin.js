// Phase 4: Admin-Dashboard (Season-Reset, Casino-Limits, Spieler verwalten)
export function renderAdminView({ container, me, players, casinoMaxBet, onSetCasinoLimit, onGiveBonus, onResetDemo }) {
  container.innerHTML = `
    <div class="card">
      <h4>🛡️ Admin-Dashboard</h4>
      <p class="subtitle">Steuere Casino-Limits, Spieler-Boni oder starte die Demo-Season neu.</p>
      <div class="btn-row" style="margin-bottom:0.75rem;">
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="1000">Casino-Limit: 1.000 €</button>
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="2500">Casino-Limit: 2.500 €</button>
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="10000">Casino-Limit: 10.000 €</button>
        <button class="btn btn-danger btn-sm" id="btn-admin-reset">Demo-Season zurücksetzen</button>
      </div>
      <p class="subtitle">Aktuelles Casino-Limit: <strong>${casinoMaxBet.toLocaleString("de-DE")} €</strong></p>
      <div class="list-grid" style="margin-top:0.75rem;">
        ${Object.values(players || {}).map((p) => `
          <div class="list-item">
            <div><strong>${p.name}</strong> · Bargeld: ${(p.cash || 0).toLocaleString("de-DE")} € · Level ${p.level || 1}</div>
            <button class="btn btn-primary btn-sm btn-admin-bonus" data-uid="${p.uid}">+5.000 € Bonus</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.querySelectorAll(".btn-limit").forEach((b) => b.addEventListener("click", () => onSetCasinoLimit(Number(b.dataset.limit))));
  container.querySelector("#btn-admin-reset")?.addEventListener("click", () => onResetDemo());
  container.querySelectorAll(".btn-admin-bonus").forEach((b) => b.addEventListener("click", () => onGiveBonus(b.dataset.uid, 5000)));
}
