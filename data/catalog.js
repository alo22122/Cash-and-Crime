// Zentrale Datenbasis für Cash & Crime (Full Torn-Scale)

export const RESOURCES = {
  iron: { id: "iron", name: "Eisen", unit: "kg", basePrice: 18, source: "Schrottplatz" },
  copper: { id: "copper", name: "Kupfer", unit: "kg", basePrice: 26, source: "Schrottplatz" },
  coal: { id: "coal", name: "Kohle", unit: "kg", basePrice: 14, source: "Mine" },
  oil: { id: "oil", name: "Öl", unit: "L", basePrice: 32, source: "Hafen" },
  silicon: { id: "silicon", name: "Silizium", unit: "kg", basePrice: 45, source: "Mine" },
  chemicals: { id: "chemicals", name: "Chemikalien", unit: "L", basePrice: 52, source: "Labor" },
  plants: { id: "plants", name: "Pflanzen", unit: "g", basePrice: 22, source: "Gewächshaus" },
  kevlar: { id: "kevlar", name: "Kevlar-Faser", unit: "m²", basePrice: 85, source: "Hafen" },
  gunpowder: { id: "gunpowder", name: "Schwarzpulver", unit: "kg", basePrice: 60, source: "Labor" },
  lithium: { id: "lithium", name: "Lithium", unit: "kg", basePrice: 95, source: "Mine" },
  gold: { id: "gold", name: "Gold", unit: "g", basePrice: 140, source: "Mine" },
  wood: { id: "wood", name: "Holz", unit: "kg", basePrice: 12, source: "Schrottplatz" }
};

export const INTERMEDIATES = {
  steelPlates: {
    id: "steelPlates",
    name: "Stahlplatten",
    desc: "Basis für Waffen, Tresor-Bohrer & Fahrzeug-Panzerung",
    recipe: { iron: 4, coal: 2 },
    basePrice: 140
  },
  microchips: {
    id: "microchips",
    name: "Mikrochips",
    desc: "Nötig für Hacking-Kits, Security & Mining-Rigs",
    recipe: { silicon: 3, copper: 2, gold: 1 },
    basePrice: 360
  },
  explosives: {
    id: "explosives",
    name: "Sprengstoff",
    desc: "Nötig für große Heists, C4 & Sabotage",
    recipe: { chemicals: 3, gunpowder: 3, oil: 1 },
    basePrice: 410
  },
  synthetics: {
    id: "synthetics",
    name: "Synthetik",
    desc: "Basis für Rüstungen, Reifen & Medizin",
    recipe: { oil: 3, chemicals: 2 },
    basePrice: 240
  },
  ammoCasings: {
    id: "ammoCasings",
    name: "Munitionshülsen",
    desc: "Basis für Standard-, Hollow-Point- & AP-Munition",
    recipe: { copper: 3, gunpowder: 1 },
    basePrice: 165
  }
};

export const SUPPLIERS = {
  scrapyard: { id: "scrapyard", name: "Schrottplatz-Crew", cost: 2800, produces: { iron: 3, copper: 2, wood: 3 } },
  mine: { id: "mine", name: "Untertage-Schacht", cost: 6500, produces: { coal: 4, silicon: 2, lithium: 1 } },
  lab: { id: "lab", name: "Hinterhof-Labor", cost: 8200, produces: { chemicals: 3, gunpowder: 2 } },
  greenhouse: { id: "greenhouse", name: "Hydro-Gewächshaus", cost: 4200, produces: { plants: 5 } },
  dock: { id: "dock", name: "Hafen-Container", cost: 11500, produces: { oil: 3, kevlar: 2, gold: 1 } }
};

