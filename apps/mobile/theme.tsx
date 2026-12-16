import { nativePalettes } from "../../packages/design-system/native";
import { useFonts } from "expo-font";
import { Ionicons } from "@expo/vector-icons";
import {
  parseMobileAppearance,
  resolveMobileAppearance,
} from "../../packages/business-rules/src/mobile-appearance";
import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import * as SecureStore from "expo-secure-store";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";

// Preserve the native launch surface until the existing preference and fonts resolve.
void SplashScreen.preventAutoHideAsync().catch(() => {});
export type Preference = "light" | "dark" | "system";
export const palettes = nativePalettes;

const Context = createContext({
  preference: "system" as Preference,
  dark: false,
  colors: palettes.light,
  setPreference: async (_: Preference) => {},
});
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);
  const system = useColorScheme();
  const [preference, update] = useState<Preference>("system");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    SecureStore.getItemAsync("easygas.appearance.v1")
      .then((value) => {
        if (live) update(parseMobileAppearance(value));
      })
      .catch(() => {})
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, []);
  const dark = resolveMobileAppearance(preference, system) === "dark";
  useEffect(() => {
    if (!ready || (!fontsLoaded && !fontError)) return;
    void SystemUI.setBackgroundColorAsync(
      dark ? palettes.dark.background : palettes.light.background,
    ).catch(() => {}).then(() => SplashScreen.hideAsync()).catch(() => {});
  }, [ready, fontsLoaded, fontError, dark]);
  async function setPreference(value: Preference) {
    await SecureStore.setItemAsync("easygas.appearance.v1", value);
    update(value);
  }
  if (!ready || (!fontsLoaded && !fontError)) return null;
  return (
    <Context.Provider
      value={{
        preference,
        dark,
        colors: dark ? palettes.dark : palettes.light,
        setPreference,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useTheme = () => useContext(Context);
