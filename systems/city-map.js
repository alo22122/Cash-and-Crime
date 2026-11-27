// Interaktive SVG-Stadt-Karte von Neon-City mit 2 Gangs (Red Dragon vs. Iron Syndicate) & Kontroll-Balken

const MAP_DISTRICTS = [
  { id: "crimes", name: "Schatten-Gasse", icon: "🕵️", x: 18, y: 20, w: 175, h: 95, defaultOwner: "red_dragon", redPct: 68 },
  { id: "economy", name: "Industrie-Hafen", icon: "🏭", x: 212, y: 20, w: 175, h: 95, defaultOwner: "iron_syndicate", redPct: 35 },
  { id: "combat", name: "Fight-Club & Klinik", icon: "🥊", x: 406, y: 20, w: 175, h: 95, defaultOwner: "iron_syndicate", redPct: 40 },
  { id: "travel", name: "Flughafen", icon: "✈️", x: 18, y: 135, w: 175, h: 95, defaultOwner: "red_dragon", redPct: 60 },
  { id: "factions", name: "Syndikat-Zentrum", icon: "🏴‍☠️", x: 212, y: 135, w: 175, h: 95, defaultOwner: "red_dragon", redPct: 52 },
  { id: "jobs", name: "Business-Tower", icon: "💼", x: 406, y: 135, w: 175, h: 95, defaultOwner: "iron_syndicate", redPct: 30 },
  { id: "racing", name: "Speedway", icon: "🏎️", x: 18, y: 250, w: 175, h: 95, defaultOwner: "red_dragon", redPct: 72 },
  { id: "casino", name: "Golden Mirage", icon: "🎰", x: 212, y: 250, w: 175, h: 95, defaultOwner: "iron_syndicate", redPct: 45 },
  { id: "social", name: "Downtown Plaza", icon: "💬", x: 406, y: 250, w: 175, h: 95, defaultOwner: "red_dragon", redPct: 55 }
];

// Lokaler Gang-Einfluss-State (kann durch Spieler-Eroberungen verschoben werden)
const territoryControl = {};
for (const d of MAP_DISTRICTS) territoryControl[d.id] = d.redPct;

export function shiftTerritory(distId, factionId, amount = 8) {
  if (territoryControl[distId] === undefined) return;
  if (factionId === "red_dragon") {
    territoryControl[distId] = Math.min(100, territoryControl[distId] + amount);
  } else {
    territoryControl[distId] = Math.max(0, territoryControl[distId] - amount);
  }
}

export function renderCityMapView({ container, me, onNavigate, onContestDistrict }) {
  let redCount = 0;
  let blueCount = 0;
  for (const d of MAP_DISTRICTS) {
    if (territoryControl[d.id] >= 50) redCount++;
    else blueCount++;
  }

  const svgDistricts = MAP_DISTRICTS.map((d) => {
    const redPct = territoryControl[d.id];
    const bluePct = 100 - redPct;
    const isRed = redPct >= 50;
    const fill = isRed ? "rgba(239, 68, 68, 0.18)" : "rgba(59, 130, 246, 0.18)";
    const stroke = isRed ? "#ef4444" : "#3b82f6";
    return `
      <g class="svg-district" data-target="${d.id}" style="cursor:pointer;">
        <rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="2" />
        <text x="${d.x + 12}" y="${d.y + 28}" fill="#f8fafc" font-size="15" font-weight="700">${d.icon} ${d.name}</text>
        <text x="${d.x + 12}" y="${d.y + 48}" fill="#cbd5e1" font-size="11">${isRed ? "🐉 Red Dragon" : "🛡️ Iron Syndicate"} (${isRed ? redPct : bluePct}%)</text>
        <rect x="${d.x + 12}" y="${d.y + 62}" width="${d.w - 24}" height="8" rx="4" fill="#1e293b" />
        <rect x="${d.x + 12}" y="${d.y + 62}" width="${Math.round(((d.w - 24) * redPct) / 100)}" height="8" rx="4" fill="#ef4444" />
        <text x="${d.x + 12}" y="${d.y + 84}" fill="#f5c451" font-size="10" font-weight="600">Tippen zum Betreten →</text>
      </g>
    `;
  }).join("");

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert die Stadt-Karte?</strong>
      <span>Auf der Karte siehst du alle Bezirke von Neon-City und welche Gang (<b>🐉 Red Dragon Kartell</b> in Rot oder <b>🛡️ Iron Syndicate</b> in Blau) gerade die Kontrolle hat. Tippe auf einen Bezirk auf der Karte, um dorthin zu reisen, oder kämpfe unten um die Kontrolle (-10 Energy)!</span>
    </div>

    <div class="card">
      <div class="crime-top" style="margin-bottom:0.75rem;">
        <h4>🗺️ Neon-City — Gang-Territorien</h4>
        <div class="btn-row">
          <span class="badge" style="background:rgba(239,68,68,0.2);color:#f87171;">🐉 Red Dragon: ${redCount} Bezirke</span>
          <span class="badge" style="background:rgba(59,130,246,0.2);color:#60a5fa;">🛡️ Iron Syndicate: ${blueCount} Bezirke</span>
        </div>
      </div>

      <div class="svg-map-wrap">
        <svg viewBox="0 0 600 365" class="neon-city-svg" xmlns="http://www.w3.org/2000/svg">
          <rect width="600" height="365" rx="12" fill="#090c12" />
          <!-- Straßen-Gitter -->
          <line x1="202" y1="0" x2="202" y2="365" stroke="#1e293b" stroke-width="6" stroke-dasharray="10 6" />
          <line x1="396" y1="0" x2="396" y2="365" stroke="#1e293b" stroke-width="6" stroke-dasharray="10 6" />
          <line x1="0" y1="125" x2="600" y2="125" stroke="#1e293b" stroke-width="6" stroke-dasharray="10 6" />
          <line x1="0" y1="240" x2="600" y2="240" stroke="#1e293b" stroke-width="6" stroke-dasharray="10 6" />
          ${svgDistricts}
        </svg>
      </div>
    </div>

    <div class="card">
      <h4>⚔️ Gang-Kontrolle verschieben (Dein Kartell: ${me?.faction === "red_dragon" ? "🐉 Red Dragon" : me?.faction === "iron_syndicate" ? "🛡️ Iron Syndicate" : "Noch keines – unter 'Kartelle' beitreten!"})</h4>
      <div class="crime-grid">
        ${MAP_DISTRICTS.map((d) => {
          const redPct = territoryControl[d.id];
          const bluePct = 100 - redPct;
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${d.icon} ${d.name}</strong><span class="badge">${redPct}% / ${bluePct}%</span></div>
              <div class="hud-bar" style="background:#3b82f6;"><div class="hud-bar-fill" style="width:${redPct}%;background:#ef4444;"></div></div>
              <div class="btn-row" style="margin-top:0.35rem;">
                <button class="btn btn-primary btn-sm btn-map-go" data-target="${d.id}">Betreten</button>
                <button class="btn btn-danger btn-sm btn-map-contest" data-dist="${d.id}" ${!me?.faction ? "disabled" : ""}>Erobern (-10 Energy)</button>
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
