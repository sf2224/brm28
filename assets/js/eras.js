// Епохи «Барометра» і їхні кольори з палітри ІМІ. Спільні для сторінки «Барометр крізь роки» й превʼю на головній.
// Червоний і жовтий тут не використовуються: вони зарезервовані для даних про сторони.
export const ERAS = [
  { id: "none", from: 1998, to: 2002, bg: "var(--imi-peach)", ink: "var(--imi-peach-ink)", uk: "Звіти не збереглися онлайн", en: "Reports not preserved online" },
  { id: "wine", from: 2003, to: 2012, bg: "var(--imi-wine)", ink: "#fff", uk: "Звіти розділами, без загальної кількості", en: "Reports by section, no monthly total" },
  { id: "green", from: 2013, to: 2016, bg: "var(--imi-green)", ink: "#fff", uk: "Категорії методології ІМІ", en: "IMI methodology categories" },
  { id: "blue", from: 2017, to: 2021, bg: "var(--imi-blue)", ink: "#fff", uk: "Загальна кількість та інфографіка", en: "Monthly totals and infographics" },
  { id: "violet", from: 2022, to: 2099, bg: "var(--imi-violet)", ink: "#fff", uk: "Війна: злочини Росії окремо", en: "War: crimes by Russia counted separately" }
];
export const eraOf = (y) => ERAS.find((e) => y >= e.from && y <= e.to) || ERAS[0];
