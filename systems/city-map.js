// Neon-City Satelliten-Vektor-Karte (18 organische Polygon-Bezirke, 4-Wege-Clan-Kriege, Bezirks-Steuern & Stadt-Funde)

export const MAP_DISTRICTS = [
  {
    id: "airport",
    code: "TT-01",
    name: "Neon-Airport",
    target: "travel",
    pinColor: "#a855f7",
    pinX: 88,
    pinY: 64,
    poly: "12,12 195,12 182,118 12,108",
    perk: "-20% Flugkosten",
    tax: 160
  },
  {
    id: "industrial_north",
    code: "TT-02",
    name: "Industrie-Nord",
    target: "resources",
    pinColor: "#eab308",
    pinX: 256,
    pinY: 58,
    poly: "199,12 345,12 328,108 186,118",
    perk: "+15% Rohstoff-Funde",
    tax: 150
  },
  {
    id: "cloverleaf",
    code: "TT-03",
    name: "Kleeblatt-Kreuz",
    target: "crimes",
    pinColor: "#ef4444",
    pinX: 278,
    pinY: 164,
    poly: "186,122 332,112 355,210 212,216",
    perk: "+10% Verbrechen-Beute",
    tax: 170
  },
  {
    id: "campus",
    code: "TT-04",
    name: "Akademie-Nord",
    target: "courses",
    pinColor: "#a855f7",
    pinX: 438,
    pinY: 56,
    poly: "349,12 532,12 514,104 334,108",
    perk: "-15% Kurs-Kosten",
    tax: 140
  },
  {
    id: "speedway",
    code: "TT-05",
    name: "Mega-Tresor-Ring",
    target: "mega_heists",
    pinColor: "#a855f7",
    pinX: 626,
    pinY: 62,
    poly: "536,12 706,12 674,116 518,104",
    perk: "+15% Mega-Heist Beute",
    tax: 220
  },
  {
    id: "east_docks",
    code: "TT-06",
    name: "Crafting-Werft",
    target: "crafting",
    pinColor: "#eab308",
    pinX: 742,
    pinY: 88,
    poly: "710,12 788,12 788,162 678,120",
    perk: "+15% Crafting-XP",
    tax: 160
  },
  {
    id: "west_suburbs",
    code: "TT-07",
    name: "West-Villen",
    target: "houses",
    pinColor: "#22c55e",
    pinX: 98,
    pinY: 168,
    poly: "12,112 182,122 206,216 12,226",
    perk: "+10 Max-Energy Bonus",
    tax: 150
  },
  {
    id: "shadow_alley",
    code: "TT-08",
    name: "Schatten-Gasse",
    target: "gangs",
    pinColor: "#ef4444",
    pinX: 112,
    pinY: 288,
    poly: "12,230 206,220 226,318 148,376 12,356",
    perk: "+15% Gang-Respekt",
    tax: 190
  },
  {
    id: "downtown_plaza",
    code: "TT-09",
    name: "Finanz-Viertel",
    target: "bank",
    pinColor: "#eab308",
    pinX: 432,
    pinY: 156,
    poly: "336,112 514,108 536,204 360,210",
    perk: "+250 € Bezirks-Steuer",
    tax: 250
  },
  {
    id: "business_tower",
    code: "TT-10",
    name: "Business-Tower",
    target: "jobs",
    pinColor: "#eab308",
    pinX: 604,
    pinY: 162,
    poly: "518,108 674,120 658,218 540,204",
    perk: "+15% Job-Gehalt",
    tax: 200
  },
  {
    id: "stock_exchange",
    code: "TT-11",
    name: "Börsen-Ring",
    target: "stocks_view",
    pinColor: "#eab308",
    pinX: 730,
    pinY: 214,
    poly: "678,124 788,166 788,284 662,222",
    perk: "+10% Dividenden",
    tax: 220
  },
  {
    id: "clinic_park",
    code: "TT-12",
    name: "Klinik-Park",
    target: "hospital",
    pinColor: "#22c55e",
    pinX: 454,
    pinY: 264,
    poly: "360,214 536,208 552,308 388,314",
    perk: "-15% Heil-Kosten",
    tax: 150
  },
  {
    id: "neon_gym",
    code: "TT-13",
    name: "Neon-Gym",
    target: "gym",
    pinColor: "#22c55e",
    pinX: 298,
    pinY: 266,
    poly: "212,220 356,214 384,314 232,318",
    perk: "+10% Gym-Gewinn",
    tax: 170
  },
  {
    id: "plantation_sector",
    code: "TT-14",
    name: "Plantagen-Sektor",
    target: "plantation",
    pinColor: "#22c55e",
    pinX: 618,
    pinY: 274,
    poly: "540,208 658,222 722,334 556,312",
    perk: "+15% Plantagen-Ertrag",
    tax: 190
  },
  {
    id: "kiosk_market",
    code: "TT-15",
    name: "Kiosk-Basar",
    target: "shop",
    pinColor: "#eab308",
    pinX: 742,
    pinY: 344,
    poly: "662,226 788,288 788,434 716,396 672,332",
    perk: "-10% Shop-Preise",
    tax: 160
  },
  {
    id: "jail_island",
    code: "TT-16",
    name: "Knast-Insel",
    target: "jail",
    pinColor: "#ef4444",
    pinX: 112,
    pinY: 432,
    poly: "44,398 168,386 184,462 66,478 28,442",
    perk: "+10% Ausbruch-Chance",
    tax: 140
  },
  {
    id: "casino_island",
    code: "TT-17",
    name: "Casino-Insel",
    target: "casino",
    pinColor: "#3b82f6",
    pinX: 392,
    pinY: 416,
    poly: "292,374 446,356 498,416 456,476 322,472 268,426",
    perk: "+200 € Casino-Steuer",
    tax: 200
  },
  {
    id: "blackmarket_cay",
    code: "TT-18",
    name: "Schwarzmarkt-Kai",
    target: "auction",
    pinColor: "#14b8a6",
    pinX: 598,
    pinY: 416,
    poly: "528,368 652,360 676,434 612,478 524,452",
    perk: "Exklusiver Schmuggel-Bonus",
    tax: 210
  }
];

