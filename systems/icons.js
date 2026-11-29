// Crisp Classic Crime-RPG SVG Icons (statt roher Emojis)

export const SVG_ICONS = {
  weapon: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10h13l3-3h2v4l-2 2H11l-2 5H6l1.5-5H3v-3z"/></svg>`,
  melee: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5zM12 7l5 5"/></svg>`,
  armor: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z"/></svg>`,
  helmet: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 13a8 8 0 0116 0v4H4v-4zm0 2h16"/></svg>`,
  med: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/></svg>`,
  drug: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 3h6v4l4 8a3 3 0 01-2.7 4.3H7.7A3 3 0 015 15l4-8V3z"/></svg>`,
  booster: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>`,
  tool: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 005.4-5.4l-2.5 2.5-2-2 2.5-2.5z"/></svg>`,
  resource: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="12 3 20 8 20 16 12 21 4 16 4 8"/></svg>`,
  crate: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M10 10v4h4v-4"/></svg>`,
  loot: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polygon points="6 3 18 3 22 9 12 21 2 9"/></svg>`,
  gang: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>`,
  user: `<svg class="rpg-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0116 0"/></svg>`
};

export function getRpgIcon(kindOrCat, color = "#cbd5e1") {
  const key = {
    weapons: "weapon",
    primary: "weapon",
    melee: "melee",
    throwable: "weapon",
    armor: "armor",
    body: "armor",
    helmet: "helmet",
    meds: "med",
    med: "med",
    drugs: "drug",
    drug: "drug",
    boosters: "booster",
    booster: "booster",
    happy: "booster",
    tools: "tool",
    tool: "tool",
    loot: "loot",
    crate: "crate",
    resources: "resource",
    resource: "resource",
    intermediate: "resource",
    gang: "gang",
    user: "user"
  }[kindOrCat] || "resource";
  return `<span class="rpg-ico-wrap" style="color:${color}">${SVG_ICONS[key]}</span>`;
}
