// Phase 5: 6 RPG-Skills (Level 1–20, exponentielle XP-Kurve)

export const RPG_SKILLS = {
  gathering: { id: "gathering", name: "⛏️ Sammeln", desc: "Erhöht Rohstoff-Funde und schaltet seltene Abbau-Orte frei." },
  crafting: { id: "crafting", name: "🛠️ Crafting", desc: "Schaltet fortgeschrittene Zwischenprodukte, Tools & Sprengstoff frei." },
  hacking: { id: "hacking", name: "💻 Hacking", desc: "Erhöht Erfolgschancen bei Cybercrime & Terminal-Breaches." },
  combat: { id: "combat", name: "⚔️ Kampf", desc: "+3% Kampfkraft pro Skill-Level im PvP." },
  smuggling: { id: "smuggling", name: "✈️ Schmuggeln", desc: "Senkt das Zoll-Risiko bei Auslandsflügen." },
  trading: { id: "trading", name: "💰 Handel", desc: "+2% Erlös beim Hehler & Krypto-Verkauf pro Level." }
};

export function getSkillXpNeeded(level = 1) {
  return Math.round(120 * Math.pow(1.45, Math.max(0, level - 1)));
}

export function getSkillLevel(me, skillId) {
  return me?.rpgSkills?.[skillId]?.level || 1;
}

export function addSkillXp(me, skillId, xpGain) {
  const rpgSkills = { ...(me?.rpgSkills || {}) };
  const cur = rpgSkills[skillId] || { level: 1, xp: 0 };
  let level = cur.level || 1;
  let xp = (cur.xp || 0) + xpGain;
  let leveledUp = false;

  while (level < 20 && xp >= getSkillXpNeeded(level)) {
    xp -= getSkillXpNeeded(level);
    level += 1;
    leveledUp = true;
  }

  rpgSkills[skillId] = { level, xp };
  return { rpgSkills, leveledUp, newLevel: level };
}

export function renderSkillsView({ container, me }) {
  container.innerHTML = `
    <div class="how-to-box">
      <strong>ℹ️ Wie funktionieren RPG-Skills?</strong>
      <span>Jede Aktion (Sammeln, Craften, Verbrechen, Kämpfen, Fliegen, Handeln) gibt Skill-XP. Höhere Crafting-Level schalten bessere Rezepte (z. B. Mikrochips, Sprengstoff, Fluchtauto) frei!</span>
    </div>
    <div class="card">
      <h4>📜 Deine 6 RPG-Skills (Level 1–20)</h4>
      <div class="crime-grid">
        ${Object.values(RPG_SKILLS).map((s) => {
          const data = me?.rpgSkills?.[s.id] || { level: 1, xp: 0 };
          const needed = getSkillXpNeeded(data.level);
          const pct = Math.min(100, Math.round((data.xp / needed) * 100));
          return `
            <div class="crime-item">
              <div class="crime-top">
                <strong>${s.name}</strong>
                <span class="badge">Lvl ${data.level}/20</span>
              </div>
              <div class="crime-meta"><span>${s.desc}</span></div>
              <div class="hud-bar"><div class="hud-bar-fill bar-energy" style="width:${pct}%"></div></div>
              <div class="crime-meta"><span>XP: ${data.xp} / ${needed}</span></div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}