const territoryOwners = {};
for (const d of MAP_DISTRICTS) {
  territoryOwners[d.id] = {
    gangName: "Neutral",
    ownerUid: null,
    ownerName: null,
    color: "#64748b",
    pct: 0,
    shield: 0
  };
}

let selectedDistrictId = MAP_DISTRICTS[0].id;
let mapLootSpots = [
  { id: "loot_1", x: 148, y: 144, label: "Gold-Kiste" },
  { id: "loot_2", x: 472, y: 392, label: "Schmuggel-Paket" }
];

export function resetAllTerritories() {
  for (const d of MAP_DISTRICTS) {
    territoryOwners[d.id] = {
      gangName: "Neutral",
      ownerUid: null,
      ownerName: null,
      color: "#64748b",
      pct: 0,
      shield: 0
    };
  }
}

export function getTerritoryOwner(distId) {
  return territoryOwners[distId] || null;
}

export function getGangOwnedDistricts(gangName) {
  if (!gangName) return [];
  return MAP_DISTRICTS.filter((d) => territoryOwners[d.id]?.gangName === gangName);
}

export function conquerDistrictForGang(distId, gangName, gangColor, ownerUid = null, ownerName = null, power = 35) {
  const cur = territoryOwners[distId];
  if (!cur) return { captured: false };
  if (cur.gangName === gangName) {
    cur.pct = Math.min(100, cur.pct + Math.round(power * 0.85));
    if (ownerUid) {
      cur.ownerUid = ownerUid;
      cur.ownerName = ownerName;
    }
    return { captured: false, reinforced: true, pct: cur.pct };
  }
  const shieldRed = 1 - (cur.shield || 0) * 0.18;
  const dmg = Math.max(10, Math.round(power * shieldRed));
  cur.pct = Math.max(0, cur.pct - dmg);
  if (cur.pct === 0) {
    cur.gangName = gangName;
    cur.color = gangColor || "#ef4444";
    cur.ownerUid = ownerUid;
    cur.ownerName = ownerName;
    cur.pct = 55;
    cur.shield = 0;
    return { captured: true, pct: cur.pct };
  }
  return { captured: false, pct: cur.pct, dmg };
}

