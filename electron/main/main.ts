import { app, BrowserWindow } from "electron";
import path from "node:path";
import { closeDatabase, openDatabase } from "./database";
import { registerIpc } from "./ipc";
import { maybeAutoStart, registerAiRpc, shutdownAi } from "./ai-runtime";
import { installRpc } from "./rpc";
import { seedCurriculum } from "./services/curriculum";
import { registerAcademyRpc } from "./services/academy";
import { registerLibraryRpc } from "./services/library";
import { registerNotesRpc } from "./services/notes";
import { registerPrayerRpc } from "./services/prayer";
import { registerSanctumRpc } from "./services/sanctum";
import { registerScriptureRpc } from "./services/scripture";
import { seedBundledContent, seedLibrary, seedReferenceData } from "./services/seed";
import { registerVaultRpc } from "./services/vault";
import { registerPulpitRpc, stopTts } from "./services/pulpit";
import { registerUnseenRpc } from "./services/unseen";
import { importBibleFile } from "./services/scripture";
import { importCourse } from "./services/academy";
import { importFile as importLibraryFile } from "./services/library";
import { rpc } from "./rpc";
import fs from "node:fs";
import { z } from "zod";
import { installMenu } from "./menu";
import { installProtocolAndNetworkPolicy, registerSchemePrivileges } from "./security";
import { createMainWindow } from "./window-manager";
import { ensureAutostartDefault } from "./autostart";

// Chromium aborts the whole app if the GPU process cannot start (seen on some Linux drivers). The UI is light
// enough for software rendering, so it is the safe default; set SANCTUARY_GPU=1 to opt in to GPU acceleration.
if (process.env.SANCTUARY_GPU !== "1") app.disableHardwareAcceleration();

registerSchemePrivileges();

if (!app.requestSingleInstanceLock()) app.quit();

app.on("second-instance", () => {
  const [w] = BrowserWindow.getAllWindows();
  if (w) {
    if (w.isMinimized()) w.restore();
    w.focus();
  }
});

app.whenReady().then(() => {
  openDatabase();
  seedCurriculum();
  seedBundledContent();
  registerIpc();
  installRpc();
  registerVaultRpc(); registerAiRpc(); registerScriptureRpc(); registerAcademyRpc(); registerSanctumRpc(); registerPrayerRpc(); registerLibraryRpc(); registerNotesRpc(); registerPulpitRpc(); registerUnseenRpc();
  void maybeAutoStart();
  if (process.env.SANCTUARY_E2E === "1") {
    // Test-only: lets automated checks load fixtures without a native file dialog. Never registered in normal runs.
    rpc("e2e.importBible", z.object({ path: z.string() }), ({ path: p }) => importBibleFile(p));
    rpc("e2e.importLibrary", z.object({ path: z.string() }), ({ path: p }) => importLibraryFile(p, "Theological books"));
    rpc("e2e.importCourse", z.object({ path: z.string() }), ({ path: p }) => importCourse(fs.readFileSync(p, "utf8")));
  }
  installProtocolAndNetworkPolicy(path.resolve(__dirname, "../../out"));
  ensureAutostartDefault();
  installMenu();
  createMainWindow();
  void seedReferenceData().then(() => seedLibrary());
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("will-quit", () => { stopTts(); shutdownAi(); closeDatabase(); });
