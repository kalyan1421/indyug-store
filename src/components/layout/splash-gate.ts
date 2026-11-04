// The splash plays once per browser session, only when the visit starts on the home page (/ or /te), never with
// reduced motion. Shoppers landing on an oil, area or blog page from search see the page at once: the splash hides
// the page for about 3 s, which would count against Largest Contentful Paint. This runs inline before the page
// paints (store layout), so the page is already hidden when the splash mounts. If the splash never starts
// (script error, slow chunk), the timeout gives the page back.
export const SPLASH_KEY = "indyug-splash";

export const SPLASH_GATE = `try{if(/^\\/(te\\/?)?$/.test(location.pathname)&&!sessionStorage.getItem("${SPLASH_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.classList.add("splash-on");window.__splashTimer=setTimeout(function(){h.classList.remove("splash-on")},6000)}}catch(e){}`;