export function sabotageDistrict(distId, gangName, gangColor, ownerUid, ownerName) {
  const cur = territoryOwners[distId];
  if (!cur) return { captured: false };
  const destroyedShield = cur.shield > 0;
  if (cur.shield > 0) cur.shield -= 1;
  cur.pct = Math.max(0, cur.pct - 50);
  if (cur.pct === 0) {
    cur.gangName = gangName;
    cur.color = gangColor || "#ef4444";
    cur.ownerUid = ownerUid;
    cur.ownerName = ownerName;
    cur.pct = 55;
    cur.shield = 0;
    return { captured: true, destroyedShield };
  }
  return { captured: false, destroyedShield, pct: cur.pct };
}

export function forceTakeoverDistrict(distId, gangName, gangColor, ownerUid, ownerName) {
  const cur = territoryOwners[distId];
  if (!cur) return;
  cur.gangName = gangName;
  cur.color = gangColor || "#ef4444";
  cur.ownerUid = ownerUid;
  cur.ownerName = ownerName;
  cur.pct = 60;
  cur.shield = 0;
}

export function fortifyDistrict(distId) {
  const cur = territoryOwners[distId];
  if (!cur || cur.shield >= 3) return false;
  cur.shield += 1;
  cur.pct = Math.min(100, cur.pct + 15);
  return true;
}

export function respawnMapLootSpot(lootId) {
  const spots = [
    { x: 148, y: 144 }, { x: 282, y: 92 }, { x: 472, y: 392 },
    { x: 618, y: 196 }, { x: 356, y: 288 }, { x: 696, y: 334 },
    { x: 128, y: 310 }, { x: 560, y: 410 }
  ];
  const pick = spots[Math.floor(Math.random() * spots.length)];
  mapLootSpots = mapLootSpots.map((s) => (s.id === lootId ? { ...s, x: pick.x, y: pick.y } : s));
}

export function getActiveConvoyDistrict() {
  const slot = Math.floor(Date.now() / (15 * 60 * 1000)) % MAP_DISTRICTS.length;
  return MAP_DISTRICTS[slot];
}

