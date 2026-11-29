// Spieler-Übersicht, Statistiken & freischaltbare Medaillen/Awards
import { calcBattlePower } from "./combat.js?v=25";
import { WEAPONS_PRIMARY, WEAPONS_MELEE, WEAPONS_THROWABLE, ARMOR_BODY, ARMOR_HELMET } from "../data/catalog.js?v=24";
import { HOUSING_TIERS } from "./factions.js?v=24";
import { renderLevelProgressBar } from "./crimes.js?v=30";

const AWARDS = [
  { id: "first_cash", icon: "💵", name: "Erstes Geld", desc: "Besitze mindestens 1.000 € Gesamtvermögen", check: (me, nw) => nw >= 1000 },
  { id: "rich_100k", icon: "💰", name: "Unterwelt-Aufsteiger", desc: "Erreiche 100.000 € Gesamtvermögen", check: (me, nw) => nw >= 100000 },
  { id: "millionaire", icon: "👑", name: "Neon-Millionär", desc: "Erreiche 1.000.000 € Gesamtvermögen", check: (me, nw) => nw >= 1000000 },
  { id: "pvp_5", icon: "⚔️", name: "Straßenschläger", desc: "Gewinne 5 Kämpfe (PvP oder Bosse)", check: (me) => (me.pvpWins || 0) >= 5 },
  { id: "pvp_25", icon: "🩸", name: "Gefürchteter Kämpfer", desc: "Gewinne 25 Kämpfe (PvP oder Bosse)", check: (me) => (me.pvpWins || 0) >= 25 },
  { id: "crime_25", icon: "🕶️", name: "Meisterdieb", desc: "Erreiche Level 5 durch Verbrechen & Jobs", check: (me) => (me.level || 1) >= 5 },
  { id: "gym_rat", icon: "🏋️", name: "Gym-Maschine", desc: "Erreiche 150+ Kampfkraft", check: (me, nw, bp) => bp >= 150 },
  { id: "gang_boss", icon: "🏴‍☠️", name: "Kartell-Mitglied", desc: "Tritt einer Gang bei oder gründe eine", check: (me) => Boolean(me.gangName) },
  { id: "war_hero", icon: "🔥", name: "Kriegs-Veteran", desc: "Sammle 20+ Gang-Kriegs-Punkte", check: (me) => (me.gangWarPoints || 0) >= 20 },
  { id: "bust_hero", icon: "🔓", name: "Ausbruch-Helfer", desc: "Befreie mindestens 1 Mitschüler aus dem Knast", check: (me) => (me.bustsCount || 0) >= 1 },
  { id: "homeowner", icon: "🏠", name: "Immobilien-Besitzer", desc: "Kaufe ein besseres Haus als das Keller-Zimmer", check: (me) => (me.housing || "basement") !== "basement" },
  { id: "armed", icon: "🔫", name: "Schwer bewaffnet", desc: "Rüste gleichzeitig Primärwaffe, Nahkampf & Rüstung aus", check: (me) => Boolean(me.loadout?.primary && me.loadout?.melee && me.loadout?.body) }
];

function getGearName(slot, id) {
  if (!id) return "—";
  if (slot === "primary") return WEAPONS_PRIMARY[id]?.name || id;
  if (slot === "melee") return WEAPONS_MELEE[id]?.name || id;
  if (slot === "throwable") return WEAPONS_THROWABLE[id]?.name || id;
  if (slot === "body") return ARMOR_BODY[id]?.name || id;
  if (slot === "helmet") return ARMOR_HELMET[id]?.name || id;
  return id;
}

