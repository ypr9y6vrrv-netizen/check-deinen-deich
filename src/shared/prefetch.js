// Vorgeladene Rohdaten im Worker (Kartenkacheln und Höhenbilder der Navi-Route). Blobs werden nur als Verweis herübergereicht.
const store = new Map();
export const putPrefetch = (items) => { for (const [k, b] of items) store.set(k, b); };
export const clearPrefetch = () => store.clear();
export const getPrefetch = (k) => store.get(k);   // undefined: nicht vorgeladen · null: diese Kachel gibt es nicht
