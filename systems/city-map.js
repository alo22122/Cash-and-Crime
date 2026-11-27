// Neon-City Satelliten-Vektor-Karte (inspiriert vom klassischen Stadtplan: Küste, Insel, Autobahnkreuz, Häuserblöcke, Teardrop-Pins & Gang-Territorien)

export const MAP_DISTRICTS = [
  { id: "crimes", code: "TT-01", name: "Schatten-Gasse", pinColor: "#ef4444", x: 24, y: 26, w: 162, h: 96, pinX: 105, pinY: 74 },
  { id: "resources", code: "TT-02", name: "Industrie-Hafen", pinColor: "#eab308", x: 214, y: 26, w: 172, h: 96, pinX: 300, pinY: 74 },
  { id: "gym", code: "TT-03", name: "Neon-Gym", pinColor: "#22c55e", x: 414, y: 26, w: 162, h: 96, pinX: 495, pinY: 74 },
  { id: "travel", code: "TT-04", name: "Neon-Airport", pinColor: "#a855f7", x: 24, y: 146, w: 162, h: 96, pinX: 105, pinY: 194 },
  { id: "gangs", code: "TT-05", name: "Syndikat-Plaza", pinColor: "#ef4444", x: 214, y: 146, w: 172, h: 96, pinX: 300, pinY: 194 },
  { id: "jobs", code: "TT-06", name: "Business-Tower", pinColor: "#eab308", x: 414, y: 146, w: 162, h: 96, pinX: 495, pinY: 194 },
  { id: "racing", code: "TT-07", name: "Speedway-Oval", pinColor: "#a855f7", x: 24, y: 268, w: 162, h: 96, pinX: 105, pinY: 316 },
  { id: "casino", code: "TT-08", name: "Hafen-Insel Casino", pinColor: "#3b82f6", x: 214, y: 268, w: 172, h: 96, pinX: 300, pinY: 316 },
  { id: "shop", code: "TT-09", name: "NPC-Kiosk", pinColor: "#14b8a6", x: 414, y: 268, w: 162, h: 96, pinX: 495, pinY: 316 }
];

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
  // Dichte monochrome Häuserblock-Muster wie auf einer Satellitenkarte
  const blocks = [];
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 22; col++) {
      const bx = 14 + col * 26 + ((row % 2) * 6);
      const by = 14 + row * 25;
      if (by > 250 && bx > 180 && bx < 410) continue; // Hafenbucht freihalten
      const w = 14 + ((row * 7 + col * 3) % 9);
      const h = 10 + ((row * 5 + col * 11) % 9);
      blocks.push(`<rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="1.5" fill="#9ca3af" opacity="0.28" />`);
    }
  }

  const pins = MAP_DISTRICTS.map((d) => {
    const owner = territoryOwners[d.id];
    const isNeutral = owner.gangName === "Neutral";
    const stroke = isNeutral ? "rgba(56, 189, 248, 0.35)" : owner.color;
    const fill = isNeutral ? "transparent" : `${owner.color}24`;

    return `
      <g class="svg-district" data-target="${d.id}" style="cursor:pointer;">
        <rect x="${d.x}" y="${d.y}" width="${d.w}" height="${d.h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.6" />
        <!-- Teardrop Map Pin -->
        <path d="M ${d.pinX} ${d.pinY + 8} C ${d.pinX - 11} ${d.pinY - 4}, ${d.pinX - 11} ${d.pinY - 18}, ${d.pinX} ${d.pinY - 18} C ${d.pinX + 11} ${d.pinY - 18}, ${d.pinX + 11} ${d.pinY - 4}, ${d.pinX} ${d.pinY + 8} Z" fill="${d.pinColor}" stroke="#0b0e14" stroke-width="1.5" />
        <circle cx="${d.pinX}" cy="${d.pinY - 9}" r="3.5" fill="#f8fafc" />
        <rect x="${d.x + 8}" y="${d.y + d.h - 20}" width="${d.w - 16}" height="15" rx="3" fill="rgba(7, 10, 15, 0.86)" />
        <text x="${d.pinX}" y="${d.y + d.h - 9}" text-anchor="middle" fill="#f1f5f9" font-size="9.5" font-weight="700">${d.code} · ${d.name}</text>
      </g>
    `;
  }).join("");

  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktioniert die Neon-City Karte?</strong>
      <span>Tippe auf einen der farbigen <b>Standort-Pins</b> auf dem Satelliten-Stadtplan oder nutze die <b>Quick Links</b>, um direkt zu reisen. Eroberte Sektoren (<b>TT-01 bis TT-09</b>) werden in eurer Gang-Farbe markiert.</span>
    </div>

    <div class="card">
      <div class="crime-top" style="margin-bottom:0.65rem;">
        <h4>🗺️ MAP — Neon-City</h4>
        <div class="btn-row">
          <span class="badge" style="color:${me?.gangColor || "#f5c451"}">Gang: ${me?.gangName || "Keine"}</span>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="bank">🏦 Bank</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="crafting">🛠️ Werkbank</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="plantation">🌿 Plantage</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="stocks_view">📈 Börse</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="chat">💬 Chat</button>
        </div>
      </div>

      <div class="svg-map-wrap">
        <svg viewBox="0 0 600 390" class="neon-city-svg" xmlns="http://www.w3.org/2000/svg">
          <!-- Dunkler Monochrom-Satelliten-Boden -->
          <rect width="600" height="390" rx="8" fill="#13171e" />
          <!-- Küstenlinie & Schwarzes Hafenwasser unten -->
          <path d="M 0 245 Q 90 225, 165 275 T 230 390 L 420 390 Q 435 280, 515 265 T 600 245 L 600 390 L 0 390 Z" fill="#040608" />
          <!-- Hafen-Insel unten in der Bucht -->
          <path d="M 245 290 Q 305 265, 355 295 T 345 360 Q 285 375, 240 340 Z" fill="#1b2029" stroke="#475569" stroke-width="1.5" />
          <!-- Brücke zur Insel -->
          <line x1="215" y1="265" x2="260" y2="305" stroke="#64748b" stroke-width="4" />
          <!-- Autobahn-Netz & Autobahnkreuz (Cloverleaf) -->
          <path d="M 0 132 Q 240 112, 600 136" fill="none" stroke="#334155" stroke-width="8" />
          <path d="M 198 0 Q 210 190, 195 390" fill="none" stroke="#334155" stroke-width="8" />
          <path d="M 402 0 Q 395 190, 405 390" fill="none" stroke="#334155" stroke-width="7" />
          <circle cx="201" cy="126" r="14" fill="none" stroke="#475569" stroke-width="3" />
          <circle cx="187" cy="116" r="7" fill="none" stroke="#475569" stroke-width="2" />
          <circle cx="215" cy="136" r="7" fill="none" stroke="#475569" stroke-width="2" />
          <!-- Dichte Häuserblöcke -->
          ${blocks.join("")}
          <!-- Sektoren & Teardrop-Pins -->
          ${pins}
        </svg>
      </div>
    </div>

    <div class="card">
      <h4>⚔️ Territorium-Krieg: Bezirke erobern (-10 Energy)</h4>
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
