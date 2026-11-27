// Alle 50 Verbrechen in 9 Kategorien für Cash & Crime

export const CRIME_CATEGORIES = [
  { id: "street", name: "1. Straßen- & Taschendiebstahl" },
  { id: "fraud", name: "2. Ladendiebstahl & Betrug" },
  { id: "burglary", name: "3. Einbruch" },
  { id: "autotheft", name: "4. Autodiebstahl" },
  { id: "cyber", name: "5. Cybercrime & Hacking" },
  { id: "smuggling", name: "6. Drogen & Schmuggel" },
  { id: "sabotage", name: "7. Brandstiftung & Sabotage" },
  { id: "extortion", name: "8. Erpressung & Entführung" },
  { id: "heist", name: "9. Organisierte Heists" }
];

export const CRIMES = [
  // 1. Straßen- & Taschendiebstahl (6)
  { id: "coin_machine", cat: "street", name: "Münzautomat knacken", minCash: 15, maxCash: 45, xp: 6, heat: 3, jailChance: 0.06, jailSec: 60, tool: null, loot: null },
  { id: "pickpocket", cat: "street", name: "Taschendiebstahl", minCash: 30, maxCash: 85, xp: 9, heat: 4, jailChance: 0.08, jailSec: 60, tool: null, loot: null },
  { id: "steal_bike", cat: "street", name: "Fahrrad klauen", minCash: 70, maxCash: 160, xp: 14, heat: 5, jailChance: 0.10, jailSec: 70, tool: null, loot: null },
  { id: "snatch_phone", cat: "street", name: "Handy entreißen", minCash: 120, maxCash: 280, xp: 18, heat: 7, jailChance: 0.12, jailSec: 75, tool: null, loot: null },
  { id: "mug_tourist", cat: "street", name: "Touristen abziehen", minCash: 200, maxCash: 450, xp: 24, heat: 9, jailChance: 0.15, jailSec: 85, tool: null, loot: "stolenWatch" },
  { id: "steal_vip_watch", cat: "street", name: "VIP-Uhr stehlen", minCash: 450, maxCash: 950, xp: 35, heat: 12, jailChance: 0.18, jailSec: 95, tool: null, loot: "stolenWatch" },

  // 2. Ladendiebstahl & Betrug (6)
  { id: "kiosk_theft", cat: "fraud", name: "Kiosk-Diebstahl", minCash: 60, maxCash: 140, xp: 12, heat: 5, jailChance: 0.09, jailSec: 65, tool: null, loot: null },
  { id: "electronics_store", cat: "fraud", name: "Elektronikmarkt", minCash: 250, maxCash: 600, xp: 26, heat: 9, jailChance: 0.14, jailSec: 80, tool: null, loot: "dataStick" },
  { id: "card_skimming", cat: "fraud", name: "Kreditkarten-Skimming", minCash: 400, maxCash: 950, xp: 34, heat: 11, jailChance: 0.16, jailSec: 90, tool: "skimmer", loot: null },
  { id: "counterfeit", cat: "fraud", name: "Falschgeld drucken", minCash: 650, maxCash: 1450, xp: 44, heat: 14, jailChance: 0.19, jailSec: 105, tool: null, loot: null },
  { id: "insurance_fraud", cat: "fraud", name: "Versicherungsbetrug", minCash: 950, maxCash: 2100, xp: 52, heat: 15, jailChance: 0.21, jailSec: 115, tool: null, loot: null },
  { id: "tax_evasion", cat: "fraud", name: "Steuerhinterziehung", minCash: 1500, maxCash: 3400, xp: 68, heat: 16, jailChance: 0.22, jailSec: 125, tool: null, loot: "bearerBonds" },

  // 3. Einbruch (6)
  { id: "garden_shed", cat: "burglary", name: "Gartenhaus", minCash: 90, maxCash: 220, xp: 16, heat: 6, jailChance: 0.11, jailSec: 70, tool: null, loot: null },
  { id: "apartment", cat: "burglary", name: "Wohnung", minCash: 320, maxCash: 750, xp: 28, heat: 10, jailChance: 0.15, jailSec: 85, tool: "lockpick", loot: "stolenWatch" },
  { id: "warehouse", cat: "burglary", name: "Lagerhalle", minCash: 600, maxCash: 1400, xp: 40, heat: 12, jailChance: 0.18, jailSec: 95, tool: "lockpick", loot: null },
  { id: "jeweler", cat: "burglary", name: "Juwelier", minCash: 1200, maxCash: 2800, xp: 60, heat: 16, jailChance: 0.22, jailSec: 115, tool: "glassCutter", loot: "jewelry" },
  { id: "art_gallery", cat: "burglary", name: "Kunstgalerie", minCash: 2000, maxCash: 4200, xp: 78, heat: 18, jailChance: 0.24, jailSec: 130, tool: "jammer", loot: "artPiece" },
  { id: "luxury_villa", cat: "burglary", name: "Luxus-Villa", minCash: 3200, maxCash: 6800, xp: 98, heat: 21, jailChance: 0.27, jailSec: 145, tool: "drill", loot: "jewelry" },

  // 4. Autodiebstahl (5)
  { id: "steal_scooter", cat: "autotheft", name: "Roller klauen", minCash: 140, maxCash: 320, xp: 18, heat: 7, jailChance: 0.12, jailSec: 70, tool: null, loot: null },
  { id: "steal_compact", cat: "autotheft", name: "Kleinwagen", minCash: 420, maxCash: 980, xp: 34, heat: 11, jailChance: 0.16, jailSec: 90, tool: "lockpick", loot: null },
  { id: "steal_sports", cat: "autotheft", name: "Sportwagen", minCash: 1300, maxCash: 2900, xp: 62, heat: 16, jailChance: 0.22, jailSec: 115, tool: "hackKit", loot: null },
  { id: "armored_van", cat: "autotheft", name: "Gepanzerter Transporter", minCash: 2600, maxCash: 5600, xp: 90, heat: 22, jailChance: 0.27, jailSec: 140, tool: "explosivePack", loot: "goldBar" },
  { id: "luxury_yacht", cat: "autotheft", name: "Luxus-Yacht", minCash: 4800, maxCash: 10500, xp: 130, heat: 26, jailChance: 0.30, jailSec: 160, tool: "hackKit", loot: "artPiece" },

  // 5. Cybercrime & Hacking (6)
  { id: "hijack_wifi", cat: "cyber", name: "WLAN kapern", minCash: 110, maxCash: 260, xp: 18, heat: 5, jailChance: 0.08, jailSec: 65, tool: null, loot: null },
  { id: "phishing", cat: "cyber", name: "Phishing-Kampagne", minCash: 380, maxCash: 890, xp: 32, heat: 9, jailChance: 0.13, jailSec: 85, tool: "keylogger", loot: "dataStick" },
  { id: "hack_shop_db", cat: "cyber", name: "Shop-Datenbank hacken", minCash: 900, maxCash: 2100, xp: 54, heat: 13, jailChance: 0.18, jailSec: 105, tool: "hackKit", loot: "dataStick" },
  { id: "ransomware", cat: "cyber", name: "Ransomware-Angriff", minCash: 1900, maxCash: 4200, xp: 82, heat: 17, jailChance: 0.22, jailSec: 125, tool: "hackKit", loot: "dataStick" },
  { id: "bank_server_breach", cat: "cyber", name: "Bank-Server-Breach", minCash: 3800, maxCash: 8200, xp: 120, heat: 22, jailChance: 0.26, jailSec: 150, tool: "hackKit", loot: "bearerBonds" },
  { id: "crypto_exchange_hack", cat: "cyber", name: "Krypto-Börsen-Hack", minCash: 7500, maxCash: 16000, xp: 175, heat: 28, jailChance: 0.31, jailSec: 170, tool: "hackKit", loot: "dataStick" },

  // 6. Drogen & Schmuggel (5)
  { id: "courier_run", cat: "smuggling", name: "Kurierfahrt", minCash: 280, maxCash: 650, xp: 26, heat: 9, jailChance: 0.14, jailSec: 80, tool: null, loot: null },
  { id: "lab_raid", cat: "smuggling", name: "Labor-Überfall", minCash: 950, maxCash: 2200, xp: 55, heat: 15, jailChance: 0.20, jailSec: 110, tool: null, loot: null },
  { id: "port_container", cat: "smuggling", name: "Hafen-Container aufbrechen", minCash: 1800, maxCash: 4100, xp: 80, heat: 18, jailChance: 0.23, jailSec: 125, tool: "drill", loot: "goldBar" },
  { id: "border_smuggle", cat: "smuggling", name: "Grenzschmuggel", minCash: 3200, maxCash: 7000, xp: 110, heat: 22, jailChance: 0.26, jailSec: 145, tool: "getawayCar", loot: null },
  { id: "cartel_convoy", cat: "smuggling", name: "Kartell-Konvoi überfallen", minCash: 6200, maxCash: 13500, xp: 160, heat: 27, jailChance: 0.30, jailSec: 165, tool: "explosivePack", loot: "goldBar" },

  // 7. Brandstiftung & Sabotage (5)
  { id: "burn_shop", cat: "sabotage", name: "Laden anzünden", minCash: 450, maxCash: 1050, xp: 36, heat: 13, jailChance: 0.17, jailSec: 95, tool: null, loot: null },
  { id: "sabotage_serverfarm", cat: "sabotage", name: "Serverfarm sabotieren", minCash: 1400, maxCash: 3100, xp: 66, heat: 17, jailChance: 0.22, jailSec: 120, tool: "hackKit", loot: "dataStick" },
  { id: "blow_factory", cat: "sabotage", name: "Fabrik sprengen", minCash: 2900, maxCash: 6400, xp: 105, heat: 23, jailChance: 0.27, jailSec: 145, tool: "explosivePack", loot: null },
  { id: "destroy_warehouse", cat: "sabotage", name: "Konkurrenz-Lager zerstören", minCash: 4500, maxCash: 9500, xp: 135, heat: 25, jailChance: 0.28, jailSec: 155, tool: "explosivePack", loot: "jewelry" },
  { id: "sabotage_refinery", cat: "sabotage", name: "Öl-Raffinerie sabotieren", minCash: 7800, maxCash: 16500, xp: 185, heat: 30, jailChance: 0.32, jailSec: 175, tool: "explosivePack", loot: "bearerBonds" },

  // 8. Erpressung & Entführung (5)
  { id: "protection_racket", cat: "extortion", name: "Schutzgeld eintreiben", minCash: 550, maxCash: 1250, xp: 40, heat: 13, jailChance: 0.16, jailSec: 95, tool: null, loot: null },
  { id: "blackmail_manager", cat: "extortion", name: "Manager erpressen", minCash: 1600, maxCash: 3600, xp: 72, heat: 17, jailChance: 0.21, jailSec: 120, tool: "hackKit", loot: "dataStick" },
  { id: "compromise_politician", cat: "extortion", name: "Politiker kompromittieren", minCash: 3400, maxCash: 7200, xp: 112, heat: 22, jailChance: 0.25, jailSec: 145, tool: "hackKit", loot: "bearerBonds" },
  { id: "vip_kidnapping", cat: "extortion", name: "VIP-Entführung", minCash: 6500, maxCash: 14000, xp: 165, heat: 28, jailChance: 0.30, jailSec: 165, tool: "getawayCar", loot: "stolenWatch" },
  { id: "bribe_judge", cat: "extortion", name: "Richter bestechen/erpressen", minCash: 9500, maxCash: 20000, xp: 210, heat: 30, jailChance: 0.32, jailSec: 180, tool: "bearerBonds", loot: "bearerBonds" },

  // 9. Organisierte Heists (6)
  { id: "cash_transporter", cat: "heist", name: "Geldtransporter", minCash: 4200, maxCash: 9200, xp: 130, heat: 24, jailChance: 0.26, jailSec: 140, tool: "getawayCar", loot: "goldBar" },
  { id: "private_bank", cat: "heist", name: "Privatbank", minCash: 7500, maxCash: 16500, xp: 185, heat: 28, jailChance: 0.29, jailSec: 160, tool: "drill", loot: "goldBar" },
  { id: "casino_vault", cat: "heist", name: "Casino-Tresor", minCash: 12000, maxCash: 26000, xp: 240, heat: 32, jailChance: 0.32, jailSec: 170, tool: "hackKit", loot: "jewelry" },
  { id: "gold_train", cat: "heist", name: "Gold-Zug", minCash: 18000, maxCash: 38000, xp: 300, heat: 35, jailChance: 0.34, jailSec: 175, tool: "explosivePack", loot: "goldBar" },
  { id: "central_bank", cat: "heist", name: "Zentralbank", minCash: 28000, maxCash: 60000, xp: 400, heat: 40, jailChance: 0.37, jailSec: 180, tool: "thermite", loot: "bearerBonds" },
  { id: "state_reserve", cat: "heist", name: "Staatsreserve", minCash: 45000, maxCash: 95000, xp: 550, heat: 45, jailChance: 0.40, jailSec: 180, tool: "getawayCar", loot: "goldBar" }
];
