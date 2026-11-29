// Weltreise ab Level 5: 11 Länder (15–60 Min. Flugzeit), günstige Drogen & seltene Schmuggelware, Schweiz-Rehab, Südafrika-Jagd & Cayman-Safe
import { getSkillLevel } from "./skills.js";
import { renderLevelProgressBar } from "./crimes.js?v=30";

export const TRAVEL_COUNTRIES = {
  switzerland: { id: "switzerland", name: "Schweiz", min: 15, cost: 520, reqLvl: 5, risk: 0.08, item: "Schweizer Gold-Barren", itemCost: 1200, itemSell: 2100, drugId: null, special: "rehab" },
  uk: { id: "uk", name: "Großbritannien", min: 20, cost: 480, reqLvl: 5, risk: 0.09, item: "Roh-Diamant", itemCost: 900, itemSell: 1600, drugId: "speed", drugCost: 260, special: null },
  mexico: { id: "mexico", name: "Mexiko", min: 25, cost: 450, reqLvl: 5, risk: 0.14, item: "Kartell-Waffenteile", itemCost: 750, itemSell: 1450, drugId: "weed", drugCost: 85, special: null },
  cayman: { id: "cayman", name: "Cayman Islands", min: 35, cost: 950, reqLvl: 6, risk: 0.10, item: "Offshore-Inhaberbond", itemCost: 2200, itemSell: 3800, drugId: null, special: "safe" },
  colombia: { id: "colombia", name: "Kolumbien", min: 45, cost: 780, reqLvl: 7, risk: 0.20, item: "Smaragd-Koffer", itemCost: 1400, itemSell: 2700, drugId: "coke", drugCost: 620, special: null },
  hawaii: { id: "hawaii", name: "Hawaii", min: 45, cost: 850, reqLvl: 7, risk: 0.08, item: "Seltene Perlen", itemCost: 1100, itemSell: 1950, drugId: "ecstasy", drugCost: 480, special: null },
  southafrica: { id: "southafrica", name: "Südafrika", min: 50, cost: 980, reqLvl: 8, risk: 0.12, item: "Blut-Diamant", itemCost: 1900, itemSell: 3400, drugId: "xanax", drugCost: 1350, special: "hunting" },
  argentina: { id: "argentina", name: "Argentinien", min: 50, cost: 920, reqLvl: 8, risk: 0.13, item: "Silber-Barren", itemCost: 1300, itemSell: 2300, drugId: "speed", drugCost: 240, special: null },
  japan: { id: "japan", name: "Japan", min: 55, cost: 1100, reqLvl: 9, risk: 0.12, item: "Quanten-Mikrochip", itemCost: 2400, itemSell: 4300, drugId: null, special: null },
  china: { id: "china", name: "China", min: 55, cost: 1050, reqLvl: 9, risk: 0.14, item: "Militär-Optik", itemCost: 2100, itemSell: 3800, drugId: "xanax", drugCost: 1250, special: null },
  dubai: { id: "dubai", name: "Dubai (VAE)", min: 60, cost: 1350, reqLvl: 10, risk: 0.15, item: "Königs-Goldbarren", itemCost: 3500, itemSell: 6200, drugId: null, special: null }
};

export const COUNTRY_REQ_LEVEL = Object.fromEntries(
  Object.values(TRAVEL_COUNTRIES).map((c) => [c.id, c.reqLvl])
);

