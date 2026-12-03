import http from "node:http";
import { Readable } from "node:stream";
import { handleApiRequest } from "./api";

const DEV_ORIGIN = "http://localhost:3070";

function applyCors(headers: Headers) {
  headers.set("Access-Control-Allow-Origin", DEV_ORIGIN);
  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Range");
  headers.set("Access-Control-Expose-Headers", "Content-Length, Content-Range, Content-Disposition");
}

export async function startDevApiServer(): Promise<{ url: string; close: () => Promise<void> }> {
  const server = http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      const h = new Headers();
      applyCors(h);
      res.writeHead(204, Object.fromEntries(h.entries()));
      res.end();
      return;
    }

    try {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      const targetUrl = `http://127.0.0.1:${port}${req.url || "/"}`;

      const reqHeaders = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (typeof v === "string") reqHeaders.set(k, v);
        else if (Array.isArray(v)) reqHeaders.set(k, v.join(", "));
      }

      const hasBody = req.method !== "GET" && req.method !== "HEAD";
      const chunks: Buffer[] = [];
      if (hasBody) {
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
      }

      const webReq = new Request(targetUrl, {
        method: req.method,
        headers: reqHeaders,
        body: hasBody && chunks.length > 0 ? Buffer.concat(chunks) : undefined,
      });

      const webRes = await handleApiRequest(webReq);
      const outHeaders = new Headers(webRes.headers);
      applyCors(outHeaders);

      res.writeHead(webRes.status, Object.fromEntries(outHeaders.entries()));
      if (webRes.body) {
        Readable.fromWeb(webRes.body as never).pipe(res);
      } else {
        res.end();
      }
    } catch (err) {
      const h = new Headers({ "Content-Type": "application/json" });
      applyCors(h);
      res.writeHead(500, Object.fromEntries(h.entries()));
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : "Erreur interne du serveur API local.",
        })
      );
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
