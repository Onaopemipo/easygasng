// Older installed binaries do not contain this new native module. Keep their existing driver UI usable.
const TaskManager: typeof import("expo-task-manager") | null = (() => {
  try {
    return require("expo-task-manager");
  } catch {
    return null;
  }
})();
import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import { digestStringAsync, CryptoDigestAlgorithm } from "expo-crypto";
import { captureFieldEvent, prepareBackgroundFieldQueue } from "./field-queue";
import {
  authorisedOfflineFix,
  locationLeaseMs,
  type LocationLease,
} from "../../packages/business-rules/src/offline-location";
export const driverLocationTask = "easygas-consented-driver-gps-v1";
const leaseKey = "easygas.driverGps.lease";
const errorKey = "easygas.driverGps.error";
let captureGeneration = 0;
let captureDisabled = false;
let foregroundWatch: Location.LocationSubscription | null = null;
type DriverLease = LocationLease & { mode?: "foreground" | "background" };
async function recordLocation(
  lease: LocationLease,
  fix: Location.LocationObject,
  generation?: number,
) {
  if (captureDisabled) return;
  const current = (await driverLocationState()).lease;
  if (
    !current ||
    current.userId !== lease.userId ||
    current.tripId !== lease.tripId ||
    (generation !== undefined && generation !== captureGeneration)
  )
    return;
  if (!authorisedOfflineFix(current, fix, Date.now())) {
    if (current.expiresAt <= Date.now()) await stopDriverLocation();
    return;
  }
  const hash = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    `${lease.userId}:${lease.tripId}:${fix.timestamp}`,
  );
  const operationKey = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  const latest = (await driverLocationState()).lease;
  if (
    captureDisabled ||
    !latest ||
    latest.userId !== lease.userId ||
    latest.tripId !== lease.tripId ||
    (generation !== undefined && generation !== captureGeneration)
  )
    return;
  await captureFieldEvent(
    lease.userId,
    lease.tripId,
    latest.nextSequence,
    "gps",
    {
      lat: fix.coords.latitude,
      lng: fix.coords.longitude,
      accuracy: fix.coords.accuracy,
    },
    operationKey,
    new Date(fix.timestamp).toISOString(),
  );
}
async function captureFailed() {
  await SecureStore.setItemAsync(
    errorKey,
    "Location recording stopped. Check permission, GPS reception and storage, then enable it again. Queued points are retained.",
    options,
  );
  await stopDriverLocation();
}
const options = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};
export async function driverLocationState(): Promise<{
  lease: DriverLease | null;
  error: string | null;
}> {
  const raw = await SecureStore.getItemAsync(leaseKey);
  const saved: DriverLease | null = raw ? JSON.parse(raw) : null;
  if (saved?.mode === "foreground" && !foregroundWatch)
    return {
      lease: null,
      error:
        "Location stopped after the app restarted. Enable it again for this work trip.",
    };
  return {
    lease: saved,
    error: await SecureStore.getItemAsync(errorKey),
  };
}
export async function stopDriverLocation() {
  captureGeneration++;
  captureDisabled = true;
  foregroundWatch?.remove();
  foregroundWatch = null;
  // Stop callbacks even if secure storage cannot remove the local lease.
  try {
    await SecureStore.deleteItemAsync(leaseKey);
  } finally {
    if (
      TaskManager &&
      (await TaskManager.isAvailableAsync()) &&
      (await Location.hasStartedLocationUpdatesAsync(driverLocationTask))
    )
      await Location.stopLocationUpdatesAsync(driverLocationTask);
  }
}

TaskManager?.defineTask<{ locations: Location.LocationObject[] }>(
  driverLocationTask,
  async ({ data, error }) => {
    try {
      if (error)
        throw new Error(
          "The phone could not provide background location. Open trip tracking to review.",
        );
      const { lease } = await driverLocationState();
      if (!lease || lease.expiresAt <= Date.now()) {
        await stopDriverLocation();
        return;
      }
      const generation = captureGeneration;
      for (const fix of [...(data?.locations ?? [])].sort(
        (a, b) => a.timestamp - b.timestamp,
      )) {
        await recordLocation(lease, fix, generation);
      }
    } catch {
      await SecureStore.setItemAsync(
        errorKey,
        "GPS capture stopped or needs review. Queued records were preserved. Open trip tracking to check permissions, storage and trip authority.",
        options,
      );
      await stopDriverLocation();
    }
  },
);
export async function startDriverLocation(userId: string, trip: any) {
  await stopDriverLocation();
  const requested = captureGeneration;
  const currentRequest = () => {
    if (requested !== captureGeneration)
      throw new Error(
        "GPS start was cancelled. Enable tracking again for the current trip.",
      );
  };
  if (
    !trip ||
    trip.driver_id !== userId ||
    trip.ended_at ||
    trip.location_consent !== true
  )
    throw new Error("A current consented driver trip is required.");
  if ((await Location.requestForegroundPermissionsAsync()).status !== "granted")
    throw new Error("Location permission was not granted.");
  currentRequest();
  const backgroundAvailable = Boolean(
    TaskManager && (await TaskManager.isAvailableAsync()),
  );
  const backgroundGranted =
    backgroundAvailable &&
    (await Location.requestBackgroundPermissionsAsync()).status === "granted";
  currentRequest();
  await prepareBackgroundFieldQueue(userId);
  currentRequest();
  const lease: DriverLease = {
    mode: backgroundGranted ? "background" : "foreground",
    userId,
    tripId: trip.id,
    nextSequence: trip.nextSequence,
    startedAt: new Date().toISOString(),
    expiresAt: Date.now() + locationLeaseMs,
  };
  await SecureStore.setItemAsync(leaseKey, JSON.stringify(lease), options);
  if (requested !== captureGeneration) {
    await stopDriverLocation();
    throw new Error("GPS start cancelled.");
  }
  await SecureStore.deleteItemAsync(errorKey);
  captureDisabled = false;
  try {
    if (backgroundGranted) {
      await Location.startLocationUpdatesAsync(driverLocationTask, {
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: 30,
        timeInterval: 30000,
        deferredUpdatesInterval: 60000,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: "EasyGas trip GPS recording",
          notificationBody:
            "Recording your consented work trip. Offline points upload after reconnection.",
          killServiceOnDestroy: true,
        },
      });
    } else {
      const watch = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          timeInterval: 15000,
          distanceInterval: 15,
        },
        (fix) => {
          if (requested !== captureGeneration) return;
          void recordLocation(lease, fix, requested).catch(() => {
            if (requested === captureGeneration) return captureFailed();
          });
        },
        () => {
          if (requested === captureGeneration) void captureFailed();
        },
      );
      if (requested !== captureGeneration) {
        watch.remove();
        throw new Error("GPS start cancelled.");
      }
      foregroundWatch = watch;
    }
    // Publish one genuine observation promptly; subsequent points come from the OS watcher/task.
    void Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    })
      .then((fix) => recordLocation(lease, fix, requested))
      .catch(() => {});
  } catch (e) {
    await stopDriverLocation();
    throw e;
  }
  if (requested !== captureGeneration) {
    await stopDriverLocation();
    throw new Error("GPS start cancelled.");
  }
  return lease;
}
