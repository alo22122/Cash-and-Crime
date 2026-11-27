// Interactive Skill Minigames & Crash Casino for Cash & Crime

export function startHackMinigame({ container, hasHackKit, onComplete }) {
  let stage = 1;
  const totalStages = 3;
  let pos = 0;
  let dir = 1;
  let speed = hasHackKit ? 1.8 : 2.6;
  let animId = null;
  let finished = false;

  const zoneWidth = hasHackKit ? 26 : 16;
  let zoneStart = 35 + Math.random() * (65 - zoneWidth);

  container.innerHTML = `
    <div class="mg-box">
      <div class="mg-header">
        <span>FIREWALL-BREACH // STUFE <strong id="mg-stage">1</strong>/${totalStages}</span>
        <span class="mg-badge">${hasHackKit ? "HACKING-KIT AKTIV (+Bonus)" : "BASIS-TERMINAL"}</span>
      </div>
      <p class="mg-hint">Drücke <strong>BREACH</strong> (oder Leertaste), wenn der Cursor im grünen Feld ist!</p>
      <div class="mg-track" id="mg-track">
        <div class="mg-zone" id="mg-zone" style="left:${zoneStart}%;width:${zoneWidth}%"></div>
        <div class="mg-cursor" id="mg-cursor" style="left:0%"></div>
      </div>
      <div class="mg-actions">
        <button class="btn btn-primary" id="mg-hit-btn">BREACH [SPACE]</button>
        <button class="btn btn-ghost" id="mg-cancel-btn">Abbrechen</button>
      </div>
    </div>
  `;

  const cursorEl = container.querySelector("#mg-cursor");
  const zoneEl = container.querySelector("#mg-zone");
  const stageEl = container.querySelector("#mg-stage");
  const hitBtn = container.querySelector("#mg-hit-btn");
  const cancelBtn = container.querySelector("#mg-cancel-btn");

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
    animId = requestAnimationFrame(tick);
  }

  function cleanup() {
    finished = true;
    cancelAnimationFrame(animId);
    window.removeEventListener("keydown", onKey);
  }

  function handleHit() {
    if (finished) return;
    const hit = pos >= zoneStart && pos <= zoneStart + zoneWidth;
    if (!hit) {
      cleanup();
      onComplete({ success: false, stage });
      return;
    }
    if (stage >= totalStages) {
      cleanup();
      onComplete({ success: true, stage: totalStages });
      return;
    }
    stage += 1;
    stageEl.textContent = String(stage);
    speed += 0.75;
    zoneStart = 10 + Math.random() * (80 - zoneWidth);
    zoneEl.style.left = `${zoneStart}%`;
  }

  function onKey(e) {
    if (e.code === "Space") {
      e.preventDefault();
      handleHit();
    }
  }

  hitBtn.addEventListener("click", handleHit);
  cancelBtn.addEventListener("click", () => {
    cleanup();
    onComplete({ cancelled: true });
  });
  window.addEventListener("keydown", onKey);
  animId = requestAnimationFrame(tick);
}

export function startSafeMinigame({ container, hasDrill, onComplete }) {
  let pinsLocked = 0;
  const totalPins = 3;
  let angle = 0;
  let animId = null;
  let finished = false;
  let targetAngle = Math.floor(Math.random() * 260) + 40;
  const tolerance = hasDrill ? 34 : 22;
  let speed = hasDrill ? 3.0 : 4.2;

  container.innerHTML = `
    <div class="mg-box">
      <div class="mg-header">
        <span>TRESOR-SCHLOSS // PIN <strong id="safe-pin">1</strong>/${totalPins}</span>
        <span class="mg-badge">${hasDrill ? "TRESOR-BOHRER AKTIV" : "DIETRICH"}</span>
      </div>
      <p class="mg-hint">Stoppe den Zeiger genau im goldenen Sektor!</p>
      <div class="safe-dial-wrap">
        <div class="safe-dial" id="safe-dial">
          <div class="safe-target" id="safe-target"></div>
          <div class="safe-needle" id="safe-needle"></div>
          <div class="safe-center">${pinsLocked}/${totalPins}</div>
        </div>
      </div>
      <div class="mg-actions">
        <button class="btn btn-primary" id="safe-hit-btn">PIN EINRASTEN</button>
        <button class="btn btn-ghost" id="safe-cancel-btn">Abbrechen</button>
      </div>
    </div>
  `;

  const needle = container.querySelector("#safe-needle");
  const target = container.querySelector("#safe-target");
  const center = container.querySelector(".safe-center");
  const pinEl = container.querySelector("#safe-pin");
  const hitBtn = container.querySelector("#safe-hit-btn");
  const cancelBtn = container.querySelector("#safe-cancel-btn");

  function updateTargetVisual() {
    target.style.transform = `rotate(${targetAngle}deg)`;
  }
  updateTargetVisual();

  function tick() {
    if (finished) return;
    angle = (angle + speed) % 360;
    needle.style.transform = `rotate(${angle}deg)`;
    animId = requestAnimationFrame(tick);
  }

  function cleanup() {
    finished = true;
    cancelAnimationFrame(animId);
  }

  hitBtn.addEventListener("click", () => {
    if (finished) return;
    const diff = Math.abs(((angle - targetAngle + 540) % 360) - 180);
    if (diff <= tolerance) {
      pinsLocked += 1;
      center.textContent = `${pinsLocked}/${totalPins}`;
      if (pinsLocked >= totalPins) {
        cleanup();
        onComplete({ success: true });
        return;
      }
      pinEl.textContent = String(pinsLocked + 1);
      speed += 0.9;
      targetAngle = Math.floor(Math.random() * 320) + 20;
      updateTargetVisual();
    } else {
      cleanup();
      onComplete({ success: false });
    }
  });

  cancelBtn.addEventListener("click", () => {
    cleanup();
    onComplete({ cancelled: true });
  });

  animId = requestAnimationFrame(tick);
}

export function runCrashRound({ onTick, onCrash }) {
  // Fair house-edge crash point
  const r = Math.random();
  let crashPoint = 1.0;
  if (r > 0.06) {
    crashPoint = Math.max(1.05, Math.min(25, Number((0.96 / (1 - r)).toFixed(2))));
  }

  let current = 1.0;
  const startedAt = performance.now();
  let stopped = false;

  const timer = setInterval(() => {
    if (stopped) return;
    const elapsedSec = (performance.now() - startedAt) / 1000;
    current = Number(Math.pow(Math.E, 0.28 * elapsedSec).toFixed(2));
    if (current >= crashPoint) {
      stopped = true;
      clearInterval(timer);
      onCrash(crashPoint);
    } else {
      onTick(current);
    }
  }, 50);

  return {
    stop() {
      if (stopped) return null;
      stopped = true;
      clearInterval(timer);
      return current;
    }
  };
}
