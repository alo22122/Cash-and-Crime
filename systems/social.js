// Social: Klassen-Chat, Privates Nachrichten-Postfach (PM Inbox), 1-zu-1 P2P-Handel (Trade) & Bank-/P2P-Kredite
import { BOOSTERS } from "./npc-shop.js";

export function renderSocialView({
  container,
  me,
  players,
  events,
  onSendChat,
  onSendPM,
  onSendMoney,
  onSendTradeOffer,
  onAcceptTrade,
  onDeclineTrade,
  onTakeBankLoan,
  onRepayBankLoan
}) {
  const others = Object.values(players || {}).filter((p) => p.uid !== me.uid);
  const pms = me.pms || [];
  const incomingTrades = me.incomingTrades || [];
  const loan = me.bankLoan || 0;

  container.innerHTML = `
    <div class="card">
      <h4>💬 Klassen-Chat &amp; Unterwelt-Feed</h4>
      <div class="btn-row" style="margin-bottom:0.6rem;">
        <input id="chat-input" type="text" placeholder="Nachricht an die Lobby..." style="flex:1;" />
        <button class="btn btn-primary btn-sm" id="btn-send-chat">Senden</button>
      </div>
      <div class="list-grid" style="max-height:180px;overflow:auto;">
        ${(events || []).slice(0, 12).map((e) => `<div class="list-item"><span>${e.text || e.msg || ""}</span></div>`).join("")}
      </div>
    </div>

    <div class="card">
      <h4>✉️ Privates Nachrichten-Postfach (PM Inbox)</h4>
      <div class="btn-row" style="margin-bottom:0.6rem;">
        <select id="pm-target">${others.map((p) => `<option value="${p.uid}">${p.name}</option>`).join("")}</select>
        <input id="pm-text" type="text" placeholder="Geheime Nachricht..." style="flex:1;" />
        <button class="btn btn-gold btn-sm" id="btn-send-pm" ${others.length === 0 ? "disabled" : ""}>PM senden</button>
      </div>
      <div class="list-grid" style="max-height:140px;overflow:auto;">
        ${pms.length === 0 ? `<p class="subtitle">Keine privaten Nachrichten.</p>` : pms.slice(0, 10).map((m) => `<div class="list-item"><span>📩 <strong>${m.from}:</strong> ${m.text}</span></div>`).join("")}
      </div>
    </div>

    <div class="card">
      <h4>🤝 1-zu-1 Tauschverträge (P2P Trade) &amp; Geld senden</h4>
      ${incomingTrades.length > 0 ? `
        <div class="list-grid" style="margin-bottom:0.75rem;">
          ${incomingTrades.map((t, idx) => `
            <div class="list-item" style="border-left:3px solid #f5c451;">
              <span>📦 Angebot von <strong>${t.fromName}</strong>: ${t.cash} € + ${t.boosterId ? `1× ${BOOSTERS[t.boosterId]?.name}` : "kein Item"} (gegen ${t.askCash} €)</span>
              <div class="btn-row">
                <button class="btn btn-primary btn-sm btn-accept-trade" data-idx="${idx}">Annehmen</button>
                <button class="btn btn-danger btn-sm btn-decline-trade" data-idx="${idx}">Ablehnen</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <div class="btn-row" style="margin-bottom:0.6rem;">
        <select id="trade-target">${others.map((p) => `<option value="${p.uid}">${p.name}</option>`).join("")}</select>
        <input id="trade-give-cash" type="number" min="0" value="500" placeholder="Du bietest €" style="width:110px;" />
        <select id="trade-give-booster">
          <option value="">Kein Booster</option>
          ${Object.values(BOOSTERS).map((b) => `<option value="${b.id}">${b.name} (${me.boosters?.[b.id] || 0}×)</option>`).join("")}
        </select>
        <input id="trade-ask-cash" type="number" min="0" value="0" placeholder="Du forderst €" style="width:110px;" />
        <button class="btn btn-primary btn-sm" id="btn-send-trade" ${others.length === 0 ? "disabled" : ""}>Trade-Angebot senden</button>
      </div>
      <div class="list-grid">
        ${others.map((p) => `
          <div class="list-item">
            <div><strong>${p.name}</strong></div>
            <button class="btn btn-ghost btn-sm btn-send-cash" data-uid="${p.uid}">500 € direkt senden</button>
          </div>
        `).join("")}
      </div>
    </div>

    <div class="card">
      <h4>💳 Bank-Kredit (Sofort-Darlehen mit +15% Zinsen)</h4>
      <p class="subtitle">Offener Kredit: <strong>${loan.toLocaleString("de-DE")} €</strong></p>
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" id="btn-take-loan" ${loan > 0 ? "disabled" : ""}>5.000 € Kredit aufnehmen (Rückzahlung: 5.750 €)</button>
        <button class="btn btn-gold btn-sm" id="btn-repay-loan" ${loan <= 0 ? "disabled" : ""}>Kredit zurückzahlen (${loan.toLocaleString("de-DE")} €)</button>
      </div>
    </div>
  `;

  const sendChat = () => {
    const inp = container.querySelector("#chat-input");
    const txt = inp?.value?.trim();
    if (txt) { onSendChat(txt); inp.value = ""; }
  };
  container.querySelector("#btn-send-chat")?.addEventListener("click", sendChat);
  container.querySelector("#chat-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); sendChat(); }
  });

  const sendPm = () => {
    const uid = container.querySelector("#pm-target")?.value;
    const inp = container.querySelector("#pm-text");
    const txt = inp?.value?.trim();
    if (uid && txt) { onSendPM(uid, txt); inp.value = ""; }
  };
  container.querySelector("#btn-send-pm")?.addEventListener("click", sendPm);
  container.querySelector("#pm-text")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); sendPm(); }
  });

  container.querySelector("#btn-send-trade")?.addEventListener("click", () => {
    const uid = container.querySelector("#trade-target")?.value;
    const giveCash = Math.max(0, Number(container.querySelector("#trade-give-cash")?.value || 0));
    const boosterId = container.querySelector("#trade-give-booster")?.value || "";
    const askCash = Math.max(0, Number(container.querySelector("#trade-ask-cash")?.value || 0));
    if (uid) onSendTradeOffer(uid, giveCash, boosterId, askCash);
  });

  container.querySelectorAll(".btn-accept-trade").forEach((b) => b.addEventListener("click", () => onAcceptTrade(Number(b.dataset.idx))));
  container.querySelectorAll(".btn-decline-trade").forEach((b) => b.addEventListener("click", () => onDeclineTrade(Number(b.dataset.idx))));
  container.querySelectorAll(".btn-send-cash").forEach((b) => b.addEventListener("click", () => onSendMoney(b.dataset.uid, 500)));
  container.querySelector("#btn-take-loan")?.addEventListener("click", () => onTakeBankLoan(5000));
  container.querySelector("#btn-repay-loan")?.addEventListener("click", () => onRepayBankLoan());
}
