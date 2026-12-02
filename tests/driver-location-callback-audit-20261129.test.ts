import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(import.meta.url);
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-gps-callback-"));
after(() => fs.rm(temp, { recursive: true, force: true }));
await fs.writeFile(
  path.join(temp, "native.ts"),
  `import{createHash}from'node:crypto';const state=()=>globalThis.gpsCallbackAudit;export const AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY='device-only';export const getItemAsync=async k=>state().storage[k]??null;export const setItemAsync=async(k,v)=>{state().storage[k]=v;};export const deleteItemAsync=async k=>{delete state().storage[k];};export const defineTask=(name,fn)=>{state().callback=fn;};export const isAvailableAsync=async()=>state().available;export const hasStartedLocationUpdatesAsync=async()=>state().started;export const stopLocationUpdatesAsync=async()=>{state().started=false;};export const requestForegroundPermissionsAsync=async()=>({status:state().foreground});export const requestBackgroundPermissionsAsync=async()=>({status:state().background});export const startLocationUpdatesAsync=async()=>{state().started=true;};export const watchPositionAsync=async(_,fn)=>{state().foregroundCallback=fn;state().foregroundStarted=true;return{remove(){state().foregroundStarted=false;}};};export const getCurrentPositionAsync=async()=>{throw Error('Synthetic initial GPS unavailable');};export const Accuracy={Balanced:3};export const CryptoDigestAlgorithm={SHA256:'sha256'};export const digestStringAsync=async(_,s)=>createHash('sha256').update(s).digest('hex');export const prepareBackgroundFieldQueue=async()=>{};export const captureFieldEvent=async(...args)=>{state().events.push(args);};`,
);
const saved = (globalThis as any).gpsCallbackAudit;
(globalThis as any).gpsCallbackAudit = {
  storage: {},
  events: [],
  available: true,
  started: false,
  foreground: "granted",
  background: "granted",
};
await build({
  entryPoints: ["apps/mobile/driver-location.ts"],
  outfile: path.join(temp, "callback.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  plugins: [
    {
      name: "synthetic-native-adapter",
      setup(b) {
        b.onResolve(
          {
            filter:
              /^(expo-task-manager|expo-location|expo-secure-store|expo-crypto|\.\/field-queue)$/,
          },
          () => ({ path: path.join(temp, "native.ts") }),
        );
      },
    },
  ],
});
const GPS = req(path.join(temp, "callback.cjs"));
after(() => {
  (globalThis as any).gpsCallbackAudit = saved;
});
test("DTRACK29-CALLBACK: actual background callback preserves observation time, has no API token, rejects expired/revoked capture, supports foreground fallback and respects denied permissions", async () => {
  const s = (globalThis as any).gpsCallbackAudit;
  const now = Date.now();
  const trip = {
    id: "synthetic-trip",
    driver_id: "synthetic-driver",
    started_at: new Date(now - 60000).toISOString(),
    location_consent: true,
    nextSequence: 1,
  };
  await GPS.startDriverLocation("synthetic-driver", trip);
  assert(s.started);
  const lease = JSON.parse(s.storage["easygas.driverGps.lease"]);
  assert(!Object.keys(lease).some((k) => /token|password|secret/i.test(k)));
  const point = {
    timestamp: Date.now(),
    coords: { latitude: 6.45, longitude: 3.4, accuracy: 12 },
  };
  await s.callback({ data: { locations: [point] } });
  assert.equal(s.events.length, 1);
  assert.equal(s.events[0][6], new Date(point.timestamp).toISOString());
  assert.deepEqual(s.events[0][4], { lat: 6.45, lng: 3.4, accuracy: 12 });
  await GPS.stopDriverLocation();
  await s.callback({ data: { locations: [{ ...point, timestamp: now }] } });
  assert.equal(s.events.length, 1);
  assert(!s.started);
  s.storage["easygas.driverGps.lease"] = JSON.stringify({
    ...lease,
    expiresAt: Date.now() - 1,
  });
  await s.callback({ data: { locations: [point] } });
  assert.equal(s.events.length, 1);
  assert(!s.storage["easygas.driverGps.lease"]);
  s.background = "denied";
  const fallback = await GPS.startDriverLocation("synthetic-driver", trip);
  assert.equal(fallback.mode, "foreground");
  assert(s.foregroundStarted);
  assert(!s.started);
  await s.foregroundCallback({ ...point, timestamp: Date.now() });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(s.events.length, 2);
  await GPS.stopDriverLocation();
  assert(!s.foregroundStarted);
  s.background = "granted";
  s.available = false;
  assert.equal(
    (await GPS.startDriverLocation("synthetic-driver", trip)).mode,
    "foreground",
  );
  await GPS.stopDriverLocation();
  s.foreground = "denied";
  await assert.rejects(
    () => GPS.startDriverLocation("synthetic-driver", trip),
    /Location permission was not granted/,
  );
  s.foreground = "granted";
  await assert.rejects(
    () => GPS.startDriverLocation("wrong-driver", trip),
    /current consented driver trip/,
  );
});