export function renderCityMapView({
  container,
  me,
  onNavigate,
  onContestDistrict,
  onSabotageDistrict,
  onBribeDistrict,
  onBossDuelDistrict,
  onFortifyDistrict,
  onClaimDistrictTaxes,
  onCollectMapLoot,
  onRaidConvoy
}) {
  // Dichte monochrome Satelliten-Häuserblöcke wie im Referenzbild
  const blocks = [];
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 28; col++) {
      const bx = 16 + col * 28 + ((row % 2) * 7);
      const by = 16 + row * 24;
      // Hafenbucht unten freihalten (Küste ab y~330, außer Inseln)
      if (by > 325 && bx > 180 && bx < 690) continue;
      if (by > 365 && bx < 220) continue;
      const w = 13 + ((row * 7 + col * 3) % 10);
      const h = 9 + ((row * 5 + col * 11) % 9);
      blocks.push(`<rect x="${bx}" y="${by}" width="${w}" height="${h}" rx="1.2" fill="#9ca3af" opacity="0.24" />`);
    }
  }

  const ownedDistricts = getGangOwnedDistricts(me?.gangName);
  const totalTax = ownedDistricts.reduce((sum, d) => sum + d.tax, 0);
  const taxCdSec = Math.max(0, Math.ceil(((me?.districtTaxCooldownUntil || 0) - Date.now()) / 1000));
  const lootCdSec = Math.max(0, Math.ceil(((me?.mapLootCooldownUntil || 0) - Date.now()) / 1000));
  const convoyDist = getActiveConvoyDistrict();
  const convoyCdSec = Math.max(0, Math.ceil(((me?.convoyCooldownUntil || 0) - Date.now()) / 1000));

  const districtShapes = MAP_DISTRICTS.map((d) => {
    const owner = territoryOwners[d.id];
    const isNeutral = owner.gangName === "Neutral";
    const isSelected = selectedDistrictId === d.id;
    const stroke = isSelected ? "#f5c451" : isNeutral ? "rgba(56, 189, 248, 0.42)" : owner.color;
    const strokeW = isSelected ? 2.8 : 1.4;
    const fill = isSelected
      ? "rgba(245, 196, 81, 0.22)"
      : isNeutral
      ? "rgba(15, 23, 42, 0.18)"
      : `${owner.color}30`;

    return `
      <g class="svg-district" data-dist="${d.id}" style="cursor:pointer;">
        <polygon points="${d.poly}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
        <!-- Teardrop Map Pin -->
        <path d="M ${d.pinX} ${d.pinY + 9} C ${d.pinX - 10} ${d.pinY - 3}, ${d.pinX - 10} ${d.pinY - 16}, ${d.pinX} ${d.pinY - 16} C ${d.pinX + 10} ${d.pinY - 16}, ${d.pinX + 10} ${d.pinY - 3}, ${d.pinX} ${d.pinY + 9} Z" fill="${d.pinColor}" stroke="#0b0e14" stroke-width="1.4" />
        <circle cx="${d.pinX}" cy="${d.pinY - 8}" r="3.2" fill="#f8fafc" />
        ${owner.shield > 0 ? `<text x="${d.pinX + 11}" y="${d.pinY - 11}" font-size="9" fill="#38bdf8" font-weight="700">🛡️${owner.shield}</text>` : ""}
        <rect x="${d.pinX - 42}" y="${d.pinY + 11}" width="84" height="14" rx="3" fill="rgba(7, 10, 15, 0.86)" />
        <text x="${d.pinX}" y="${d.pinY + 21}" text-anchor="middle" fill="#f1f5f9" font-size="8.2" font-weight="700">${d.code} · ${d.name}</text>
      </g>
    `;
  }).join("");

  const lootPins = mapLootSpots.map((l) => `
    <g class="svg-map-loot" data-loot="${l.id}" style="cursor:pointer;">
      <circle cx="${l.x}" cy="${l.y}" r="11" fill="rgba(245, 196, 81, 0.25)" stroke="#f5c451" stroke-width="1.5" />
      <text x="${l.x}" y="${l.y + 4}" text-anchor="middle" font-size="11">🎁</text>
    </g>
  `).join("");

  const sel = MAP_DISTRICTS.find((d) => d.id === selectedDistrictId) || MAP_DISTRICTS[0];
  const selOwner = territoryOwners[sel.id];
  const isMyGang = Boolean(me?.gangName && selOwner.gangName === me.gangName);
  const isEnemy = Boolean(selOwner.gangName !== "Neutral" && !isMyGang);

  container.innerHTML = `
    <div class="how-to-box">
      <strong>🗺️ Neon-City Satelliten-Karte (18 Polygon-Bezirke &amp; 4-Wege-Clan-Kriege):</strong>
      <span>Tippe auf einen der <b>18 Bezirke</b>, um ihn zu betreten oder im <b>Clan-Krieg</b> anzugreifen (Sturm, Sabotage, Bestechung oder direktes <b>Boss-Duell</b> zur Sofort-Übernahme!). Sammle goldene <b>🎁 Kisten</b> direkt auf der Karte ein!</span>
    </div>

    <div class="card">
      <div class="crime-top" style="margin-bottom:0.65rem;flex-wrap:wrap;gap:0.5rem;">
        <h4>🗺️ MAP — Neon-City (18 Bezirke)</h4>
        <div class="btn-row">
          <span class="badge" style="color:${me?.gangColor || "#f5c451"}">Gang: ${me?.gangName || "Keine"} (${ownedDistricts.length}/18 Bezirke)</span>
          ${me?.gangName && ownedDistricts.length > 0 ? `
            <button class="btn btn-primary btn-sm" id="btn-claim-dist-taxes" ${taxCdSec > 0 ? "disabled" : ""}>
              💰 ${taxCdSec > 0 ? `Steuern (${taxCdSec}s)` : `Bezirks-Steuern (+${totalTax.toLocaleString("de-DE")} €)`}
            </button>
          ` : ""}
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="bank">🏦 Bank</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="crafting">🛠️ Werkbank</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="plantation">🌿 Plantage</button>
          <button class="btn btn-ghost btn-sm btn-map-go" data-target="stocks_view">📈 Börse</button>
        </div>
      </div>

      <div class="svg-map-wrap">
        <svg viewBox="0 0 800 500" class="neon-city-svg" xmlns="http://www.w3.org/2000/svg">
          <!-- Satelliten-Untergrund -->
          <rect width="800" height="500" rx="10" fill="#141820" />
          <!-- Schwarze Hafenbucht & Küstenlinie unten -->
          <path d="M 0 345 Q 90 368, 175 372 Q 230 330, 315 322 Q 415 316, 515 338 Q 610 356, 705 384 L 800 445 L 800 500 L 0 500 Z" fill="#040608" />
          <!-- Organische Inseln in der Bucht -->
          <polygon points="44,398 168,386 184,462 66,478 28,442" fill="#1d232e" stroke="#475569" stroke-width="1.5" />
          <polygon points="292,374 446,356 498,416 456,476 322,472 268,426" fill="#1d232e" stroke="#475569" stroke-width="1.5" />
          <polygon points="528,368 652,360 676,434 612,478 524,452" fill="#1d232e" stroke="#475569" stroke-width="1.5" />
          <!-- Brücken zu den Inseln -->
          <line x1="255" y1="322" x2="318" y2="372" stroke="#64748b" stroke-width="4" />
          <line x1="485" y1="335" x2="442" y2="364" stroke="#64748b" stroke-width="3.5" />
          <line x1="590" y1="342" x2="572" y2="368" stroke="#64748b" stroke-width="3.5" />
          <!-- Airport Rollbahnen oben links -->
          <g stroke="#334155" stroke-width="6" opacity="0.75">
            <line x1="22" y1="32" x2="176" y2="62" />
            <line x1="22" y1="54" x2="172" y2="84" />
            <line x1="42" y1="22" x2="132" y2="96" stroke-width="3.5" />
          </g>
          <!-- Speedway Oval oben rechts -->
          <ellipse cx="626" cy="68" rx="48" ry="22" fill="none" stroke="#475569" stroke-width="4" opacity="0.7" />
          <!-- Radial-Park-Platz in der Mitte (wie im Bild) -->
          <g stroke="#475569" stroke-width="2" opacity="0.65">
            <rect x="424" y="236" width="58" height="52" transform="rotate(-12 453 262)" fill="rgba(34,197,94,0.08)" />
            <line x1="424" y1="236" x2="482" y2="288" />
            <line x1="482" y1="236" x2="424" y2="288" />
          </g>
          <!-- Autobahn-Netz & Kleeblatt-Kreuz (Cloverleaf) -->
          <g stroke="#2a3241" stroke-width="6" fill="none" opacity="0.9">
            <path d="M 0 112 Q 160 124, 280 156 T 540 120 T 800 158" />
            <path d="M 278 0 Q 272 120, 290 220 T 360 326" />
            <path d="M 526 0 Q 520 120, 544 210 T 665 340" />
            <circle cx="264" cy="142" r="14" stroke-width="3" />
            <circle cx="294" cy="142" r="14" stroke-width="3" />
            <circle cx="264" cy="172" r="14" stroke-width="3" />
            <circle cx="294" cy="172" r="14" stroke-width="3" />
          </g>
          <!-- Dichte Häuserblöcke -->
          <g>${blocks.join("")}</g>
          <!-- 18 Polygon-Bezirke + Pins -->
          ${districtShapes}
          <!-- Zufällige Stadt-Funde -->
          ${lootPins}
          <!-- Aktiver Drogen- & Waffen-Konvoi -->
          ${convoyDist ? `
            <g class="svg-convoy" style="cursor:pointer;">
              <circle cx="${convoyDist.pinX}" cy="${convoyDist.pinY - 18}" r="13" fill="rgba(239,68,68,0.28)" stroke="#ef4444" stroke-width="2" />
              <text x="${convoyDist.pinX}" y="${convoyDist.pinY - 13}" text-anchor="middle" font-size="13">🚛</text>
            </g>
          ` : ""}
        </svg>
      </div>
    </div>

    ${convoyDist ? `
      <div class="card" style="margin-top:0.85rem;border-color:rgba(239,68,68,0.45);background:rgba(239,68,68,0.08)">
        <div class="card-head" style="flex-wrap:wrap;gap:0.5rem;">
          <div>
            <h4 style="margin:0">🚛 Live-Event: Drogen- &amp; Waffen-Konvoi in ${convoyDist.name}!</h4>
            <span class="muted" style="font-size:0.82rem">Enthält Koks/Xanax, Stahlplatten &amp; 2.500–6.000 € Cash (-10 Energy + Skill-Check)</span>
          </div>
          <button type="button" class="btn btn-danger btn-sm" id="btn-raid-convoy" ${convoyCdSec > 0 ? "disabled" : ""}>
            ${convoyCdSec > 0 ? `⏳ Cooldown (${convoyCdSec}s)` : "🔫 Konvoi überfallen (-10 En)"}
          </button>
        </div>
      </div>
    ` : ""}

    <!-- INTERAKTIVES BEZIRKS- & CLAN-KRIEG-PANEL -->
    <div class="card" style="margin-top:0.85rem;border-color:rgba(245,196,81,0.45);">
      <div class="card-head" style="flex-wrap:wrap;gap:0.5rem;">
        <div>
          <h3 style="margin:0;">📍 ${sel.code} — ${sel.name}</h3>
          <span class="muted" style="font-size:0.84rem;">Bezirks-Bonus: <strong style="color:#4ade80;">${sel.perk}</strong> · Steuer: <strong class="mono">${sel.tax} €</strong></span>
        </div>
        <button class="btn btn-primary" id="btn-enter-selected-dist" data-target="${sel.target}">🚪 Bezirk betreten</button>
      </div>

      <div class="torn-grid-3" style="margin:0.8rem 0;">
        <div class="torn-mini-card">
          <div class="muted" style="font-size:0.78rem;">Besitzer-Gang</div>
          <strong style="color:${selOwner.color};font-size:1.05rem;">${selOwner.gangName}</strong>
          ${selOwner.ownerName ? `<div class="muted" style="font-size:0.76rem;">Boss: ${selOwner.ownerName}</div>` : ""}
        </div>
        <div class="torn-mini-card">
          <div class="muted" style="font-size:0.78rem;">Kontrolle</div>
          <strong class="mono" style="font-size:1.05rem;">${selOwner.pct}%</strong>
          <div class="hud-bar" style="margin-top:4px;"><div class="hud-bar-fill" style="width:${selOwner.pct}%;background:${selOwner.color};"></div></div>
        </div>
        <div class="torn-mini-card">
          <div class="muted" style="font-size:0.78rem;">Verteidigungs-Schild</div>
          <strong class="mono" style="font-size:1.05rem;color:#38bdf8;">🛡️ Level ${selOwner.shield}/3</strong>
          <div class="muted" style="font-size:0.74rem;">-${selOwner.shield * 18}% Sturm-Schaden</div>
        </div>
      </div>

      <div class="btn-row" style="gap:0.5rem;flex-wrap:wrap;">
        <button class="btn btn-primary btn-sm" id="btn-war-storm" data-dist="${sel.id}">
          ⚔️ ${isMyGang ? "Verstärken (+Kontrolle, -10 En)" : "Straßenkampf-Sturm (-10 En, Skill-Check)"}
        </button>
        ${!isMyGang ? `
          <button class="btn btn-danger btn-sm" id="btn-war-sabotage" data-dist="${sel.id}">
            💣 Sabotage (-8 Nerve + 1× Sprengstoff, -1 Schild &amp; -50%)
          </button>
          <button class="btn btn-gold btn-sm" id="btn-war-bribe" data-dist="${sel.id}">
            💸 Wachen bestechen (1.500 € Gang-Kasse, -30%)
          </button>
        ` : `
          <button class="btn btn-gold btn-sm" id="btn-war-fortify" data-dist="${sel.id}" ${selOwner.shield >= 3 ? "disabled" : ""}>
            🛡️ ${selOwner.shield >= 3 ? "Max-Schild (Lv. 3)" : "Befestigen (1.200 € Gang-Kasse, +1 Schild)"}
          </button>
        `}
        ${isEnemy ? `
          <button class="btn btn-danger btn-sm" id="btn-war-boss-duel" data-dist="${sel.id}">
            👑 Boss-Duell vs. ${selOwner.ownerName || selOwner.gangName} (-15 En → SOFORT-ÜBERNAHME!)
          </button>
        ` : ""}
      </div>
      ${lootCdSec > 0 ? `<div class="muted" style="font-size:0.78rem;margin-top:0.6rem;">🎁 Nächster Stadt-Fund auf der Karte einsammelbar in ${lootCdSec}s.</div>` : `<div class="muted" style="font-size:0.78rem;margin-top:0.6rem;">🎁 Tippe auf eine goldene Kiste auf der Karte (-2 Energy) für Bonus-Loot!</div>`}
    </div>
  `;

  // Bezirk auf Karte auswählen
  container.querySelectorAll(".svg-district").forEach((el) => {
    el.addEventListener("click", () => {
      selectedDistrictId = el.dataset.dist;
      renderCityMapView({
        container,
        me,
        onNavigate,
        onContestDistrict,
        onSabotageDistrict,
        onBribeDistrict,
        onBossDuelDistrict,
        onFortifyDistrict,
        onClaimDistrictTaxes,
        onCollectMapLoot
      });
    });
  });

  // Stadt-Fund Kiste einsammeln
  container.querySelectorAll(".svg-map-loot").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      if (onCollectMapLoot) onCollectMapLoot(el.dataset.loot);
    });
  });

  // Quick Links & Bezirk betreten
  container.querySelectorAll(".btn-map-go").forEach((el) => {
    el.addEventListener("click", () => onNavigate(el.dataset.target));
  });
  document.getElementById("btn-enter-selected-dist")?.addEventListener("click", (e) => {
    onNavigate(e.currentTarget.dataset.target);
  });

  // Clan-Krieg Aktionen
  document.getElementById("btn-war-storm")?.addEventListener("click", () => {
    if (onContestDistrict) onContestDistrict(sel.id);
  });
  document.getElementById("btn-war-sabotage")?.addEventListener("click", () => {
    if (onSabotageDistrict) onSabotageDistrict(sel.id);
  });
  document.getElementById("btn-war-bribe")?.addEventListener("click", () => {
    if (onBribeDistrict) onBribeDistrict(sel.id);
  });
  document.getElementById("btn-war-boss-duel")?.addEventListener("click", () => {
    if (onBossDuelDistrict) onBossDuelDistrict(sel.id);
  });
  document.getElementById("btn-war-fortify")?.addEventListener("click", () => {
    if (onFortifyDistrict) onFortifyDistrict(sel.id);
  });
  document.getElementById("btn-claim-dist-taxes")?.addEventListener("click", () => {
    if (onClaimDistrictTaxes) onClaimDistrictTaxes();
  });
  document.getElementById("btn-raid-convoy")?.addEventListener("click", () => {
    if (onRaidConvoy) onRaidConvoy(convoyDist);
  });
  container.querySelector(".svg-convoy")?.addEventListener("click", () => {
    if (onRaidConvoy) onRaidConvoy(convoyDist);
  });
}
