// Tägliche Duke-Missionen (Mission Credits), Meilensteine, Merits & Mission-Credit-Shop

export const MISSIONS = [
  { id: "m_crimes_10", name: "Erste Schritte", desc: "Begehe 10 Verbrechen", target: 10, field: "crimesDone", rewardCash: 1500, rewardXp: 80 },
  { id: "m_crimes_50", name: "Berufskrimineller", desc: "Begehe 50 Verbrechen", target: 50, field: "crimesDone", rewardCash: 8000, rewardXp: 350 },
  { id: "m_pvp_5", name: "Straßenschläger", desc: "Gewinne 5 Kämpfe", target: 5, field: "pvpWins", rewardCash: 5000, rewardXp: 250 },
  { id: "m_net_50k", name: "Aufsteiger", desc: "Erreiche Level 5", target: 5, field: "level", rewardCash: 15000, rewardXp: 500 },
  { id: "m_1m_rich", name: "💰 Millionär (Reich)", desc: "Besitze 1.000.000 € Bargeld", target: 1000000, field: "cash", rewardCash: 40000, rewardXp: 1500 },
  { id: "m_10m_mega", name: "💎 Mega-Reich (10M)", desc: "Besitze 10.000.000 € Bargeld", target: 10000000, field: "cash", rewardCash: 150000, rewardXp: 5000 },
  { id: "m_100m_end", name: "👑 End-Level Imperator (100M)", desc: "Besitze 100.000.000 € Bargeld", target: 100000000, field: "cash", rewardCash: 500000, rewardXp: 20000 }
];

export const DUKE_DAILY_CONTRACTS = [
  { id: "duke_crimes", name: "Duke-Auftrag: Straßenarbeit", desc: "Begehe Verbrechen (min. 3 gesamt)", credits: 10, cash: 150, reqField: "crimesDone", reqMin: 3 },
  { id: "duke_gym", name: "Duke-Auftrag: Schweiß & Blut", desc: "Trainiere im Gym (min. 15 Kampfkraft)", credits: 10, cash: 120, reqField: "level", reqMin: 1 },
  { id: "duke_pvp", name: "Duke-Auftrag: Einschüchterung", desc: "Gewinne mindestens 1 Kampf", credits: 15, cash: 250, reqField: "pvpWins", reqMin: 1 }
];

export const CREDIT_SHOP = [
  { id: "cred_xanax", name: "1× Schwarzmarkt-Xanax", credits: 25, rewardType: "drug", rewardId: "xanax" },
  { id: "cred_mod", name: "Spezial-Schalldämpfer (+6 DMG)", credits: 40, rewardType: "mod", rewardId: "silencer" },
  { id: "cred_cash", name: "Duke-Koffer (+1.000 €)", credits: 30, rewardType: "cash", amount: 1000 }
];

export const MERIT_UPGRADES = [
  { id: "merit_crime", name: "Meisterdieb (+5% Crime-Cash/Stufe)", max: 5 },
  { id: "merit_combat", name: "Kampfmaschine (+5% PvP-Schaden/Stufe)", max: 5 },
  { id: "merit_bank", name: "Zins-Hai (+10% Bankzinsen/Stufe)", max: 5 }
];

