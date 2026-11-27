// Vollständiges Weltreise-System: 11 Länder (15–60 Min. Flugzeit), Auslands-Shops, Koffer, Plüschtiere/Blumen, Schweiz-Rehab, Südafrika-Jagd & Cayman-Safe
import { getSkillLevel } from "./skills.js";

export const TRAVEL_COUNTRIES = {
  switzerland: { id: "switzerland", name: "Schweiz", min: 15, cost: 520, reqLvl: 3, risk: 0.08, item: "Plüsch-Murmeltier", itemCost: 120, itemSell: 420, special: "rehab" },
  uk: { id: "uk", name: "Großbritannien", min: 20, cost: 480, reqLvl: 3, risk: 0.09, item: "Nessie-Plüschtier", itemCost: 140, itemSell: 460, special: null },
  mexico: { id: "mexico", name: "Mexiko", min: 25, cost: 450, reqLvl: 3, risk: 0.14, item: "Jaguar-Plüschtier", itemCost: 150, itemSell: 520, special: null },
  cayman: { id: "cayman", name: "Cayman Islands", min: 35, cost: 950, reqLvl: 4, risk: 0.10, item: "Stachelrochen-Plüsch", itemCost: 220, itemSell: 740, special: "safe" },
  colombia: { id: "colombia", name: "Kolumbien", min: 45, cost: 780, reqLvl: 5, risk: 0.20, item: "Kaffee-Orchidee", itemCost: 260, itemSell: 890, special: null },
  hawaii: { id: "hawaii", name: "Hawaii", min: 45, cost: 850, reqLvl: 5, risk: 0.08, item: "Hibiskus-Blume", itemCost: 200, itemSell: 690, special: null },
  southafrica: { id: "southafrica", name: "Südafrika", min: 50, cost: 980, reqLvl: 5, risk: 0.12, item: "Löwen-Plüschtier", itemCost: 280, itemSell: 950, special: "hunting" },
  argentina: { id: "argentina", name: "Argentinien", min: 50, cost: 920, reqLvl: 5, risk: 0.13, item: "Affen-Plüschtier", itemCost: 250, itemSell: 840, special: null },
  japan: { id: "japan", name: "Japan", min: 55, cost: 1100, reqLvl: 6, risk: 0.12, item: "Kirschblüte", itemCost: 320, itemSell: 1100, special: null },
  china: { id: "china", name: "China", min: 55, cost: 1050, reqLvl: 6, risk: 0.14, item: "Panda-Plüschtier", itemCost: 300, itemSell: 1020, special: null },
  dubai: { id: "dubai", name: "Dubai (VAE)", min: 60, cost: 1350, reqLvl: 7, risk: 0.15, item: "Kamel-Plüschtier", itemCost: 420, itemSell: 1450, special: null }
};

export const COUNTRY_REQ_LEVEL = Object.fromEntries(
  Object.values(TRAVEL_COUNTRIES).map((c) => [c.id, c.reqLvl])
);

