// Proxy per il sync del Comune (cfks-dolina.org).
// Dal 4/12/2026 il portale della Regione FVG non risponde più ai server fuori dall'Europa
// (GitHub Actions gira negli USA). Questa funzione, chiamata con l'header "x-region: eu-central-1",
// gira a Francoforte e inoltra la richiesta SOLO ai siti del Comune/Regione elencati sotto.
const CONSENTITI = new Set([
  "backoffice2-comuni.regione.fvg.it",
  "www.comune.san-dorligo-della-valle.ts.it",
]);

Deno.serve(async (req: Request) => {
  const dest = new URL(req.url).searchParams.get("url");
  let target: URL;
  try {
    target = new URL(dest ?? "");
  } catch {
    return new Response("parametro url mancante o non valido", { status: 400 });
  }
  if (target.protocol !== "https:" || !CONSENTITI.has(target.hostname)) {
    return new Response("destinazione non consentita", { status: 403 });
  }
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (cfks-dolina.org; sincronizzazione notizie)",
  };
  const ct = req.headers.get("content-type");
  if (ct) headers["Content-Type"] = ct;
  const body = req.method === "POST" ? await req.arrayBuffer() : undefined;
  try {
    const r = await fetch(target, { method: req.method === "POST" ? "POST" : "GET", headers, body });
    return new Response(r.body, {
      status: r.status,
      headers: { "Content-Type": r.headers.get("content-type") ?? "application/octet-stream" },
    });
  } catch (e) {
    return new Response("errore verso la fonte: " + String(e), { status: 502 });
  }
});