export const TOOLS = {
  lockpick: { id: "lockpick", name: "Dietrich-Set", cost: 180, recipe: { iron: 2 }, desc: "Für Einbrüche & Fahrzeuge", consumable: false },
  skimmer: { id: "skimmer", name: "Karten-Skimmer", cost: 340, recipe: { silicon: 1, copper: 2 }, desc: "Für Kreditkarten-Betrug", consumable: true },
  glassCutter: { id: "glassCutter", name: "Glasschneider", cost: 420, recipe: { steelPlates: 1, silicon: 1 }, desc: "Für Juwelier & Kunstgalerie", consumable: false },
  jammer: { id: "jammer", name: "Funk-Jammer", cost: 580, recipe: { microchips: 1, lithium: 1 }, desc: "Blockt Alarmanlagen", consumable: false },
  keylogger: { id: "keylogger", name: "Keylogger-Stick", cost: 520, recipe: { microchips: 1 }, desc: "Für Phishing & Erpressung", consumable: true },
  hackKit: { id: "hackKit", name: "Hacking-Kit", cost: 650, recipe: { microchips: 1, copper: 2 }, desc: "Für Cybercrime & Krypto-Heists", consumable: false },
  drill: { id: "drill", name: "Tresor-Bohrer", cost: 900, recipe: { steelPlates: 2, lithium: 1 }, desc: "Für Tresore & Bank-Heists", consumable: false },
  thermite: { id: "thermite", name: "Thermit-Lanzer", cost: 1250, recipe: { iron: 4, gunpowder: 2, chemicals: 2 }, desc: "Schmilzt Panzertüren", consumable: true },
  getawayCar: { id: "getawayCar", name: "Fluchtauto", cost: 2400, recipe: { steelPlates: 3, synthetics: 2 }, desc: "Nötig für organisierte Heists", consumable: false },
  explosivePack: { id: "explosivePack", name: "Sprengsatz", cost: 1400, recipe: { explosives: 2, microchips: 1 }, desc: "Für Sabotage & Groß-Heists", consumable: true }
};

export const WEAPON_MODS = {
  silencer: { id: "silencer", name: "Schalldämpfer", cost: 1800, dmgBonus: 6, accBonus: 5 },
  redDot: { id: "redDot", name: "Rotpunktvisier", cost: 2400, dmgBonus: 4, accBonus: 12 },
  extMag: { id: "extMag", name: "Erweitertes Magazin", cost: 2100, dmgBonus: 10, accBonus: 0 }
};

export const WEAPON_RARITIES = [
  { id: "normal", name: "Normal", mult: 1.0, color: "#94a3b8" },
  { id: "rare", name: "Selten", mult: 1.15, color: "#38bdf8" },
  { id: "epic", name: "Episch", mult: 1.32, color: "#a855f7" },
  { id: "legendary", name: "Legendär", mult: 1.55, color: "#f5c451" }
];

export const CITY_STOCKS = {
  NEON: { id: "NEON", name: "Neon-Tech AG", price: 140, dividend: 120 },
  CYBR: { id: "CYBR", name: "Cyber-Bank", price: 220, dividend: 190 },
  DRUG: { id: "DRUG", name: "Pharma-Corp", price: 180, dividend: 150 },
  OILS: { id: "OILS", name: "Oil-Syndicate", price: 260, dividend: 240 }
};

export const LOOT_ITEMS = {
  stolenWatch: { id: "stolenWatch", name: "Luxus-Uhr", value: 420, meltGold: 2 },
  jewelry: { id: "jewelry", name: "Juwelen-Set", value: 1150, meltGold: 5 },
  artPiece: { id: "artPiece", name: "Gemälde", value: 2600, meltGold: 0 },
  goldBar: { id: "goldBar", name: "Goldbarren", value: 4800, meltGold: 25 },
  dataStick: { id: "dataStick", name: "Verschlüsselter Datenstick", value: 1850, meltGold: 0 },
  bearerBonds: { id: "bearerBonds", name: "Inhaberschuldverschreibung", value: 6500, meltGold: 0 }
};

