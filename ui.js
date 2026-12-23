import React from "react";
import {
  Text,
  Pressable,
  TextInput,
  StyleSheet,
  Platform,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
export const green = "#153F34",
  ink = "#20382f",
  clay = "#904727",
  line = "#dedfd5",
  paper = "#fcfaf5",
  cardBg = "#fffefa",
  outlineBg = "#fffefb",
  muted = "#53685e",
  placeholder = "#5c6862",
  borderInput = "#7c867f",
  borderOutline = "#828c85",
  gold = "#f4cf99",
  goldActive = "#ffdf9e",
  heroRule = "#477061",
  okBg = "#e4eee8",
  errBg = "#ffe8db",
  backdrop = "#102c2580";
const icons = {
  Home: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  Shop: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
  Saved: "M12 21L4 13C-3 6 7 0 12 7C17 0 27 6 20 13Z",
  Bag: "M5 7H19L21 21H3ZM9 9V6A3 3 0 0 1 15 6V9",
  Account: "M17 8A5 5 0 1 1 7 8A5 5 0 1 1 17 8M3 22A9 7 0 0 1 21 22",
  Search: "M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L22 22",
  Back: "M11 4L3 12L11 20M3 12H21",
  Next: "M14 5L21 12L14 19M3 12H21",
  Bell: "M4 17H20L18 13V9A6 6 0 0 0 6 9V13ZM10 20Q12 23 14 20",
};
export function Icon({ name, size = 22, color = green, fill = false }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        stroke={color}
        strokeWidth={1.65}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill={fill ? color : "none"}
      />
    </Svg>
  );
}
export function T({ children, style, ...p }) {
  return (
    <Text {...p} style={[s.body, style]}>
      {children}
    </Text>
  );
}
export function B({
  children,
  onPress,
  alt = false,
  danger = false,
  selected,
  disabled,
  style,
  label,
  testID,
  role = "button",
}) {
  const outline = alt || danger;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{
        disabled: !!disabled,
        ...(selected !== undefined ? { selected: !!selected } : {}),
      }}
      accessibilityLabel={
        label || (typeof children === "string" && children) || undefined
      }
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        outline && s.outline,
        danger && { borderColor: clay },
        style,
        { opacity: disabled ? 0.48 : pressed ? 0.68 : 1 },
      ]}
    >
      {typeof children === "string" ? (
        <T
          style={{
            fontFamily: "Bold",
            color: danger ? clay : alt ? green : paper,
            textAlign: "center",
          }}
        >
          {children}
        </T>
      ) : (
        children
      )}
    </Pressable>
  );
}
export function Field({ title, ...p }) {
  return (
    <View style={{ gap: 5, flexGrow: 1 }}>
      {title && <T style={s.small}>{title}</T>}
      <TextInput
        accessibilityLabel={title || p.placeholder}
        placeholderTextColor={placeholder}
        autoCorrect={false}
        {...p}
        style={[s.input, p.style]}
      />
    </View>
  );
}
export function Banner({ text, kind = "error", onDismiss }) {
  if (!text) return null;
  const ok = kind === "ok";
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion={ok ? "polite" : "assertive"}
      style={[
        s.banner,
        {
          backgroundColor: ok ? okBg : errBg,
          borderLeftColor: ok ? green : clay,
        },
      ]}
    >
      <T style={{ flex: 1, color: ink, lineHeight: 21 }}>{text}</T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss message"
        hitSlop={8}
        onPress={onDismiss}
        style={s.dismiss}
      >
        <T style={{ fontFamily: "Bold", fontSize: 18, color: ok ? green : clay }}>
          ×
        </T>
      </Pressable>
    </View>
  );
}
export const s = StyleSheet.create({
  body: { fontFamily: "Sans", fontSize: 15, color: ink, lineHeight: 22 },
  title: {
    fontFamily: "Display",
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  heading: { fontFamily: "Display", fontSize: 27, lineHeight: 32 },
  label: {
    fontFamily: "Bold",
    fontSize: 11,
    letterSpacing: 1.5,
    color: clay,
    textTransform: "uppercase",
  },
  small: { fontSize: 13, lineHeight: 18, color: muted },
  price: { fontSize: 16, fontFamily: "Bold" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  button: {
    paddingHorizontal: 17,
    backgroundColor: green,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 48,
    paddingVertical: 10,
  },
  outline: {
    borderWidth: 1,
    borderColor: borderOutline,
    backgroundColor: outlineBg,
  },
  chip: { minHeight: 44, borderRadius: 24, paddingHorizontal: 16 },
  input: {
    fontFamily: "Sans",
    fontSize: 16,
    color: ink,
    borderWidth: 1,
    borderColor: borderInput,
    backgroundColor: "white",
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 50,
    borderRadius: 9,
  },
  card: {
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: line,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 10,
    borderLeftWidth: 4,
  },
  dismiss: {
    minWidth: 40,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  bar: {
    backgroundColor: paper,
    borderTopWidth: 1,
    borderColor: line,
    padding: 12,
    gap: 9,
  },
  link: { color: clay, fontFamily: "Bold", fontSize: 14 },
  img: { backgroundColor: "#ebe6db", borderRadius: 12 },
  section: { padding: 18, gap: 16 },
  tab: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: 8,
    minHeight: 55,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 14,
  },
});