export function renderTravelView({
  container,
  me,
  onStartFlight,
  onBuyAbroadItem,
  onBuyAbroadDrug,
  onFlyHome,
  onRehabSwitzerland,
  onHuntSouthAfrica,
  onCaymanDeposit,
  onSellSuitcase
}) {
  const playerLevel = me?.level || 1;
  const smugLvl = getSkillLevel(me, "smuggling");
  const hasAirstrip = Boolean(me.houseUpgrades?.airstrip || me.housing === "island");
  const travel = me.travel || { status: "home", country: null, arrivesAt: 0, suitcase: {} };
  const suitcaseCount = Object.values(travel.suitcase || {}).reduce((a, b) => a + b, 0);

  const isArrived = travel.status === "in_flight" && Date.now() >= travel.arrivesAt;
  const status = isArrived ? "abroad" : travel.status;
  const remSec = travel.arrivesAt ? Math.max(0, Math.ceil((travel.arrivesAt - Date.now()) / 1000)) : 0;

  let html = renderLevelProgressBar(me, "Flughafen & Reise-Level");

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
        <h4>🌍 Auslands-Aufenthalt: ${c.name}</h4>
        <p class="subtitle">Reisekoffer: <strong>${suitcaseCount}/10 Items</strong></p>
        <div class="btn-row" style="margin-bottom:0.75rem;">
          <button class="btn btn-primary btn-sm" id="btn-buy-abroad" ${suitcaseCount >= 10 ? "disabled" : ""}>💎 ${c.item} kaufen (${c.itemCost} € · Verkauf daheim: ${c.itemSell} €)</button>
          ${c.drugId ? `<button class="btn btn-danger btn-sm" id="btn-buy-abroad-drug">💊 Günstiges ${c.drugId.toUpperCase()} kaufen (${c.drugCost} €)</button>` : ""}
          <button class="btn btn-gold btn-sm" id="btn-fly-home">✈️ Zurück nach Neon-City fliegen</button>
        </div>
        ${c.special === "rehab" ? `<button class="btn btn-ghost btn-sm" id="btn-rehab">🏥 Schweiz-Rehab: Sucht heilen (1.500 €)</button>` : ""}
        ${c.special === "hunting" ? `<button class="btn btn-danger btn-sm" id="btn-hunt">🦁 Großwildjagd (-10 Energy · +1.500–4.500 €)</button>` : ""}
        ${c.special === "safe" ? `
          <div style="margin-top:8px;padding:10px;border-radius:8px;background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.35)">
            <strong>🏝️ Cayman Offshore-Tresor (100% unknackbar!):</strong>
            <span class="mono">Aktuell gesichert: ${(me.caymanBank || 0).toLocaleString("de-DE")} €</span>
            <div class="btn-row" style="margin-top:8px">
              <button class="btn btn-primary btn-sm" id="btn-cayman-dep">🏦 Alles Bargeld sichern (${Math.round(me.cash || 0).toLocaleString("de-DE")} €)</button>
              <button class="btn btn-ghost btn-sm" id="btn-cayman-wd" ${(me.caymanBank || 0) <= 0 ? "disabled" : ""}>📤 Alles abheben</button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  } else {
    if (suitcaseCount > 0) {
      html += `
        <div class="card">
          <h4>💎 Schmuggelware-Börse (Mitgebrachte Waren)</h4>
          <p class="subtitle">Du hast <strong>${suitcaseCount} seltene Waren</strong> im Koffer.</p>
          <button class="btn btn-gold btn-sm" id="btn-sell-suitcase">Alles für Profit verkaufen</button>
        </div>
      `;
    }

    html += `
      <div class="card">
        <h4>✈️ Flughafen — 11 Länder (Ab Level 5 · 15–60 Min. ${hasAirstrip ? "· Privat-Landebahn: Gratis & -35% Zeit!" : ""})</h4>
        <p class="subtitle">Dein Level: <strong>${playerLevel}</strong> · Schmuggeln-Skill: <strong>Lvl ${smugLvl}</strong> · Cayman-Safe: <strong>${(me.caymanBank || 0).toLocaleString("de-DE")} €</strong></p>
        <div class="crime-grid">
          ${Object.values(TRAVEL_COUNTRIES).map((c) => {
            const unlocked = playerLevel >= c.reqLvl;
            const effMin = hasAirstrip ? Math.round(c.min * 0.65) : c.min;
            const effCost = hasAirstrip ? 0 : c.cost;
            return `
              <div class="crime-item ${!unlocked ? "disabled" : ""}">
                <div class="crime-top"><strong>${c.name}</strong><span class="badge">${effMin} Min. · ${effCost === 0 ? "GRATIS" : `${effCost} €`}</span></div>
                <div class="crime-meta">
                  <span class="${unlocked ? "ok" : "err"}">${unlocked ? `Ab Lvl ${c.reqLvl}` : `🔒 Ab Level ${c.reqLvl}`}</span>
                  <span>Ware: ${c.item}</span>
                  ${c.drugId ? `<span>💊 Günstig: ${c.drugId.toUpperCase()}</span>` : ""}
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
  container.querySelector("#btn-buy-abroad-drug")?.addEventListener("click", () => onBuyAbroadDrug());
  container.querySelector("#btn-fly-home")?.addEventListener("click", () => onFlyHome());
  container.querySelector("#btn-rehab")?.addEventListener("click", () => onRehabSwitzerland());
  container.querySelector("#btn-hunt")?.addEventListener("click", () => onHuntSouthAfrica());
  container.querySelector("#btn-cayman-dep")?.addEventListener("click", () => onCaymanDeposit(true));
  container.querySelector("#btn-cayman-wd")?.addEventListener("click", () => onCaymanDeposit(false));
  container.querySelector("#btn-sell-suitcase")?.addEventListener("click", () => onSellSuitcase());
}
