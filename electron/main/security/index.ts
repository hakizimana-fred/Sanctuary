import { app, protocol, session, type IpcMainInvokeEvent } from "electron";
import fs from "node:fs";
import path from "node:path";
import { isDev } from "../env";

export const APP_SCHEME = "app";
const DEV_ORIGIN = "http://localhost:3000";

export function registerSchemePrivileges(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

export const rendererOrigin = () => (isDev ? DEV_ORIGIN : `${APP_SCHEME}://sanctuary`);

export function isTrustedSender(event: IpcMainInvokeEvent): boolean {
  const url = event.senderFrame?.url ?? "";
  return url.startsWith(rendererOrigin());
}

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".oga": "audio/ogg", ".opus": "audio/ogg", ".wav": "audio/wav", ".flac": "audio/flac", ".m4a": "audio/mp4", ".aac": "audio/aac", ".map": "application/json",
};

const CSP = [
  "default-src 'self'",
  // Next.js static export emits inline bootstrap scripts; dev needs eval for HMR.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' app: blob:",
  "connect-src 'self'" + (isDev ? " ws://localhost:3000" : ""),
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join("; ");

/** Serves generated sermon audio and imported hymn recordings from <userData>/pulpit with HTTP Range support (seeking). */
async function serveMedia(request: Request, url: URL): Promise<Response> {
  const root = path.join(app.getPath("userData"), "pulpit");
  const file = path.normalize(path.join(root, decodeURIComponent(url.pathname.slice("/__media/".length))));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return new Response("Not found", { status: 404 });
  const size = fs.statSync(file).size;
  const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!m) return new Response(new Uint8Array(await fs.promises.readFile(file)), { status: 200, headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes" } });
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end || start >= size) return new Response("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  const fh = await fs.promises.open(file, "r");
  try {
    const buf = Buffer.alloc(end - start + 1);
    await fh.read(buf, 0, buf.length, start);
    return new Response(new Uint8Array(buf), { status: 206, headers: { "Content-Type": type, "Content-Length": String(buf.length), "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes" } });
  } finally { await fh.close(); }
}

/** Serves the Next.js static export from app:// and locks down all other network access. */
export function installProtocolAndNetworkPolicy(outDir: string): void {
  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/__media/")) return serveMedia(request, url);
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    let file = path.normalize(path.join(outDir, rel));
    if (!file.startsWith(outDir + path.sep)) return new Response("Forbidden", { status: 403 });
    if (!fs.existsSync(file) && !path.extname(file) && fs.existsSync(`${file}.html`)) file = `${file}.html`;
    if (!fs.existsSync(file)) return new Response("Not found", { status: 404 });
    const headers = new Headers({
      "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream",
      "Content-Security-Policy": CSP,
    });
    return new Response(new Uint8Array(await fs.promises.readFile(file)), { status: 200, headers });
  });

  const ses = session.defaultSession;
  ses.webRequest.onBeforeRequest((details, cb) => {
    const u = details.url;
    const allowed =
      u.startsWith(`${APP_SCHEME}://`) ||
      u.startsWith("devtools://") ||
      u.startsWith("data:") ||
      u.startsWith("blob:") ||
      (isDev && (u.startsWith(DEV_ORIGIN) || u.startsWith("ws://localhost:3000")));
    cb({ cancel: !allowed });
  });
  if (isDev) {
    ses.webRequest.onHeadersReceived((d, cb) =>
      cb({ responseHeaders: { ...d.responseHeaders, "Content-Security-Policy": [CSP] } }),
    );
  }
  ses.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
}