export function renderProfileView({ container, me, onPrestige }) {
  const cash = Math.round(me.cash || 0);
  const bank = Math.round(me.bank || 0);
  const dirty = Math.round(me.dirtyCash || 0);
  const vault = Math.round(me.vaultCash || 0);
  const netWorth = cash + bank + dirty + vault;
  const bp = calcBattlePower(me);
  const stats = me.stats || { str: 10, def: 10, spd: 10, dex: 10 };
  const house = HOUSING_TIERS.find((h) => h.id === (me.housing || "basement")) || HOUSING_TIERS[0];
  const prestige = me.prestige || 0;
  const canPrestige = (me.level || 1) >= 25;

  const unlockedAwards = AWARDS.filter((a) => a.check(me, netWorth, bp));

  container.innerHTML = `
    <div class="torn-section-header">
      <h2>👤 Dein Profil &amp; Medaillen</h2>
      <p>Deine komplette Charakter-Übersicht, Kampfwerte, Finanzen und freigeschaltete Auszeichnungen.</p>
    </div>
    ${renderLevelProgressBar(me, "Dein Charakter-Level")}

    <div class="card" style="border-color:rgba(245,196,81,0.45);background:rgba(245,196,81,0.06)">
      <div class="card-head">
        <h4>👑 Prestige-System (Stufe ${prestige} · +${prestige * 25}% Bonus)</h4>
        <span class="badge" style="color:#f5c451">${canPrestige ? "✓ Bereit!" : `Ab Level 25 (aktuell ${me.level || 1})`}</span>
      </div>
      <p class="subtitle" style="margin:6px 0">Ab Level 25 kannst du ins nächste Prestige aufsteigen: Level &amp; XP starten bei 1, aber du behältst alle Items/Geld und bekommst dauerhaft <strong>+25% mehr XP &amp; Crime-Beute</strong> pro Prestige-Stufe!</p>
      <button type="button" class="btn btn-gold btn-sm" id="btn-prestige-up" ${canPrestige ? "" : "disabled"}>
        ${canPrestige ? `🌟 Prestige ${prestige + 1} starten (+25% Dauer-Bonus)` : "🔒 Erst ab Level 25 verfügbar"}
      </button>
    </div>

    <div class="card">
      <div class="card-head">
        <h4>📊 Charakter-Übersicht: ${me.name}</h4>
        <span class="badge">Level ${me.level || 1} · ${Math.round(me.xp || 0).toLocaleString("de-DE")} XP</span>
      </div>
      <div class="crime-grid" style="margin-top:10px">
        <div class="crime-item">
          <div class="crime-top"><strong>💰 Finanzen</strong><span class="badge">${netWorth.toLocaleString("de-DE")} €</span></div>
          <div class="crime-meta"><span>Bargeld: ${cash.toLocaleString("de-DE")} €</span><span>Bank: ${bank.toLocaleString("de-DE")} €</span></div>
          <div class="crime-meta"><span>Tresor: ${vault.toLocaleString("de-DE")} €</span><span>Schwarzgeld: ${dirty.toLocaleString("de-DE")} €</span></div>
        </div>
        <div class="crime-item">
          <div class="crime-top"><strong>⚔️ Kampf-Statistik</strong><span class="badge">Kraft: ${bp}</span></div>
          <div class="crime-meta"><span>STR: ${Math.round(stats.str || 10)}</span><span>DEF: ${Math.round(stats.def || 10)}</span><span>SPD: ${Math.round(stats.spd || 10)}</span><span>DEX: ${Math.round(stats.dex || 10)}</span></div>
          <div class="crime-meta"><span>PvP/Boss-Siege: <strong>${me.pvpWins || 0}</strong></span><span>Kriegs-Punkte: <strong>${me.gangWarPoints || 0}</strong></span></div>
        </div>
        <div class="crime-item">
          <div class="crime-top"><strong>🏠 Status &amp; Imperium</strong><span class="badge">${house.name}</span></div>
          <div class="crime-meta"><span>Gang: <strong>${me.gangName || "Keine"}</strong></span><span>Merits: <strong>${me.meritPoints || 0}</strong></span></div>
          <div class="crime-meta"><span>Befreiungen (Busts): <strong>${me.bustsCount || 0}</strong></span><span>Sucht: <strong>${Math.round(me.addiction || 0)}%</strong></span></div>
        </div>
        <div class="crime-item">
          <div class="crime-top"><strong>🎒 Aktive Ausrüstung</strong><span class="badge">5 Slots</span></div>
          <div class="crime-meta"><span>🔫 ${getGearName("primary", me.loadout?.primary)}</span><span>🔪 ${getGearName("melee", me.loadout?.melee)}</span></div>
          <div class="crime-meta"><span>🦺 ${getGearName("body", me.loadout?.body)}</span><span>🪖 ${getGearName("helmet", me.loadout?.helmet)}</span></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <h4>🏅 Medaillen &amp; Auszeichnungen</h4>
        <span class="badge">${unlockedAwards.length} / ${AWARDS.length} freigeschaltet</span>
      </div>
      <div class="crime-grid" style="margin-top:10px">
        ${AWARDS.map((a) => {
          const ok = a.check(me, netWorth, bp);
          return `
            <div class="crime-item ${ok ? "" : "disabled"}" style="${ok ? "border-color:rgba(245,196,81,0.55);background:rgba(245,196,81,0.06)" : ""}">
              <div class="crime-top">
                <strong>${a.icon} ${a.name}</strong>
                <span class="badge" style="${ok ? "color:#4ade80" : ""}">${ok ? "✓ Freigeschaltet" : "🔒 Gesperrt"}</span>
              </div>
              <div class="crime-meta"><span>${a.desc}</span></div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  container.querySelector("#btn-prestige-up")?.addEventListener("click", () => {
    if (onPrestige) onPrestige();
  });
}
