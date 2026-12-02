import * as SecureStore from "expo-secure-store";
import * as FileSystem from "expo-file-system/legacy";
import {
  digestStringAsync,
  CryptoDigestAlgorithm,
  getRandomBytesAsync,
} from "expo-crypto";
import { createFieldOfflineStore } from "./field-offline-store";
function path(name: string) {
  if (!/^[a-f0-9.]+\.sealed$/.test(name) || !FileSystem.documentDirectory)
    throw Error("Offline notes storage unavailable.");
  return FileSystem.documentDirectory + "offline-notes/" + name;
}
export const fieldOfflineStore = createFieldOfflineStore({
  secureGet: (k) => SecureStore.getItemAsync(k),
  secureSet: (k, v) =>
    SecureStore.setItemAsync(k, v, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
  secureRemove: (k) => SecureStore.deleteItemAsync(k),
  read: (p) => FileSystem.readAsStringAsync(path(p)),
  write: async (p, v) => {
    const target = path(p);
    await FileSystem.makeDirectoryAsync(
      FileSystem.documentDirectory + "offline-notes/",
      { intermediates: true },
    );
    await FileSystem.writeAsStringAsync(target + ".pending", v);
    await FileSystem.moveAsync({ from: target + ".pending", to: target });
  },
  remove: (p) => FileSystem.deleteAsync(path(p), { idempotent: true }),
  digest: (v) => digestStringAsync(CryptoDigestAlgorithm.SHA256, v),
  random: getRandomBytesAsync,
});
