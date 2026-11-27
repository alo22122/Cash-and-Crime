import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

let mode = "demo";
let currentUid = null;
let currentLobby = null;

// Firebase SDK handles (loaded dynamically only if configured)
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fs = null; // firestore module functions

// Demo state in memory + localStorage
const DEMO_STORAGE_KEY = "cash_and_crime_demo_v1";
let demoState = {
  lobbyCode: "KLA7",
  players: {},
  market: [],
  events: []
};

let listeners = {
  onPlayers: () => {},
  onMarket: () => {},
  onEvents: () => {}
};

let unsubscribers = [];
let demoBotInterval = null;

function generateId(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getMode() {
  return mode;
}

export function getUid() {
  return currentUid;
}

let authMod = null;

export async function initService() {
  if (isFirebaseConfigured()) {
    try {
      const appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
      authMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
      fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");

      fbApp = appMod.initializeApp(firebaseConfig);
      fbAuth = authMod.getAuth(fbApp);
      fbDb = fs.getFirestore(fbApp);
      mode = "firebase";
      const restoredUid = await new Promise((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) { settled = true; resolve(fbAuth.currentUser?.uid || null); }
        }, 1500);
        const unsub = authMod.onAuthStateChanged(fbAuth, (user) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            unsub();
            resolve(user?.uid || null);
          }
        });
      });
      currentUid = restoredUid;
      return { mode, uid: currentUid };
    } catch (err) {
      console.warn("Firebase Init fehlgeschlagen, wechsle in Demo-Modus:", err);
    }
  }

  mode = "demo";
  let savedUid = localStorage.getItem("cc_demo_uid");
  if (!savedUid) {
    savedUid = generateId("player");
    localStorage.setItem("cc_demo_uid", savedUid);
  }
  currentUid = savedUid;
  loadDemoState();
  return { mode, uid: currentUid };
}

