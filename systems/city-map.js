// Echte detaillierte Stadt-Karte von Neon-City mit Fluss, Brücken, Parks, Straßen & eigenen Gang-Territorien

export const MAP_DISTRICTS = [
  { id: "crimes", name: "Schatten-Gasse", icon: "🕵️", x: 30, y: 30, w: 155, h: 90, landmark: "Gassen & Lager" },
  { id: "economy", name: "Industrie-Hafen", icon: "🏭", x: 215, y: 30, w: 165, h: 90, landmark: "Docks & Kräne" },
  { id: "combat", name: "Fight-Club & Klinik", icon: "🥊", x: 410, y: 30, w: 160, h: 90, landmark: "Arena & Hospital" },
  { id: "travel", name: "Flughafen", icon: "✈️", x: 30, y: 160, w: 155, h: 90, landmark: "Runway 09L" },
  { id: "factions", name: "Syndikat-Plaza", icon: "🏴‍☠️", x: 215, y: 160, w: 165, h: 90, landmark: "Rathaus & Kreisverkehr" },
  { id: "jobs", name: "Business-Tower", icon: "💼", x: 410, y: 160, w: 160, h: 90, landmark: "Wolkenkratzer" },
  { id: "racing", name: "Speedway", icon: "🏎️", x: 30, y: 285, w: 155, h: 85, landmark: "Rennstrecke" },
  { id: "casino", name: "Golden Mirage", icon: "🎰", x: 215, y: 285, w: 165, h: 85, landmark: "Casino-Kuppel" },
  { id: "social", name: "Downtown Park", icon: "💬", x: 410, y: 285, w: 160, h: 85, landmark: "Stadtpark & Café" }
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
  const svgDistricts = MAP_DISTRICTS.map((d) => {
    const owner = territoryOwners[d.id];
    const isNeutral = owner.gangName === "Neutral";
    const fill = isNeutral ? "rgba(30, 41, 59, 0.72)" : `${owner.color}33`;
    const stroke = isNeutral ? "#475569" : owner.color;

    return `
      <g class="svg-district" data-target="${d.id}" style="cursor:pointer;">
        <rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />
        <text x="${d.x + 10}" y="${d.y + 24}" fill="#f8fafc" font-size="13" font-weight="700">${d.icon} ${d.name}</text>
        <text x="${d.x + 10}" y="${d.y + 42}" fill="#94a3b8" font-size="10">${d.landmark}</text>
        <text x="${d.x + 10}" y="${d.y + 62}" fill="${isNeutral ? "#cbd5e1" : owner.color}" font-size="11" font-weight="700">
          ${isNeutral ? "⚪ Neutral (Frei)" : `🏴 ${owner.gangName} (${owner.pct}%)`}
        </text>
        <rect x="${d.x + 10}" y="${d.y + 70}" width="${d.w - 20}" height="5" rx="2" fill="#0f172a" />
        <rect x="${d.x + 10}" y="${d.y + 70}" width="${Math.round(((d.w - 20) * owner.pct) / 100)}" height="5" rx="2" fill="${stroke}" />
      </g>
    `;
  }).join("");

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert die Stadt-Karte?</strong>
      <span>Jeder kann unter <b>Kartelle &amp; Imperium</b> eine eigene Gang gründen (mit eigener Farbe wie Blau oder Rot). Eroberte Bezirke werden auf dieser Stadtkarte direkt in eurer Gang-Farbe markiert! Tippe auf einen Bezirk zum Betreten.</span>
    </div>

    <div class="card">
      <div class="crime-top" style="margin-bottom:0.75rem;">
        <h4>🗺️ Neon-City — Echte Stadt-Karte</h4>
        <span class="badge" style="color:${me?.gangColor || "#f5c451"}">Deine Gang: ${me?.gangName || "Keine"}</span>
      </div>

      <div class="svg-map-wrap">
        <svg viewBox="0 0 600 395" class="neon-city-svg" xmlns="http://www.w3.org/2000/svg">
          <!-- Stadt-Untergrund -->
          <rect width="600" height="395" rx="12" fill="#0b1017" />
          <!-- Grüner Stadtpark unten rechts -->
          <rect x="398" y="275" width="185" height="105" rx="14" fill="rgba(34, 197, 94, 0.12)" />
          <!-- Fluss (Neon-River) -->
          <path d="M 0 138 Q 160 120, 300 140 T 600 132 L 600 152 Q 440 160, 300 155 T 0 154 Z" fill="#0c4a6e" opacity="0.85" />
          <!-- Autobahn & Hauptstraßen -->
          <line x1="198" y1="10" x2="198" y2="385" stroke="#334155" stroke-width="10" />
          <line x1="198" y1="10" x2="198" y2="385" stroke="#eab308" stroke-width="1" stroke-dasharray="6 6" />
          <line x1="395" y1="10" x2="395" y2="385" stroke="#334155" stroke-width="10" />
          <line x1="395" y1="10" x2="395" y2="385" stroke="#eab308" stroke-width="1" stroke-dasharray="6 6" />
          <line x1="15" y1="268" x2="585" y2="268" stroke="#334155" stroke-width="10" />
          <line x1="15" y1="268" x2="585" y2="268" stroke="#eab308" stroke-width="1" stroke-dasharray="6 6" />
          <!-- Brücken über den Fluss -->
          <rect x="188" y="130" width="20" height="28" fill="#475569" />
          <rect x="385" y="130" width="20" height="28" fill="#475569" />
          <!-- Kreisverkehr in der Stadtmitte -->
          <circle cx="297" cy="268" r="14" fill="#1e293b" stroke="#eab308" stroke-width="2" />
          <!-- Flughafen-Landebahn -->
          <line x1="40" y1="242" x2="175" y2="242" stroke="#64748b" stroke-width="3" stroke-dasharray="8 4" />
          ${svgDistricts}
        </svg>
      </div>
    </div>

    <div class="card">
      <h4>⚔️ Bezirke erobern (-10 Energy)</h4>
      <div class="crime-grid">
        ${MAP_DISTRICTS.map((d) => {
          const owner = territoryOwners[d.id];
          return `
            <div class="crime-item" style="border-left:4px solid ${owner.color};">
              <div class="crime-top"><strong>${d.icon} ${d.name}</strong><span class="badge">${owner.gangName} (${owner.pct}%)</span></div>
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
