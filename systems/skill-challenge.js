// 3 abwechslungsreiche, iPad-taugliche Skill-Minigames (Timing-Balken, Code-Knacken, Sequenz-Tippen)

export function openSkillChallenge({ title, difficulty = 1, mode = "timing", onSuccess, onFail }) {
  document.getElementById("skill-modal-overlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "skill-modal-overlay";
  overlay.className = "skill-modal-overlay";

  if (mode === "code") {
    // Minigame 2: Taktiler PIN-Cracker (0-9 Numpad mit Grün/Gelb/Grau-Feedback)
    const len = difficulty >= 3 ? 4 : 3;
    const digits = Array.from({ length: len }, () => String(Math.floor(Math.random() * 10)));
    let currentGuess = "";
    let tries = 5;
    const history = [];

    overlay.innerHTML = `
      <div class="skill-modal">
        <div class="skill-modal-head">
          <h3>🔢 PIN-Cracker: ${title}</h3>
          <span class="badge">Versuche: <strong id="sc-tries">${tries}</strong></span>
        </div>
        <p class="subtitle">Knacke den <strong>${len}-stelligen PIN</strong> (🟩 = Richtige Stelle · 🟨 = Falsche Stelle · ⬛ = Falsch).</p>
        <div id="sc-pin-history" style="display:flex;flex-direction:column;gap:6px;margin:0.6rem 0;align-items:center;"></div>
        <div id="sc-pin-display" class="mono" style="text-align:center;font-size:1.6rem;letter-spacing:0.45em;padding:0.5rem;background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.14);border-radius:8px;margin-bottom:0.65rem;">${"_".repeat(len)}</div>
        <div style="display:grid;grid-template-columns:repeat(3,64px);gap:6px;justify-content:center;margin-bottom:0.75rem;">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" class="btn btn-ghost sc-num-btn" data-n="${n}">${n}</button>`).join("")}
          <button type="button" class="btn btn-ghost" id="sc-pin-back">⌫</button>
          <button type="button" class="btn btn-ghost sc-num-btn" data-n="0">0</button>
          <button type="button" class="btn btn-primary" id="sc-code-try">✓</button>
        </div>
        <div class="btn-row" style="justify-content:center;">
          <button class="btn btn-ghost btn-sm" id="sc-cancel-btn">Abbrechen</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const dispEl = overlay.querySelector("#sc-pin-display");
    const histEl = overlay.querySelector("#sc-pin-history");
    const triesEl = overlay.querySelector("#sc-tries");

    const updateDisplay = () => {
      dispEl.textContent = currentGuess.padEnd(len, "_");
    };

    const submitGuess = () => {
      if (currentGuess.length < len) return;
      const guessArr = currentGuess.split("");
      const targetCopy = [...digits];
      const colors = Array(len).fill("#334155");

      // Erst exakte Treffer (Grün)
      for (let i = 0; i < len; i++) {
        if (guessArr[i] === targetCopy[i]) {
          colors[i] = "#16a34a";
          targetCopy[i] = null;
        }
      }
      // Dann enthaltene Ziffern an falscher Position (Gelb)
      for (let i = 0; i < len; i++) {
        if (colors[i] === "#16a34a") continue;
        const idx = targetCopy.indexOf(guessArr[i]);
        if (idx !== -1) {
          colors[i] = "#ca8a04";
          targetCopy[idx] = null;
        }
      }

      history.push({ guessArr, colors });
      histEl.innerHTML = history.map((h) => `
        <div style="display:flex;gap:6px;">
          ${h.guessArr.map((d, i) => `<span class="mono" style="width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;background:${h.colors[i]};color:#fff;font-weight:700;">${d}</span>`).join("")}
        </div>
      `).join("");

      if (currentGuess === digits.join("")) {
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        onSuccess();
        return;
      }

      tries -= 1;
      triesEl.textContent = String(tries);
      currentGuess = "";
      updateDisplay();

      if (tries <= 0) {
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        onFail();
      }
    };

    const onKey = (e) => {
      if (!document.getElementById("skill-modal-overlay")) {
        document.removeEventListener("keydown", onKey);
        return;
      }
      if (/^[0-9]$/.test(e.key) && currentGuess.length < len) {
        currentGuess += e.key;
        updateDisplay();
      } else if (e.key === "Backspace") {
        currentGuess = currentGuess.slice(0, -1);
        updateDisplay();
      } else if (e.key === "Enter") {
        submitGuess();
      }
    };
    document.addEventListener("keydown", onKey);

    overlay.querySelectorAll(".sc-num-btn").forEach((b) => {
      b.addEventListener("click", () => {
        if (currentGuess.length < len) {
          currentGuess += b.dataset.n;
          updateDisplay();
        }
      });
    });
    overlay.querySelector("#sc-pin-back").addEventListener("click", () => {
      currentGuess = currentGuess.slice(0, -1);
      updateDisplay();
    });
    overlay.querySelector("#sc-code-try").addEventListener("click", submitGuess);
    overlay.querySelector("#sc-cancel-btn").addEventListener("click", () => {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    });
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
