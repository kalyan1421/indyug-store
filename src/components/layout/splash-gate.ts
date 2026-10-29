// The splash plays once per browser session, never with reduced motion. This runs inline before the page
// paints (store layout), so the page is already hidden when the splash mounts. If the splash never starts
// (script error, slow chunk), the timeout gives the page back.
export const SPLASH_KEY = "indyug-splash";

export const SPLASH_GATE = `try{if(!sessionStorage.getItem("${SPLASH_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.classList.add("splash-on");window.__splashTimer=setTimeout(function(){h.classList.remove("splash-on")},6000)}}catch(e){}`;
