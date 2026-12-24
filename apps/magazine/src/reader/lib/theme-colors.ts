export const SURFACE_COLORS = {
  demo: {
    darkBg: '#1c201f',
    darkInk: '#e2e1da',
  },
  personal: {
    lightBg: '#ffffff',
    lightInk: '#131d32',
    lightMuted: '#56647a',
    lightAccent: '#1959d1',
    lightRule: '#e0e6ef',
    darkBg: '#101722',
    darkInk: '#e6edf9',
    darkMuted: '#a9b8cf',
    darkAccent: '#91baff',
    darkRule: '#303c50',
  },
} as const;

export const THEME_PREPAINT_SCRIPT =
  "(function(){try{var t=localStorage.getItem('ol:theme');if(t==='light'||t==='dark'||t==='auto')document.documentElement.dataset.theme=t;}catch(e){}})();";

export const SHELF_THEME_CSS = (() => {
  const p = SURFACE_COLORS.personal;
  return [
    `:root{--paper:${p.lightBg};--ink:${p.lightInk};--accent:${p.lightAccent};--rule:${p.lightRule}}`,
    `.skip-link{position:absolute;left:-9999px;top:.75rem;z-index:100;padding:.65rem 1.1rem;min-height:44px;background:${p.lightInk};color:${p.lightBg};text-decoration:none;font-weight:600}`,
    `.skip-link:focus{left:1rem}`,
    `html[data-theme='dark']{--paper:${p.darkBg};--ink:${p.darkInk};--accent:${p.darkAccent};--rule:${p.darkRule}}`,
    `html[data-theme='dark'] body{background:${p.darkBg};color:${p.darkInk};color-scheme:dark}`,
    `html[data-theme='dark'] small{color:${p.darkMuted}}`,
    `html[data-theme='dark'] a,html[data-theme='dark'] summary{color:${p.darkAccent}}`,
    `html[data-theme='dark'] .skip-link{background:${p.darkInk};color:${p.darkBg}}`,
    `@media(prefers-color-scheme:dark){html:not([data-theme='light']){--paper:${p.darkBg};--ink:${p.darkInk};--accent:${p.darkAccent};--rule:${p.darkRule}}html:not([data-theme='light']) body{background:${p.darkBg};color:${p.darkInk};color-scheme:dark}html:not([data-theme='light']) small{color:${p.darkMuted}}html:not([data-theme='light']) a,html:not([data-theme='light']) summary{color:${p.darkAccent}}html:not([data-theme='light']) .skip-link{background:${p.darkInk};color:${p.darkBg}}}`,
  ].join('\n  ');
})();
