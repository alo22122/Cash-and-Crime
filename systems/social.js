// Phase 4: Social (Live-Chat, Privatnachrichten, Auktionshaus / P2P-Handel)
export function renderSocialView({ container, me, players, events, onSendChat, onSendMoney }) {
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);

  container.innerHTML = `
    <div class="card">
      <h4>💬 Klassen-Chat & Unterwelt-Feed</h4>
      <div class="btn-row" style="margin-bottom:0.6rem;">
        <input id="chat-input" type="text" placeholder="Nachricht an die Lobby..." style="flex:1;" />
        <button class="btn btn-primary btn-sm" id="btn-send-chat">Senden</button>
      </div>
      <div class="list-grid" style="max-height:220px;overflow:auto;">
        ${(events || []).slice(0, 15).map((e) => `<div class="list-item"><span>${e.text || e.msg || ""}</span></div>`).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🤝 1-zu-1 Geld-Transfer / Verträge</h4>
      <div class="list-grid">
        ${others.map((p) => `
          <div class="list-item">
            <div><strong>${p.name}</strong></div>
            <button class="btn btn-ghost btn-sm btn-send-cash" data-uid="${p.uid}">500 € senden</button>
          </div>
        `).join("")}
        ${others.length === 0 ? `<p class="subtitle">Keine anderen Spieler online.</p>` : ""}
      </div>
    </div>
  `;

  container.querySelector("#btn-send-chat")?.addEventListener("click", () => {
    const inp = container.querySelector("#chat-input");
    const txt = inp?.value?.trim();
    if (txt) {
      onSendChat(txt);
      inp.value = "";
    }
  });

  container.querySelectorAll(".btn-send-cash").forEach((b) => {
    b.addEventListener("click", () => onSendMoney(b.dataset.uid, 500));
  });
}