export const MINING_RIGS = {
  usbMiner: { id: "usbMiner", name: "USB-ASIC Miner", cost: 1200, recipe: { microchips: 2, copper: 2 }, coinsPerTick: 0.4, powerCost: 45 },
  gpuRig: { id: "gpuRig", name: "6× GPU Mining-Rig", cost: 5800, recipe: { microchips: 6, steelPlates: 2, lithium: 2 }, coinsPerTick: 2.2, powerCost: 210 },
  asicFarm: { id: "asicFarm", name: "Industrie-ASIC-Rack", cost: 22000, recipe: { microchips: 18, steelPlates: 6, lithium: 6 }, coinsPerTick: 9.5, powerCost: 820 }
};

// Arsenal (für Phase 2 Combat vorbereitet)
export const WEAPONS_PRIMARY = {
  pistol: { id: "pistol", name: "9mm Pistole", cost: 1400, dmg: 18, acc: 72, ammoType: "standard" },
  revolver: { id: "revolver", name: "Magnum Revolver", cost: 2800, dmg: 26, acc: 68, ammoType: "standard" },
  uzi: { id: "uzi", name: "Uzi SMG", cost: 5200, dmg: 32, acc: 64, ammoType: "hollow" },
  shotgun: { id: "shotgun", name: "Pump-Shotgun", cost: 7400, dmg: 44, acc: 60, ammoType: "hollow" },
  ak47: { id: "ak47", name: "AK-47 Sturmgewehr", cost: 14500, dmg: 56, acc: 74, ammoType: "ap" },
  sniper: { id: "sniper", name: "Scharfschützengewehr", cost: 48000, dmg: 78, acc: 86, ammoType: "ap" },
  minigun: { id: "minigun", name: "Vulcan Minigun", cost: 2500000, dmg: 118, acc: 78, ammoType: "ap" },
  railgun: { id: "railgun", name: "Neon-Railgun (Endgame)", cost: 10000000, dmg: 168, acc: 94, ammoType: "ap" }
};

export const WEAPONS_MELEE = {
  knuckles: { id: "knuckles", name: "Schlagring", cost: 250, dmg: 8, acc: 82 },
  knife: { id: "knife", name: "Klappmesser", cost: 550, dmg: 12, acc: 80 },
  bat: { id: "bat", name: "Baseballschläger", cost: 900, dmg: 16, acc: 76 },
  machete: { id: "machete", name: "Machete", cost: 2100, dmg: 24, acc: 74 },
  taser: { id: "taser", name: "Taser", cost: 3200, dmg: 20, acc: 90 },
  katana: { id: "katana", name: "Katana", cost: 6800, dmg: 36, acc: 82 },
  chainsaw: { id: "chainsaw", name: "Kettensäge", cost: 12000, dmg: 48, acc: 66 },
  plasmaBlade: { id: "plasmaBlade", name: "Plasma-Klinge", cost: 1200000, dmg: 88, acc: 88 }
};

export const WEAPONS_THROWABLE = {
  flashbang: { id: "flashbang", name: "Blendgranate", cost: 450, dmg: 10, effect: "stun" },
  smoke: { id: "smoke", name: "Rauchgranate", cost: 350, dmg: 4, effect: "evade" },
  molotov: { id: "molotov", name: "Molotow-Cocktail", cost: 650, dmg: 26, effect: "burn" },
  frag: { id: "frag", name: "Splittergranate", cost: 1400, dmg: 42, effect: "burst" },
  c4: { id: "c4", name: "C4-Ladung", cost: 18000, dmg: 78, effect: "breach" }
};

export const ARMOR_BODY = {
  leather: { id: "leather", name: "Lederjacke", cost: 600, def: 8 },
  lightKevlar: { id: "lightKevlar", name: "Leichte Kevlar", cost: 2400, def: 18 },
  tacticalVest: { id: "tacticalVest", name: "Taktische Weste", cost: 6500, def: 30 },
  heavyVest: { id: "heavyVest", name: "Schwere Einsatzweste", cost: 25000, def: 46 },
  juggernaut: { id: "juggernaut", name: "Juggernaut-Anzug", cost: 180000, def: 68 },
  exoSuit: { id: "exoSuit", name: "Cyber-Exo-Anzug", cost: 3200000, def: 96 }
};

