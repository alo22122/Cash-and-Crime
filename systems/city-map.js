// Echte Neon-City Stadt-Karte (Satelliten/Vektor-Stil mit Häuserblöcken, Fluss, Brücken, Territorien & klickbaren Gebäude-Pins)

export const MAP_DISTRICTS = [
  { id: "crimes", code: "TT-01", name: "Schatten-Gasse & Knast", icon: "🔫", x: 24, y: 24, w: 168, h: 98, pinX: 108, pinY: 66 },
  { id: "economy", code: "TT-02", name: "Industrie-Hafen", icon: "🏭", x: 214, y: 24, w: 172, h: 98, pinX: 300, pinY: 66 },
  { id: "combat", code: "TT-03", name: "Gym & Klinik", icon: "🥊", x: 408, y: 24, w: 168, h: 98, pinX: 492, pinY: 66 },
  { id: "travel", code: "TT-04", name: "Neon-Airport", icon: "✈️", x: 24, y: 162, w: 168, h: 96, pinX: 108, pinY: 204 },
  { id: "factions", code: "TT-05", name: "Syndikat-Plaza", icon: "🏴‍☠️", x: 214, y: 162, w: 172, h: 96, pinX: 300, pinY: 204 },
  { id: "jobs", code: "TT-06", name: "Business-Tower", icon: "💼", x: 408, y: 162, w: 168, h: 96, pinX: 492, pinY: 204 },
  { id: "racing", code: "TT-07", name: "Speedway-Oval", icon: "🏎️", x: 24, y: 288, w: 168, h: 92, pinX: 108, pinY: 330 },
  { id: "casino", code: "TT-08", name: "Golden Mirage Casino", icon: "🎰", x: 214, y: 288, w: 172, h: 92, pinX: 300, pinY: 330 },
  { id: "shop", code: "TT-09", name: "Kiosk & Schwarzmarkt", icon: "🏪", x: 408, y: 288, w: 168, h: 92, pinX: 492, pinY: 330 }
];

// Territoriums-Besitz: { distId: { gangName, color, pct } }
const territoryOwners = {};
for (const d of MAP_DISTRICTS) {
  territoryOwners[d.id] = { gangName: "Neutral", color: "#64748b", pct: 0 };
}

export function resetAllTerritories() {
  for (const d of MAP_DISTRICTS) {
    territoryOwners[d.id] = { gangName: "Neutral", color: "#64748b", pct: 0 };
  }
}

export function conquerDistrictForGang(distId, gangName, gangColor) {
  const cur = territoryOwners[distId];
  if (!cur) return;
  if (cur.gangName === gangName) {
    cur.pct = Math.min(100, cur.pct + 25);
  } else {
    cur.pct = Math.max(0, cur.pct - 35);
    if (cur.pct === 0) {
      cur.gangName = gangName;
      cur.color = gangColor || "#ef4444";
      cur.pct = 50;
    }
  }
}

