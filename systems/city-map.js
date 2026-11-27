// Interaktive fiktive Stadt-Map ("Neon-City") für Cash & Crime

const DISTRICTS_MAP = [
  { id: "crimes", name: "Schatten-Gasse", icon: "🕵️", desc: "50 Verbrechen, Taschendiebstahl & Heists", color: "#ef4444" },
  { id: "economy", name: "Industrie-Hafen", icon: "🏭", desc: "12 Rohstoffe, Crafting, Hehler & Krypto-Mining", color: "#f59e0b" },
  { id: "combat", name: "Fight-Club & Klinik", icon: "🥊", desc: "5 Gyms, 5-Slot-Arsenal, PvP, Drogen & Medizin", color: "#ec4899" },
  { id: "travel", name: "Internationaler Flughafen", icon: "✈️", desc: "Flüge in 6 Länder & Zoll-Schmuggel", color: "#38bdf8" },
  { id: "jobs", name: "Business-Tower", icon: "💼", desc: "6 legale Berufe & Weiterbildungskurse", color: "#22c55e" },
  { id: "racing", name: "Underground-Speedway", icon: "🏎️", desc: "Fahrzeug-Tuning & Street-Races", color: "#a855f7" },
  { id: "factions", name: "Syndikat-Viertel", icon: "🏴‍☠️", desc: "Kartelle, Stadtviertel, Tresor-Vaults & Firmen", color: "#6366f1" },
  { id: "casino", name: "Golden Mirage Casino", icon: "🎰", desc: "Blackjack, Roulette, Slots, Würfel & Crash", color: "#eab308" },
  { id: "social", name: "Downtown Plaza", icon: "💬", desc: "Klassen-Chat, P2P-Handel & Verträge", color: "#14b8a6" }
];

export function renderCityMapView({ container, onNavigate }) {
  container.innerHTML = `
    <div class="card">
      <h4>🗺️ Neon-City — Interaktive Stadt-Karte</h4>
      <p class="subtitle">Tippe auf einen Stadtbezirk, um direkt dorthin zu reisen. So findest du dich sofort zurecht!</p>
      <div class="city-map-grid">
        ${DISTRICTS_MAP.map((d) => `
          <button class="city-node" data-target="${d.id}" style="--node-color:${d.color}">
            <div class="city-node-icon">${d.icon}</div>
            <div class="city-node-title">${d.name}</div>
            <div class="city-node-desc">${d.desc}</div>
          </button>
        `).join("")}
      </div>
    </div>
  `;

  container.querySelectorAll(".city-node").forEach((btn) => {
    btn.addEventListener("click", () => onNavigate(btn.dataset.target));
  });
}