export const ARMOR_HELMET = {
  moto: { id: "moto", name: "Motorradhelm", cost: 400, def: 5 },
  steel: { id: "steel", name: "Stahlhelm", cost: 1800, def: 12 },
  ballistic: { id: "ballistic", name: "Ballistischer Helm", cost: 5200, def: 22 },
  nvg: { id: "nvg", name: "Nachtsicht-Taktikhelm", cost: 24000, def: 34 },
  titanHelmet: { id: "titanHelmet", name: "Titan-Kampfhelm", cost: 1800000, def: 56 }
};

export const AMMO_TYPES = {
  standard: { id: "standard", name: "Standard-Munition", cost: 40, dmgMult: 1.0 },
  hollow: { id: "hollow", name: "Hollow-Point", cost: 95, dmgMult: 1.25 },
  ap: { id: "ap", name: "Armor-Piercing", cost: 160, dmgMult: 1.45 }
};

export const MEDS = {
  bandage: { id: "bandage", name: "Bandagen", cost: 120, heal: 20, reduceSec: 15 },
  painkiller: { id: "painkiller", name: "Schmerzmittel", cost: 280, heal: 35, reduceSec: 30 },
  firstAid: { id: "firstAid", name: "First-Aid-Kit", cost: 650, heal: 65, reduceSec: 60 },
  morphine: { id: "morphine", name: "Morphium", cost: 1400, heal: 100, reduceSec: 120 },
  rehab: { id: "rehab", name: "Rehab-Serum", cost: 2200, heal: 25, reduceSec: 20, addictionReduce: 40 }
};

export const HAPPY_ITEMS = {
  candyBox: { id: "candyBox", name: "Schoko-Box", cost: 800, happy: 150, desc: "+150 Happy für Gym-Training" },
  energyBar: { id: "energyBar", name: "Luxus-Protein-Riegel", cost: 2200, happy: 350, desc: "+350 Happy für Gym-Training" },
  champagne: { id: "champagne", name: "VIP-Champagner", cost: 12000, happy: 800, desc: "+800 Happy (Happy-Jump!)" },
  eroticDvd: { id: "eroticDvd", name: "Sammler-DVD-Box", cost: 35000, happy: 1600, desc: "+1.600 Happy (Mega Happy-Jump!)" }
};

export const DRUGS = {
  weed: { id: "weed", name: "Gras", cost: 180, gymBoost: 1.15, happyGain: 120, addiction: 4, odChance: 0.01 },
  speed: { id: "speed", name: "Speed", cost: 520, gymBoost: 1.35, happyGain: 250, addiction: 10, odChance: 0.04 },
  coke: { id: "coke", name: "Koks", cost: 1250, gymBoost: 1.6, happyGain: 450, addiction: 16, odChance: 0.07 },
  xanax: { id: "xanax", name: "Xanax", cost: 2400, gymBoost: 2.0, happyGain: 700, addiction: 22, odChance: 0.14 },
  ecstasy: { id: "ecstasy", name: "Ecstasy", cost: 900, gymBoost: 1.45, happyGain: 900, addiction: 12, odChance: 0.05 }
};

export const COUNTRIES = {
  mexico: { id: "mexico", name: "Mexiko", flightCost: 450, customsRisk: 0.14, specialty: "weed" },
  colombia: { id: "colombia", name: "Kolumbien", flightCost: 780, customsRisk: 0.22, specialty: "coke" },
  switzerland: { id: "switzerland", name: "Schweiz", flightCost: 520, customsRisk: 0.08, specialty: "goldBar" },
  japan: { id: "japan", name: "Japan", flightCost: 1100, customsRisk: 0.12, specialty: "microchips" },
  dubai: { id: "dubai", name: "Dubai", flightCost: 1350, customsRisk: 0.16, specialty: "jewelry" },
  cayman: { id: "cayman", name: "Cayman Islands", flightCost: 950, customsRisk: 0.10, specialty: "bearerBonds" }
};