export async function registerWithPassword(email, password) {
  if (mode === "firebase") {
    const cred = await authMod.createUserWithEmailAndPassword(fbAuth, email, password);
    currentUid = cred.user.uid;
    return currentUid;
  }
  // Demo mode
  currentUid = `demo_${email.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
  localStorage.setItem("cc_demo_uid", currentUid);
  return currentUid;
}

export async function loginWithPassword(email, password) {
  if (mode === "firebase") {
    const cred = await authMod.signInWithEmailAndPassword(fbAuth, email, password);
    currentUid = cred.user.uid;
    return currentUid;
  }
  // Demo mode
  currentUid = `demo_${email.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
  localStorage.setItem("cc_demo_uid", currentUid);
  return currentUid;
}

export async function logoutUser() {
  unsubscribers.forEach((u) => u());
  unsubscribers = [];
  if (mode === "firebase" && fbAuth) {
    await authMod.signOut(fbAuth);
  }
  currentUid = null;
}

function loadDemoState() {
  const raw = localStorage.getItem(DEMO_STORAGE_KEY);
  if (raw) {
    try {
      demoState = JSON.parse(raw);
      return;
    } catch {
      // ignore corrupted storage
    }
  }
  seedDemoClassmates("KLA7");
}

function saveDemoState() {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
}

function seedDemoClassmates(lobbyCode) {
  const bots = [
    {
      uid: "bot_lena",
      name: "Lena (Tech)",
      role: "hacker",
      cash: 2400,
      bank: 6500,
      dirtyCash: 1200,
      security: 2,
      heat: 18,
      stockPrice: 128,
      totalEarned: 11200,
      isBot: true,
      inventory: { hackKit: 3, drill: 0, securityModule: 1, getawayCar: 0 },
      properties: { laundromat: 1, club: 0, tower: 0 },
      sharesOwned: { bot_lena: 60 },
      sharesIssued: 100,
      bounty: 0,
      sabotagedUntil: 0
    },
    {
      uid: "bot_tim",
      name: "Tim (Werkstatt)",
      role: "engineer",
      cash: 1800,
      bank: 8200,
      dirtyCash: 400,
      security: 3,
      heat: 8,
      stockPrice: 142,
      totalEarned: 14500,
      isBot: true,
      inventory: { hackKit: 0, drill: 4, securityModule: 3, getawayCar: 0 },
      properties: { laundromat: 0, club: 1, tower: 0 },
      sharesOwned: { bot_tim: 55 },
      sharesIssued: 100,
      bounty: 500,
      sabotagedUntil: 0
    },
    {
      uid: "bot_sara",
      name: "Sara (Finanz)",
      role: "financier",
      cash: 3100,
      bank: 14500,
      dirtyCash: 2500,
      security: 2,
      heat: 12,
      stockPrice: 175,
      totalEarned: 21000,
      isBot: true,
      inventory: { hackKit: 1, drill: 1, securityModule: 2, getawayCar: 0 },
      properties: { laundromat: 2, club: 1, tower: 0 },
      sharesOwned: { bot_sara: 70 },
      sharesIssued: 100,
      bounty: 0,
      sabotagedUntil: 0
    },
    {
      uid: "bot_jonas",
      name: "Jonas (Schmuggler)",
      role: "smuggler",
      cash: 4200,
      bank: 3200,
      dirtyCash: 3800,
      security: 1,
      heat: 35,
      stockPrice: 112,
      totalEarned: 9800,
      isBot: true,
      inventory: { hackKit: 1, drill: 0, securityModule: 0, getawayCar: 3 },
      properties: { laundromat: 0, club: 0, tower: 0 },
      sharesOwned: { bot_jonas: 80 },
      sharesIssued: 100,
      bounty: 1200,
      sabotagedUntil: 0
    }
  ];

  demoState = {
    lobbyCode,
    players: {},
    market: [
      {
        id: "mkt_1",
        sellerUid: "bot_lena",
        sellerName: "Lena (Tech)",
        itemKey: "hackKit",
        quantity: 2,
        unitPrice: 950,
        createdAt: Date.now() - 120000
      },
      {
        id: "mkt_2",
        sellerUid: "bot_tim",
        sellerName: "Tim (Werkstatt)",
        itemKey: "drill",
        quantity: 3,
        unitPrice: 1100,
        createdAt: Date.now() - 90000
      },
      {
        id: "mkt_3",
        sellerUid: "bot_tim",
        sellerName: "Tim (Werkstatt)",
        itemKey: "securityModule",
        quantity: 2,
        unitPrice: 1400,
        createdAt: Date.now() - 60000
      },
      {
        id: "mkt_4",
        sellerUid: "bot_jonas",
        sellerName: "Jonas (Schmuggler)",
        itemKey: "getawayCar",
        quantity: 2,
        unitPrice: 1800,
        createdAt: Date.now() - 30000
      }
    ],
    events: [
      {
        id: "evt_init",
        text: "Klassen-Lobby gestartet! Startkapital: 0 €. Baue dein Imperium auf.",
        type: "info",
        createdAt: Date.now() - 150000
      },
      {
        id: "evt_2",
        text: "Sara (Finanz) hat eine Wäscherei eröffnet und wäscht Schwarzgeld für 12% Gebühr.",
        type: "economy",
        createdAt: Date.now() - 45000
      }
    ]
  };

  for (const b of bots) {
    demoState.players[b.uid] = b;
  }
  saveDemoState();
}

export function resetDemoState() {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  seedDemoClassmates(currentLobby || "KLA7");
  emitDemoUpdates();
}

function emitDemoUpdates() {
  listeners.onPlayers({ ...demoState.players });
  listeners.onMarket([...demoState.market]);
  listeners.onEvents([...demoState.events].sort((a, b) => b.createdAt - a.createdAt).slice(0, 25));
}

function startDemoBots() {
  if (demoBotInterval) clearInterval(demoBotInterval);
  demoBotInterval = setInterval(() => {
    const botIds = Object.keys(demoState.players).filter((id) => demoState.players[id].isBot);
    if (botIds.length === 0) return;

    const pick = demoState.players[botIds[Math.floor(Math.random() * botIds.length)]];
    if (!pick) return;

    // Bots earn small income, update stock price, occasionally list items
    const delta = Math.floor(Math.random() * 600) - 120;
    pick.bank = Math.max(0, pick.bank + Math.max(0, delta));
    pick.totalEarned += Math.max(0, delta);
    const stockDrift = Math.floor(Math.random() * 11) - 4;
    pick.stockPrice = Math.max(25, pick.stockPrice + stockDrift);

    // Restock market if low
    if (demoState.market.length < 4 && Math.random() < 0.45) {
      const roleItems = {
        hacker: { itemKey: "hackKit", price: 950 },
        engineer: { itemKey: "drill", price: 1100 },
        financier: { itemKey: "securityModule", price: 1350 },
        smuggler: { itemKey: "getawayCar", price: 1750 }
      };
      const spec = roleItems[pick.role] || roleItems.hacker;
      demoState.market.push({
        id: generateId("mkt"),
        sellerUid: pick.uid,
        sellerName: pick.name,
        itemKey: spec.itemKey,
        quantity: 1 + Math.floor(Math.random() * 2),
        unitPrice: spec.price + Math.floor(Math.random() * 200) - 100,
        createdAt: Date.now()
      });
    }

    saveDemoState();
    emitDemoUpdates();
  }, 6000);
}

export async function joinLobby({ lobbyCode, playerName, role, callbacks }) {
  currentLobby = lobbyCode.toUpperCase().trim();
  listeners.onPlayers = callbacks.onPlayers || (() => {});
  listeners.onMarket = callbacks.onMarket || (() => {});
  listeners.onEvents = callbacks.onEvents || (() => {});

  unsubscribers.forEach((u) => u());
  unsubscribers = [];

  const defaultPlayer = {
    uid: currentUid,
    name: playerName,
    role,
    cash: 0,
    bank: 0,
    dirtyCash: 0,
    security: 1,
    heat: 0,
    stockPrice: 100,
    totalEarned: 0,
    isBot: false,
    inventory: { hackKit: 0, drill: 0, securityModule: 0, getawayCar: 0 },
    properties: { laundromat: 0, club: 0, tower: 0 },
    sharesOwned: { [currentUid]: 60 },
    sharesIssued: 100,
    bounty: 0,
    sabotagedUntil: 0,
    joinedAt: Date.now()
  };

  if (mode === "firebase") {
    const lobbyRef = fs.doc(fbDb, "lobbies", currentLobby);
    const lobbySnap = await fs.getDoc(lobbyRef);
    if (!lobbySnap.exists()) {
      await fs.setDoc(lobbyRef, {
        code: currentLobby,
        createdAt: Date.now(),
        status: "active"
      });
    }

    const playerRef = fs.doc(fbDb, "lobbies", currentLobby, "players", currentUid);
    const playerSnap = await fs.getDoc(playerRef);
    if (!playerSnap.exists()) {
      await fs.setDoc(playerRef, defaultPlayer);
      await addEvent(`${playerName} ist der Lobby ${currentLobby} beigetreten (Start bei 0 €).`, "info");
    } else {
      await fs.updateDoc(playerRef, { name: playerName, role });
    }

    const unsubPlayers = fs.onSnapshot(
      fs.collection(fbDb, "lobbies", currentLobby, "players"),
      (snap) => {
        const map = {};
        snap.forEach((d) => {
          map[d.id] = d.data();
        });
        listeners.onPlayers(map);
      }
    );

    const unsubMarket = fs.onSnapshot(
      fs.collection(fbDb, "lobbies", currentLobby, "market"),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        listeners.onMarket(list.sort((a, b) => b.createdAt - a.createdAt));
      }
    );

    const unsubEvents = fs.onSnapshot(
      fs.query(
        fs.collection(fbDb, "lobbies", currentLobby, "events"),
        fs.orderBy("createdAt", "desc"),
        fs.limit(25)
      ),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        listeners.onEvents(list);
      }
    );

    unsubscribers.push(unsubPlayers, unsubMarket, unsubEvents);
    return;
  }

  // Demo mode
  if (demoState.lobbyCode !== currentLobby) {
    seedDemoClassmates(currentLobby);
  }
  if (!demoState.players[currentUid]) {
    demoState.players[currentUid] = defaultPlayer;
    demoState.events.push({
      id: generateId("evt"),
      text: `${playerName} ist der Lobby ${currentLobby} beigetreten (Start bei 0 €).`,
      type: "info",
      createdAt: Date.now()
    });
  } else {
    demoState.players[currentUid].name = playerName;
    demoState.players[currentUid].role = role;
  }
  saveDemoState();
  emitDemoUpdates();
  startDemoBots();
}

