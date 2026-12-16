import React, { forwardRef } from "react";
import {
  View as NativeView,
  ScrollView as NativeScrollView,
  Pressable as NativePressable,
  StyleSheet,
  type ViewProps,
  type ScrollViewProps,
  type PressableProps,
} from "react-native";
import { useTheme } from "./theme";
// Bridge existing module surfaces while preserving their handlers and layout.
function surface(style: any, _dark: boolean) {
  // Every module now resolves semantic colours through the existing theme hook.
  // Do not guess meaning from a raw hex value or tint provider-owned surfaces.
  return style;
}

export const View = forwardRef<
  React.ComponentRef<typeof NativeView>,
  ViewProps
>(function View({ style, ...props }, ref) {
  const { dark } = useTheme();
  return <NativeView ref={ref} {...props} style={surface(style, dark)} />;
});
export const ScrollView = forwardRef<
  React.ComponentRef<typeof NativeScrollView>,
  ScrollViewProps
>(function ScrollView({ style, contentContainerStyle, ...props }, ref) {
  const { dark } = useTheme();
  return (
    <NativeScrollView
      ref={ref}
      {...props}
      style={surface(style, dark)}
      contentContainerStyle={surface(contentContainerStyle, dark)}
    />
  );
});
export const Pressable = forwardRef<
  React.ComponentRef<typeof NativeView>,
  PressableProps
>(function Pressable({ style, ...props }, ref) {
  const { dark } = useTheme();
  return (
    <NativePressable
      ref={ref}
      {...props}
      style={(state) =>
        surface(typeof style === "function" ? style(state) : style, dark)
      }
    />
  );
});
