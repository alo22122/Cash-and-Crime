// Admin-Kontrollzentrum mit PIN-Schutz (Standard-PIN: 2026)

const ADMIN_PIN = "2026";
let adminUnlocked = false;

export function renderAdminView({
  container,
  me,
  players,
  casinoMaxBet,
  onSetCasinoLimit,
  onAdminUpdatePlayer,
  onResetTerritories,
  onResetDemo
}) {
  if (!adminUnlocked) {
    container.innerHTML = `
      <div class="card">
        <h4>🔒 Admin-Kontrollzentrum (Geschützt)</h4>
        <p class="subtitle">Bitte gib den Admin-PIN ein, um Spieler, Casino-Limits &amp; Territorien zu verwalten.</p>
        <div class="btn-row">
          <input id="admin-pin-input" type="password" placeholder="Admin-PIN (z. B. 2026)" />
          <button class="btn btn-primary btn-sm" id="btn-unlock-admin">Entsperren</button>
        </div>
      </div>
    `;
    container.querySelector("#btn-unlock-admin")?.addEventListener("click", () => {
      const val = container.querySelector("#admin-pin-input")?.value;
      if (val === ADMIN_PIN) {
        adminUnlocked = true;
        renderAdminView({ container, me, players, casinoMaxBet, onSetCasinoLimit, onAdminUpdatePlayer, onResetTerritories, onResetDemo });
      } else {
        alert("Falscher Admin-PIN!");
      }
    });
    return;
  }

  container.innerHTML = `
    <div class="card">
      <h4>🛡️ Admin-Kontrollzentrum (Entsperrt)</h4>
      <p class="subtitle">Kontrolliere Casino-Limits, Stadt-Territorien, Spieler-Werte (Geld, Level, Energy, Nerve, Knast) oder setze die Demo-Season zurück.</p>
      <div class="btn-row" style="margin-bottom:0.75rem;">
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="1000">Casino-Limit: 1.000 €</button>
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="2500">Casino-Limit: 2.500 €</button>
        <button class="btn btn-ghost btn-sm btn-limit" data-limit="10000">Casino-Limit: 10.000 €</button>
        <button class="btn btn-ghost btn-sm" id="btn-admin-reset-map">🗺️ Alle Bezirke neutralisieren</button>
        <button class="btn btn-danger btn-sm" id="btn-admin-reset">Demo-Season zurücksetzen</button>
      </div>
      <p class="subtitle">Aktuelles Casino-Limit: <strong>${casinoMaxBet.toLocaleString("de-DE")} €</strong></p>
    </div>

    <div class="card">
      <h4>👥 Alle Spieler verwalten</h4>
      <div class="list-grid">
        ${Object.values(players || {}).map((p) => `
          <div class="list-item" style="flex-direction:column;align-items:flex-start;gap:0.45rem;">
            <div>
              <strong>${p.name}</strong> · Bargeld: <strong>${(p.cash || 0).toLocaleString("de-DE")} €</strong> · Lvl <strong>${p.level || 1}</strong> · Energy <strong>${p.energy ?? 100}</strong> · Nerve <strong>${p.nerve ?? 30}</strong>
              ${p.gangName ? `· Gang: <strong style="color:${p.gangColor || "#f5c451"}">${p.gangName}</strong>` : ""}
            </div>
            <div class="btn-row">
              <button class="btn btn-primary btn-sm btn-adm" data-uid="${p.uid}" data-act="cash5k">+5.000 €</button>
              <button class="btn btn-ghost btn-sm btn-adm" data-uid="${p.uid}" data-act="lvl1">+1 Level</button>
              <button class="btn btn-ghost btn-sm btn-adm" data-uid="${p.uid}" data-act="refill">Full Energy/Nerve/HP</button>
              <button class="btn btn-ghost btn-sm btn-adm" data-uid="${p.uid}" data-act="free">Aus Knast/Klinik holen</button>
              <button class="btn btn-danger btn-sm btn-adm" data-uid="${p.uid}" data-act="jail">60s Knast</button>
              <button class="btn btn-danger btn-sm btn-adm" data-uid="${p.uid}" data-act="wipe">Geld auf 0 €</button>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.querySelectorAll(".btn-limit").forEach((b) => b.addEventListener("click", () => onSetCasinoLimit(Number(b.dataset.limit))));
  container.querySelector("#btn-admin-reset-map")?.addEventListener("click", () => onResetTerritories());
  container.querySelector("#btn-admin-reset")?.addEventListener("click", () => onResetDemo());
  container.querySelectorAll(".btn-adm").forEach((b) => {
    b.addEventListener("click", () => onAdminUpdatePlayer(b.dataset.uid, b.dataset.act));
  });
}