export function renderMissionsView({ container, me, onClaimMission, onSpendMerit, onClaimDukeContract, onBuyCreditShop }) {
  const claimed = me.claimedMissions || [];
  const merits = me.meritPoints || 0;
  const credits = me.missionCredits || 0;
  const todayKey = new Date().toISOString().slice(0, 10);
  const dukeDone = me.dukeDay === todayKey ? (me.dukeClaimed || []) : [];

  let html = `
    <div class="card">
      <h4>🕶️ Tägliche Duke-Aufträge (Mission Credits: <strong>${credits}</strong>)</h4>
      <div class="crime-grid">
        ${DUKE_DAILY_CONTRACTS.map((d) => {
          const isDone = dukeDone.includes(d.id);
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${d.name}</strong><span class="badge">+${d.credits} Credits</span></div>
              <div class="crime-meta"><span>${d.desc}</span><span>+${d.cash} €</span></div>
              <button class="btn btn-gold btn-sm btn-duke" data-id="${d.id}" ${isDone ? "disabled" : ""}>${isDone ? "Heute erledigt ✅" : "Auftrag abschließen"}</button>
            </div>
          `;
        }).join("")}
      </div>
      <div class="btn-row" style="margin-top:0.75rem;">
        ${CREDIT_SHOP.map((c) => `
          <button class="btn btn-primary btn-sm btn-credit-buy" data-id="${c.id}" ${credits < c.credits ? "disabled" : ""}>${c.name} (${c.credits} Credits)</button>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🎯 Meilenstein-Missionen</h4>
      <div class="crime-grid">
        ${MISSIONS.map((m) => {
          const prog = me[m.field] || 0;
          const isDone = prog >= m.target;
          const isClaimed = claimed.includes(m.id);
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${m.name}</strong><span class="badge">${Math.min(prog, m.target)}/${m.target}</span></div>
              <div class="crime-meta"><span>${m.desc}</span><span>+${m.rewardCash} € · +${m.rewardXp} XP</span></div>
              <button class="btn btn-primary btn-sm btn-claim-mission" data-id="${m.id}" ${!isDone || isClaimed ? "disabled" : ""}>
                ${isClaimed ? "Abgeholt" : isDone ? "Belohnung abholen" : "In Arbeit"}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🏅 Merits &amp; Permanente Perks (Verfügbar: ${merits} Punkte)</h4>
      <div class="crime-grid">
        ${MERIT_UPGRADES.map((u) => {
          const lvl = me.merits?.[u.id] || 0;
          return `
            <div class="crime-item">
              <div class="crime-top"><strong>${u.name}</strong><span class="badge">Lvl ${lvl}/${u.max}</span></div>
              <button class="btn btn-ghost btn-sm btn-spend-merit" data-id="${u.id}" ${merits < 1 || lvl >= u.max ? "disabled" : ""}>+1 Punkt investieren</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>

    ${(() => {
      const slot = Math.floor(Date.now() / 180000);
      const remSec = Math.max(1, Math.ceil(((slot + 1) * 180000 - Date.now()) / 1000));
      const CONTRACTS = [
        { id: "dn_courier", name: "📦 Krypto-Stick Kurier (Hafen → Innenstadt)", energy: 10, cash: 650, xp: 40, minLvl: 1 },
        { id: "dn_sabotage", name: "💻 Server-Sabotage (Konzern-Netzwerk)", energy: 15, cash: 1100, xp: 65, minLvl: 3 },
        { id: "dn_witness", name: "🕶️ Zeugen-Einschüchterung (VIP-Auftrag)", energy: 20, cash: 1650, xp: 95, minLvl: 5 }
      ];
      const doneSlot = me.darknetDoneSlot === slot ? (me.darknetDoneIds || []) : [];
      return `
        <div class="card" style="border-color:rgba(168,85,247,0.45);background:rgba(168,85,247,0.06)">
          <div class="card-head">
            <h4>📱 Darknet-Live-Aufträge (Zeitlich begrenzt)</h4>
            <span class="badge" style="color:#c084fc">⏱️ Neue Welle in ${Math.floor(remSec / 60)}m ${remSec % 60}s</span>
          </div>
          <p class="subtitle">Erledige schnelle Unterwelt-Aufträge vor Ablauf des Timers für <strong>+35% Zeitbonus</strong>!</p>
          <div class="crime-grid" style="margin-top:8px">
            ${CONTRACTS.map((c) => {
              const done = doneSlot.includes(c.id);
              const locked = (me.level || 1) < c.minLvl;
              const bonusCash = Math.round(c.cash * 1.35);
              return `
                <div class="crime-item">
                  <div class="crime-top"><strong>${c.name}</strong><span class="badge">-${c.energy} Energy</span></div>
                  <div class="crime-meta"><span>Ab Lvl ${c.minLvl}</span><span>+${bonusCash.toLocaleString("de-DE")} € · +${c.xp} XP</span></div>
                  <button class="btn btn-primary btn-sm btn-darknet-contract" data-id="${c.id}" ${done || locked ? "disabled" : ""}>
                    ${done ? "Erledigt ✅" : locked ? `Ab Lvl ${c.minLvl}` : "Auftrag annehmen"}
                  </button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    })()}
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-duke").forEach((b) => b.addEventListener("click", () => onClaimDukeContract(b.dataset.id)));
  container.querySelectorAll(".btn-credit-buy").forEach((b) => b.addEventListener("click", () => onBuyCreditShop(b.dataset.id)));
  container.querySelectorAll(".btn-claim-mission").forEach((b) => b.addEventListener("click", () => onClaimMission(b.dataset.id)));
  container.querySelectorAll(".btn-spend-merit").forEach((b) => b.addEventListener("click", () => onSpendMerit(b.dataset.id)));
  container.querySelectorAll(".btn-darknet-contract").forEach((b) => b.addEventListener("click", () => window.__ccRunDarknetContract?.(b.dataset.id)));
}
