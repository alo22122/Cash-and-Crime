// Universelles, iPad-taugliches Skill-Minigame für alle Verbrechen & Heists (kein Spamming!)

export function openSkillChallenge({ title, difficulty = 1, onSuccess, onFail }) {
  // Entferne evtl. altes Modal
  document.getElementById("skill-modal-overlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "skill-modal-overlay";
  overlay.className = "skill-modal-overlay";

  // Schwierigkeit bestimmt Zielgröße & Geschwindigkeit
  const targetWidth = Math.max(12, 28 - difficulty * 4);
  const speed = 1.6 + difficulty * 0.55;
  const requiredHits = difficulty >= 3 ? 3 : difficulty === 2 ? 2 : 1;

  let hits = 0;
  let pos = 0;
  let dir = 1;
  let zoneStart = 20 + Math.random() * (75 - targetWidth);
  let finished = false;
  let rafId = null;

  overlay.innerHTML = `
    <div class="skill-modal">
      <div class="skill-modal-head">
        <h3>🎯 Skill-Check: ${title}</h3>
        <span class="badge">Treffer: <strong id="sc-hits">0</strong>/${requiredHits}</span>
      </div>
      <p class="subtitle">Tippe auf <strong>ZUGRIFF!</strong>, wenn der Marker im grünen Bereich ist.</p>
      <div class="sc-track">
        <div class="sc-zone" id="sc-zone" style="left:${zoneStart}%;width:${targetWidth}%"></div>
        <div class="sc-cursor" id="sc-cursor" style="left:0%"></div>
      </div>
      <div class="btn-row" style="margin-top:1rem;justify-content:center;">
        <button class="btn btn-primary btn-lg" id="sc-hit-btn" style="min-width:180px;">ZUGRIFF!</button>
        <button class="btn btn-ghost" id="sc-cancel-btn">Abbrechen</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const cursorEl = overlay.querySelector("#sc-cursor");
  const zoneEl = overlay.querySelector("#sc-zone");
  const hitsEl = overlay.querySelector("#sc-hits");

  function cleanup() {
    finished = true;
    if (rafId) cancelAnimationFrame(rafId);
    overlay.remove();
  }

  function tick() {
    if (finished) return;
    pos += dir * speed;
    if (pos >= 98) {
      pos = 98;
      dir = -1;
    } else if (pos <= 0) {
      pos = 0;
      dir = 1;
    }
    cursorEl.style.left = `${pos}%`;
    rafId = requestAnimationFrame(tick);
  }

  overlay.querySelector("#sc-hit-btn").addEventListener("click", () => {
    if (finished) return;
    if (pos >= zoneStart && pos <= zoneStart + targetWidth) {
      hits += 1;
      hitsEl.textContent = String(hits);
      if (hits >= requiredHits) {
        cleanup();
        onSuccess();
      } else {
        zoneStart = 15 + Math.random() * (80 - targetWidth);
        zoneEl.style.left = `${zoneStart}%`;
      }
    } else {
      cleanup();
      onFail();
    }
  });

  overlay.querySelector("#sc-cancel-btn").addEventListener("click", () => {
    cleanup();
  });

  rafId = requestAnimationFrame(tick);
}
