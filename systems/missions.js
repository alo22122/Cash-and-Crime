// Phase 4: Level, Ränge, Missionen & Merits
export const MISSIONS = [
  { id: "m_crimes_10", name: "Erste Schritte", desc: "Begehe 10 Verbrechen", target: 10, field: "crimesDone", rewardCash: 1500, rewardXp: 80 },
  { id: "m_crimes_50", name: "Berufskrimineller", desc: "Begehe 50 Verbrechen", target: 50, field: "crimesDone", rewardCash: 8000, rewardXp: 350 },
  { id: "m_pvp_5", name: "Straßenschläger", desc: "Gewinne 5 PvP-Kämpfe", target: 5, field: "pvpWins", rewardCash: 5000, rewardXp: 250 },
  { id: "m_net_50k", name: "Halb-Millionär", desc: "Erreiche Level 5", target: 5, field: "level", rewardCash: 15000, rewardXp: 500 }
];

export const MERIT_UPGRADES = [
  { id: "merit_crime", name: "Meisterdieb (+5% Crime-Cash/Stufe)", max: 5 },
  { id: "merit_combat", name: "Kampfmaschine (+5% PvP-Schaden/Stufe)", max: 5 },
  { id: "merit_bank", name: "Zins-Hai (+10% Bankzinsen/Stufe)", max: 5 }
];

export function renderMissionsView({ container, me, onClaimMission, onSpendMerit }) {
  const claimed = me.claimedMissions || [];
  const merits = me.meritPoints || 0;

  let html = `
    <div class="card">
      <h4>🎯 Missionen & Aufträge</h4>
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
      <h4>🏅 Merits & Permanente Perks (Verfügbar: ${merits} Punkte)</h4>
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
  `;

  container.innerHTML = html;

  container.querySelectorAll(".btn-claim-mission").forEach((b) => b.addEventListener("click", () => onClaimMission(b.dataset.id)));
  container.querySelectorAll(".btn-spend-merit").forEach((b) => b.addEventListener("click", () => onSpendMerit(b.dataset.id)));
}
