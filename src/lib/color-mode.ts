/** localStorage key holding "light" or "dark". Defaults to dark mode to match the Makina Video stage wireframe. */
export const COLOR_MODE_KEY = "mk-theme";

/**
 * Runs in <head> before first paint so dark mode never flashes light.
 */
export const COLOR_MODE_SCRIPT = `(function(){try{var r=document.documentElement;var t=null;try{t=localStorage.getItem("${COLOR_MODE_KEY}")}catch(e){}var dark=t?t==="dark":true;r.classList.toggle("dark",dark)}catch(e){}})()`;
