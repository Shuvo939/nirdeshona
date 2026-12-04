export const THEME_KEY = "nd-theme";

/**
 * Inline script for <head>: sets `dark` on <html> before first paint, so a dark-mode
 * reader never sees a white flash. Stored choice wins; otherwise the OS preference.
 * Lives outside the "use client" theme module: a client module's exports reach server
 * components only as references, which rendered the function's error text instead of this.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;