export async function updatePlayer(uid, partialData) {
  if (mode === "firebase") {
    const ref = fs.doc(fbDb, "lobbies", currentLobby, "players", uid);
    await fs.updateDoc(ref, partialData);
    return;
  }
  if (demoState.players[uid]) {
    demoState.players[uid] = { ...demoState.players[uid], ...partialData };
    saveDemoState();
    emitDemoUpdates();
  }
}

export async function addEvent(text, type = "info") {
  const evt = { text, type, createdAt: Date.now() };
  if (mode === "firebase") {
    await fs.addDoc(fs.collection(fbDb, "lobbies", currentLobby, "events"), evt);
    return;
  }
  demoState.events.push({ id: generateId("evt"), ...evt });
  if (demoState.events.length > 50) {
    demoState.events = demoState.events.slice(-40);
  }
  saveDemoState();
  emitDemoUpdates();
}

export async function createMarketListing({ sellerUid, sellerName, itemKey, quantity, unitPrice }) {
  const listing = {
    sellerUid,
    sellerName,
    itemKey,
    quantity,
    unitPrice,
    createdAt: Date.now()
  };

  if (mode === "firebase") {
    await fs.addDoc(fs.collection(fbDb, "lobbies", currentLobby, "market"), listing);
    return;
  }

  demoState.market.unshift({ id: generateId("mkt"), ...listing });
  saveDemoState();
  emitDemoUpdates();
}

export async function removeMarketListing(listingId) {
  if (mode === "firebase") {
    await fs.deleteDoc(fs.doc(fbDb, "lobbies", currentLobby, "market", listingId));
    return;
  }
  demoState.market = demoState.market.filter((m) => m.id !== listingId);
  saveDemoState();
  emitDemoUpdates();
}