export function renderTravelView({
  container,
  me,
  onStartFlight,
  onBuyAbroadItem,
  onFlyHome,
  onRehabSwitzerland,
  onHuntSouthAfrica,
  onCaymanDeposit,
  onSellSuitcase
}) {
  const playerLevel = me?.level || 1;
  const smugLvl = getSkillLevel(me, "smuggling");
  const hasPilot = Boolean(me.staff?.pilot || me.housing === "island");
  const travel = me.travel || { status: "home", country: null, arrivesAt: 0, suitcase: {} };
  const suitcaseCount = Object.values(travel.suitcase || {}).reduce((a, b) => a + b, 0);

  // Prüfe ob Flug angekommen ist
  const isArrived = travel.status === "in_flight" && Date.now() >= travel.arrivesAt;
  const status = isArrived ? "abroad" : travel.status;
  const remSec = travel.arrivesAt ? Math.max(0, Math.ceil((travel.arrivesAt - Date.now()) / 1000)) : 0;

  let html = "";

  if (status === "in_flight") {
    const c = TRAVEL_COUNTRIES[travel.country];
    const mins = Math.floor(remSec / 60);
    const secs = remSec % 60;
    html += `
      <div class="flight-banner">
        <h3>✈️ Du bist im Flug nach ${c ? c.name : "Neon-City"}!</h3>
        <p class="subtitle">Verbleibende Flugzeit: <strong>${mins}m ${secs}s</strong></p>
      </div>
    `;
  } else if (status === "abroad" && travel.country && TRAVEL_COUNTRIES[travel.country]) {
    const c = TRAVEL_COUNTRIES[travel.country];
    html += `
      <div class="card">
        <h4>🌍 Du bist gerade in: ${c.name}</h4>
        <p class="subtitle">Reisekoffer: <strong>${suitcaseCount}/10 Items</strong></p>
        <div class="btn-row" style="margin-bottom:0.75rem;">
          <button class="btn btn-primary btn-sm" id="btn-buy-abroad" ${suitcaseCount >= 10 ? "disabled" : ""}>${c.item} kaufen (${c.itemCost} € · Verkauf daheim: ${c.itemSell} €)</button>
          <button class="btn btn-gold btn-sm" id="btn-fly-home">✈️ Zurück nach Neon-City fliegen</button>
        </div>
        ${c.special === "rehab" ? `<button class="btn btn-ghost btn-sm" id="btn-rehab">🏥 Schweiz-Rehab: Sucht heilen (1.500 €)</button>` : ""}
        ${c.special === "hunting" ? `<button class="btn btn-danger btn-sm" id="btn-hunt">🦁 Großwildjagd (-10 Energy · +400–1.200 €)</button>` : ""}
        ${c.special === "safe" ? `<button class="btn btn-ghost btn-sm" id="btn-cayman-dep">🏦 2.000 € auf Cayman-Konto sichern</button>` : ""}
      </div>
    `;
  } else {
    // Zu Hause in Neon-City
    if (suitcaseCount > 0) {
      html += `
        <div class="card">
          <h4>🧸 Sammler-Börse (Mitgebrachte Waren aus dem Urlaub)</h4>
          <p class="subtitle">Du hast <strong>${suitcaseCount} Souvenirs/Plüschtiere/Blumen</strong> im Koffer.</p>
          <button class="btn btn-gold btn-sm" id="btn-sell-suitcase">Alles an Sammler verkaufen</button>
        </div>
      `;
    }

    html += `
      <div class="card">
        <h4>✈️ Flughafen — 11 Länder (Flugzeit 15–60 Min. ${hasPilot ? "· -25% Pilot-Bonus!" : ""})</h4>
        <p class="subtitle">Dein Level: <strong>${playerLevel}</strong> · Schmuggeln-Skill: <strong>Lvl ${smugLvl}</strong> · Cayman-Safe: <strong>${(me.caymanBank || 0).toLocaleString("de-DE")} €</strong></p>
        <div class="crime-grid">
          ${Object.values(TRAVEL_COUNTRIES).map((c) => {
            const unlocked = playerLevel >= c.reqLvl;
            const effMin = hasPilot ? Math.round(c.min * 0.75) : c.min;
            const effCost = hasPilot ? Math.round(c.cost * 0.75) : c.cost;
            return `
              <div class="crime-item ${!unlocked ? "disabled" : ""}">
                <div class="crime-top"><strong>${c.name}</strong><span class="badge">${effMin} Min. · ${effCost} €</span></div>
                <div class="crime-meta">
                  <span class="${unlocked ? "ok" : "err"}">${unlocked ? `Ab Lvl ${c.reqLvl}` : `🔒 Ab Level ${c.reqLvl}`}</span>
                  <span>Ware: ${c.item}</span>
                  <span>Zoll: ${Math.max(2, Math.round((c.risk - (smugLvl - 1) * 0.015) * 100))}%</span>
                </div>
                <button class="btn btn-primary btn-sm btn-fly" data-country="${c.id}" ${!unlocked ? "disabled" : ""}>
                  ${!unlocked ? `🔒 Ab Level ${c.reqLvl}` : `Abfliegen (-15 Energy)`}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  container.innerHTML = html;

  container.querySelectorAll(".btn-fly").forEach((b) => b.addEventListener("click", () => onStartFlight(b.dataset.country)));
  container.querySelector("#btn-buy-abroad")?.addEventListener("click", () => onBuyAbroadItem());
  container.querySelector("#btn-fly-home")?.addEventListener("click", () => onFlyHome());
  container.querySelector("#btn-rehab")?.addEventListener("click", () => onRehabSwitzerland());
  container.querySelector("#btn-hunt")?.addEventListener("click", () => onHuntSouthAfrica());
  container.querySelector("#btn-cayman-dep")?.addEventListener("click", () => onCaymanDeposit());
  container.querySelector("#btn-sell-suitcase")?.addEventListener("click", () => onSellSuitcase());
}
