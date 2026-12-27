import { loadPyodide } from "./engine-314.0.8/pyodide.mjs";
const me = new URL(import.meta.url), LONG = me.searchParams.has("long"), AT = "/desk/files/", SIZE = 14883630;
let py, FS, handle;
const dirs = () => FS.readdir(AT).filter(x => x[0] !== "." && x !== "example"), of = i => FS.analyzePath(AT + i).exists ? FS.readdir(AT + i).filter(x => x[0] !== ".").map(x => i + "/" + x) : [], every = () => dirs().flatMap(of);
const put = (p, b) => { FS.mkdirTree(AT + p.split("/")[0]); FS.writeFile(AT + p, b) }, sign = p => { const s = FS.stat(AT + p); return [s.ino, s.size, +s.mtime].join() }, wipe = i => { of(i).forEach(p => FS.unlink(AT + p)); FS.rmdir(AT + i) };
const about = i => { try { return JSON.parse(FS.readFile(AT + i + "/file.json", { encoding: "utf8" })) } catch { return {} } };
const near = i => { const f = about(i), up = f.in ? about(f.in) : {}; return [i, f.in, ...f.parts || [], ...up.parts || []].filter(Boolean) };
const kept = { db: null, turn: 0, have: new Map(), away: new Set() }, want = r => { const p = new Promise((y, n) => { r.onsuccess = () => y(r.result); r.onerror = () => n(r.error) }); p.catch(() => {}); return p }, store = (how = "readonly") => kept.db.transaction("files", how).objectStore("files");
async function shelf() {
  try { const r = indexedDB.open("money-investigator", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); kept.db = await want(r); kept.db.onversionchange = () => kept.db.close(); await fresh() } catch { kept.db = null }
}
const over = s => new Promise(y => { s.transaction.oncomplete = s.transaction.onabort = y; s.transaction.commit?.() });
const breath = () => new Promise(y => setTimeout(y));
async function fresh() {
  if (!kept.db) return;
  await breath(); let s = store(); const now = want(s.get("#")); await over(s); if ((await now || 0) === kept.turn) return;
  s = store(); const turn = await want(s.get("#")) || 0, keys = (await want(s.getAllKeys())).filter(k => k !== "#"), small = keys.filter(k => k.endsWith(".json")), w = small.map(k => want(s.get(k))); await over(s); const v = await Promise.all(w);
  dirs().forEach(wipe); kept.have.clear(); kept.away = new Set(keys.filter(k => !k.endsWith(".json"))); small.forEach((k, n) => { put(k, v[n]); kept.have.set(k, sign(k)) }); kept.turn = turn;
}
async function need(ids) {
  const v = [...kept.away].filter(p => ids.includes(p.split("/")[0])); if (!v.length) return;
  const s = store(), w = v.map(p => want(s.get(p))); await over(s); const b = await Promise.all(w); v.forEach((p, n) => { kept.away.delete(p); if (b[n]) { put(p, b[n]); kept.have.set(p, sign(p)) } });
}
async function keep() {
  if (!kept.db) return;
  const now = every(), here = new Set(now), folders = new Set(dirs()), news = now.filter(p => kept.have.get(p) !== sign(p)), gone = [...kept.have.keys()].filter(p => !here.has(p)).concat([...kept.away].filter(p => !folders.has(p.split("/")[0]))); if (!news.length && !gone.length) return;
  const bytes = news.map(p => [p, FS.readFile(AT + p)]); await breath();
  try {
    const s = store("readwrite"), t = s.transaction, end = new Promise((y, n) => { t.oncomplete = y; t.onabort = t.onerror = () => n(t.error) }); end.catch(() => {});
    const turn = (await want(s.get("#")) || 0) + 1; let mine = () => true; if (turn !== kept.turn + 1) { const top = p => p.split("/")[0], had = new Set([...kept.have.keys(), ...kept.away].map(top)), there = new Set((await want(s.getAllKeys())).map(top)); mine = p => there.has(top(p)) || !had.has(top(p)) }
    s.put(turn, "#"); bytes.forEach(([p, b]) => mine(p) && s.put(b, p)); gone.forEach(p => s.delete(p)); t.commit?.(); await end;
    news.forEach(p => kept.have.set(p, sign(p))); gone.forEach(p => { kept.have.delete(p); kept.away.delete(p) }); kept.turn = kept.turn === turn - 1 ? turn : -1;
  } catch { kept.db.close(); kept.db = null }
}
async function start() {
  const real = self.fetch.bind(self), set = await Promise.resolve().then(() => caches.open("money-investigator-" + me.searchParams.get("v"))).catch(() => null), saved = []; let got = 0, told = 0;
  self.fetch = async (...a) => { let r = set && await set.match(a[0]).catch(() => null); if (!r) { r = await real(...a); if (set && r.ok) saved.push(set.put(a[0], r.clone()).catch(() => {})) } if (!r.ok || !r.body) return r;
    return new Response(r.body.pipeThrough(new TransformStream({ transform(b, c) { got += b.length; const now = performance.now(); if (now - told > 60) { told = now; postMessage({ load: Math.min(1, got / SIZE) }) } c.enqueue(b) } })), { status: r.status, headers: r.headers }) };
  const [engine, rules] = await Promise.all([loadPyodide({ indexURL: new URL("engine-314.0.8/", me).href, stdout: () => {}, env: { HOME: "/home/pyodide", PYTHONHASHSEED: "0" } }), fetch(new URL("rules.zip" + me.search.replace(/&long/, ""), me)).then(r => { if (!r.ok) throw Error("rules " + r.status); return r.arrayBuffer() })]);
  postMessage({ load: 1 }); await Promise.all(saved); py = engine; FS = py.FS; FS.mkdirTree("/desk"); py.unpackArchive(new Uint8Array(rules), "zip", { extractDir: "/desk" });
  for (const k of ["fetch", "XMLHttpRequest", "WebSocket", "WebTransport", "EventSource", "importScripts"]) try { Object.defineProperty(self, k, { value: undefined }) } catch {}
  py.runPython(`import sys\nsys.dont_write_bytecode = True\nsys.path.insert(0, "/desk")\nimport desk${LONG ? "\ndesk.ready()" : ""}`); handle = py.runPython("desk.handle"); if (!LONG) { py.runPython("desk.tell")(t => postMessage({ told: JSON.parse(t) })); await shelf() }
}
const DO = {
  async call({ m, p, b }) {
    await fresh(); const [, , what, i] = p.split("?")[0].split("/");
    if (what === "join") await need(JSON.parse(b).ids.flatMap(near)); else if (i && (["look", "start", "ask", "remove"].includes(what) || what === "result" && !FS.analyzePath(AT + i + "/ideas.json").exists)) await need(near(i));
    const r = handle(m, p, b), [code, text] = r.toJs(); r.destroy(); const wait = py.runPython("desk.waiting()"); await keep(); return [{ code, text, wait, kept: !!kept.db }];
  },
  async take({ id }) { await need(near(id)); const v = near(id).flatMap(of).map(p => [p, FS.readFile(AT + p)]); return [v, v.map(x => x[1].buffer)] },
  async give({ id, files, gone, job }) { await fresh(); if (about(id).name === undefined) return [!!kept.db]; await need(near(id)); files.forEach(([p, b]) => put(p, b)); gone.forEach(p => FS.unlink(AT + p)); py.runPython("desk.finish")(id, job); await keep(); return [!!kept.db] },
  async stop({ id, job = '{"step": "stopped"}' }) { py.runPython("desk.finish")(id, job); return [true] },
  async example({ files }) { files.forEach(([p, b]) => put("example/" + p, b)); py.runPython("desk.example()"); return [true] },
  async check({ id, files }) {
    files.forEach(([p, b]) => put(p, b)); const was = new Map(every().map(p => [p, sign(p)])), job = py.runPython("desk.work")(id, t => postMessage({ told: JSON.parse(t) }));
    const now = every(), out = now.filter(p => was.get(p) !== sign(p)).map(p => [p, FS.readFile(AT + p)]); return [{ files: out, gone: [...was.keys()].filter(p => !now.includes(p)), job }, out.map(x => x[1].buffer)];
  },
};
let line = start().then(() => postMessage({ ready: true, kept: !!kept.db }), e => { postMessage({ broken: String(e?.message || e) }); throw e });
onmessage = ({ data: { n, what, ...x } }) => { line = line.then(async () => { try { const [v, move = []] = await DO[what](x); postMessage({ n, v }, move) } catch (e) { postMessage({ n, error: String(e?.message || e) }) } }, e => { postMessage({ n, error: String(e?.message || e) }); throw e }) };