export function renderCityMapView({ container, me, onNavigate, onContestDistrict }) {
  // Generiere realistische dunkle Häuserblöcke für jeden Sektor
  const buildingBlocks = MAP_DISTRICTS.map((d) => {
    const b1 = `<rect x="${d.x + 8}" y="${d.y + 8}" width="32" height="20" rx="2" fill="#18202c" opacity="0.85" />`;
    const b2 = `<rect x="${d.x + 48}" y="${d.y + 10}" width="40" height="16" rx="2" fill="#1b2432" opacity="0.85" />`;
    const b3 = `<rect x="${d.x + d.w - 44}" y="${d.y + 8}" width="34" height="22" rx="2" fill="#18202c" opacity="0.85" />`;
    const b4 = `<rect x="${d.x + 10}" y="${d.y + d.h - 28}" width="38" height="18" rx="2" fill="#1b2432" opacity="0.85" />`;
    const b5 = `<rect x="${d.x + d.w - 50}" y="${d.y + d.h - 26}" width="38" height="16" rx="2" fill="#18202c" opacity="0.85" />`;
    return b1 + b2 + b3 + b4 + b5;
  }).join("");

  const svgDistricts = MAP_DISTRICTS.map((d) => {
    const owner = territoryOwners[d.id];
    const isNeutral = owner.gangName === "Neutral";
    const fill = isNeutral ? "rgba(15, 23, 42, 0.45)" : `${owner.color}2b`;
    const stroke = isNeutral ? "#334155" : owner.color;

    return `
      <g class="svg-district" data-target="${d.id}" style="cursor:pointer;">
        <rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="2" />
        <text x="${d.x + 8}" y="${d.y + 16}" fill="#94a3b8" font-size="9" font-weight="700">${d.code} · ${isNeutral ? "FREI" : `${owner.gangName} (${owner.pct}%)`}</text>
        <!-- Klickbarer Gebäude-Pin in der Mitte -->
        <circle cx="${d.pinX}" cy="${d.pinY}" r="18" fill="#0f172a" stroke="${isNeutral ? "#f5c451" : owner.color}" stroke-width="2.5" />
        <text x="${d.pinX}" y="${d.pinY + 6}" text-anchor="middle" font-size="16">${d.icon}</text>
        <rect x="${d.x + 14}" y="${d.y + d.h - 19}" width="${d.w - 28}" height="15" rx="4" fill="rgba(9,12,18,0.88)" />
        <text x="${d.pinX}" y="${d.y + d.h - 8}" text-anchor="middle" fill="#f8fafc" font-size="10" font-weight="700">${d.name}</text>
      </g>
    `;
  }).join("");

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert die Neon-City Karte?</strong>
      <span>Tippe auf einen der runden <b>Gebäude-Pins</b> auf der Stadtkarte, um direkt dorthin zu reisen (z. B. Gym, Flughafen, Casino, Kiosk). Eroberte Sektoren (<b>TT-01 bis TT-09</b>) leuchten in der Farbe eurer Gang!</span>
    </div>

    <div class="card">
      <div class="crime-top" style="margin-bottom:0.75rem;">
        <h4>🗺️ Neon-City — Stadtplan &amp; Territorien</h4>
        <div class="btn-row">
          <span class="badge" style="color:${me?.gangColor || "#f5c451"}">Deine Gang: ${me?.gangName || "Keine"}</span>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="bank_market">🏦 Bank &amp; Markt</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="stocks_view">📈 Börse</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="social">💬 Plaza</button>
        </div>
      </div>

      <div class="svg-map-wrap">
        <svg viewBox="0 0 600 400" class="neon-city-svg" xmlns="http://www.w3.org/2000/svg">
          <!-- Satelliten-Untergrund -->
          <rect width="600" height="400" rx="10" fill="#070a0f" />
          <!-- Küste / Hafenwasser rechts & Fluss -->
          <path d="M 0 132 Q 160 118, 310 138 T 600 128 L 600 154 Q 440 162, 310 156 T 0 152 Z" fill="#082f49" />
          <path d="M 0 136 Q 160 122, 310 142 T 600 132" fill="none" stroke="#0ea5e9" stroke-width="1" opacity="0.35" />
          <!-- Stadtpark-Grünfläche -->
          <rect x="408" y="288" width="168" height="92" rx="8" fill="rgba(22, 101, 52, 0.25)" />
          <!-- Flughafen-Landebahn -->
          <rect x="34" y="232" width="148" height="10" rx="2" fill="#1e293b" />
          <line x1="38" y1="237" x2="178" y2="237" stroke="#e2e8f0" stroke-width="1.5" stroke-dasharray="8 6" />
          <!-- Speedway-Oval -->
          <ellipse cx="108" cy="334" rx="64" ry="30" fill="none" stroke="#334155" stroke-width="6" />
          <!-- Hauptstraßen & Highways -->
          <line x1="203" y1="0" x2="203" y2="400" stroke="#1e293b" stroke-width="14" />
          <line x1="203" y1="0" x2="203" y2="400" stroke="#f59e0b" stroke-width="1" stroke-dasharray="8 8" opacity="0.6" />
          <line x1="397" y1="0" x2="397" y2="400" stroke="#1e293b" stroke-width="14" />
          <line x1="397" y1="0" x2="397" y2="400" stroke="#f59e0b" stroke-width="1" stroke-dasharray="8 8" opacity="0.6" />
          <line x1="0" y1="273" x2="600" y2="273" stroke="#1e293b" stroke-width="12" />
          <line x1="0" y1="273" x2="600" y2="273" stroke="#f59e0b" stroke-width="1" stroke-dasharray="8 8" opacity="0.6" />
          <!-- Brücken -->
          <rect x="193" y="124" width="20" height="34" rx="2" fill="#334155" stroke="#64748b" stroke-width="1" />
          <rect x="387" y="124" width="20" height="34" rx="2" fill="#334155" stroke="#64748b" stroke-width="1" />
          <!-- Kreisverkehr -->
          <circle cx="300" cy="273" r="16" fill="#0f172a" stroke="#f59e0b" stroke-width="2" />
          <!-- Häuserblöcke -->
          ${buildingBlocks}
          <!-- Sektoren & Gebäude-Pins -->
          ${svgDistricts}
        </svg>
      </div>
    </div>

    <div class="card">
      <h4>⚔️ Territorien erobern (-10 Energy)</h4>
      <div class="crime-grid">
        ${MAP_DISTRICTS.map((d) => {
          const owner = territoryOwners[d.id];
          return `
            <div class="crime-item" style="border-left:4px solid ${owner.color};">
              <div class="crime-top"><strong>${d.code} · ${d.name}</strong><span class="badge">${owner.gangName} (${owner.pct}%)</span></div>
              <div class="btn-row" style="margin-top:0.35rem;">
                <button class="btn btn-primary btn-sm btn-map-go" data-target="${d.id}">Betreten</button>
                <button class="btn btn-danger btn-sm btn-map-contest" data-dist="${d.id}" ${!me?.gangName ? "disabled" : ""}>Erobern (-10 Energy)</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.querySelectorAll(".svg-district, .btn-map-go").forEach((el) => {
    el.addEventListener("click", () => onNavigate(el.dataset.target));
  });
  container.querySelectorAll(".btn-map-contest").forEach((btn) => {
    btn.addEventListener("click", () => onContestDistrict(btn.dataset.dist));
  });
}
