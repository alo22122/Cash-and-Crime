// 3 abwechslungsreiche, iPad-taugliche Skill-Minigames (Timing-Balken, Code-Knacken, Sequenz-Tippen)

export function openSkillChallenge({ title, difficulty = 1, mode = "timing", onSuccess, onFail }) {
  document.getElementById("skill-modal-overlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "skill-modal-overlay";
  overlay.className = "skill-modal-overlay";

  if (mode === "code") {
    // Minigame 2: 3-stelliger PIN / Code-Knacken (Zahlen-Buttons für iPad)
    const targetCode = String(100 + Math.floor(Math.random() * 900));
    let guess = "";
    let tries = 3;

    overlay.innerHTML = `
      <div class="skill-modal">
        <div class="skill-modal-head">
          <h3>🔢 Code-Knacken: ${title}</h3>
          <span class="badge">Versuche: <strong id="sc-tries">${tries}</strong></span>
        </div>
        <p class="subtitle">Finde den 3-stelligen Sicherheits-Code (100–999) mit Höher/Niedriger-Hinweisen!</p>
        <div id="sc-code-hint" class="how-to-box" style="margin:0.6rem 0;">Tipp eine 3-stellige Zahl ein oder nutze die Schnellwahl:</div>
        <div class="btn-row" style="justify-content:center;margin-bottom:0.75rem;">
          <input id="sc-code-inp" type="number" min="100" max="999" value="500" style="width:120px;text-align:center;font-size:1.2rem;" />
          <button class="btn btn-primary" id="sc-code-try">Prüfen</button>
          <button class="btn btn-ghost" id="sc-cancel-btn">Abbrechen</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const hintEl = overlay.querySelector("#sc-code-hint");
    const triesEl = overlay.querySelector("#sc-tries");
    const inpEl = overlay.querySelector("#sc-code-inp");

    overlay.querySelector("#sc-code-try").addEventListener("click", () => {
      const val = Number(inpEl.value);
      const tNum = Number(targetCode);
      if (Math.abs(val - tNum) <= (difficulty === 1 ? 80 : difficulty === 2 ? 45 : 25)) {
        overlay.remove();
        onSuccess();
        return;
      }
      tries -= 1;
      triesEl.textContent = String(tries);
      if (tries <= 0) {
        overlay.remove();
        onFail();
        return;
      }
      hintEl.textContent = val < tNum ? `⬆️ Code ist HÖHER als ${val}!` : `⬇️ Code ist NIEDRIGER als ${val}!`;
    });
    overlay.querySelector("#sc-cancel-btn").addEventListener("click", () => overlay.remove());
    return;
  }

  if (mode === "sequence") {
    // Minigame 3: Sequenz-Tippen (1 -> 2 -> 3 -> 4 in richtiger Reihenfolge tippen)
    const count = difficulty >= 3 ? 5 : 4;
    const nums = Array.from({ length: count }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    let nextNum = 1;

    overlay.innerHTML = `
      <div class="skill-modal">
        <div class="skill-modal-head">
          <h3>⚡ Sequenz-Breach: ${title}</h3>
          <span class="badge">Nächste Zahl: <strong id="sc-next">1</strong>/${count}</span>
        </div>
        <p class="subtitle">Tippe die Sicherheits-Knoten der Reihe nach an (1 → ${count})!</p>
        <div class="btn-row" style="justify-content:center;margin:1rem 0;" id="sc-seq-btns">
          ${nums.map((n) => `<button class="btn btn-primary btn-lg sc-seq-btn" data-n="${n}" style="min-width:60px;">${n}</button>`).join("")}
        </div>
        <div class="btn-row" style="justify-content:center;">
          <button class="btn btn-ghost" id="sc-cancel-btn">Abbrechen</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const nextEl = overlay.querySelector("#sc-next");

    overlay.querySelectorAll(".sc-seq-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const n = Number(b.dataset.n);
        if (n === nextNum) {
          b.disabled = true;
          b.style.opacity = "0.35";
          nextNum += 1;
          if (nextNum > count) {
            overlay.remove();
            onSuccess();
          } else {
            nextEl.textContent = String(nextNum);
          }
        } else {
          overlay.remove();
          onFail();
        }
      });
    });
    overlay.querySelector("#sc-cancel-btn").addEventListener("click", () => overlay.remove());
    return;
  }

  // Minigame 1 (Standard): Timing-Balken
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

  overlay.querySelector("#sc-cancel-btn").addEventListener("click", () => cleanup());
  rafId = requestAnimationFrame(tick);
}
