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
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".map": "application/json",
};

const CSP = [
  "default-src 'self'",
  // Next.js static export emits inline bootstrap scripts; dev needs eval for HMR.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "connect-src 'self'" + (isDev ? " ws://localhost:3000" : ""),
  "object-src 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
  "form-action 'none'",
].join("; ");

/** Serves the Next.js static export from app:// and locks down all other network access. */
export function installProtocolAndNetworkPolicy(outDir: string): void {
  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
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
