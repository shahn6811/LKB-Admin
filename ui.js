import React, { useState } from "react";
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
  greenSoft = "#e8f0ec",
  ink = "#20382f",
  clay = "#904727",
  line = "#dedfd5",
  lineSoft = "#ecebe3",
  paper = "#fcfaf5",
  cardBg = "#fffefa",
  outlineBg = "#fffefb",
  muted = "#53685e",
  placeholder = "#5c6862",
  borderInput = "#7c867f",
  borderOutline = "#828c85",
  gold = "#f4cf99",
  goldActive = "#ffdf9e",
  heroRule = "#356154",
  heroTile = "#ffffff18",
  heroBorder = "#285548",
  okBg = "#e4eee8",
  warnBg = "#f6ead6",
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
  Eye: "M2 12C4.5 7 8 5 12 5C16 5 19.5 7 22 12C19.5 17 16 19 12 19C8 19 4.5 17 2 12ZM12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9",
  EyeOff:
    "M3 3L21 21M10.6 10.6A2 2 0 0 0 13.4 13.4M9.4 5.3A10 10 0 0 1 12 5C16 5 19.5 7 22 12A13 13 0 0 1 18.8 16.5M6.2 7.5A13 13 0 0 0 2 12C4.5 17 8 19 12 19A10 10 0 0 0 15.6 18.3",
  Close: "M6 6L18 18M18 6L6 18",
  Package: "M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22",
  Check: "M5 13L9 17L19 7",
};
const shadow = (y, radius, opacity, elevation) =>
  Platform.select({
    ios: {
      shadowColor: "#102c25",
      shadowOffset: { width: 0, height: y },
      shadowOpacity: opacity,
      shadowRadius: radius,
    },
    android: { elevation },
    web: {
      boxShadow: `0 ${y}px ${radius * 2}px rgba(16, 44, 37, ${opacity})`,
    },
  });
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
        !outline && s.shadowBtn,
        outline && s.outline,
        danger && { borderColor: clay },
        style,
        {
          opacity: disabled ? 0.48 : pressed ? 0.86 : 1,
          transform: [{ scale: pressed && !disabled ? 0.985 : 1 }],
        },
      ]}
    >
      {typeof children === "string" ? (
        <T
          style={{
            fontFamily: "Bold",
            fontSize: 15,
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
export function Field({ title, secureTextEntry, style, ...p }) {
  const [focused, setFocused] = useState(false),
    [hidden, setHidden] = useState(!!secureTextEntry);
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      {title && <T style={s.fieldLabel}>{title}</T>}
      <View
        style={[
          s.inputWrap,
          focused && { borderColor: green, borderWidth: 1.5 },
        ]}
      >
        <TextInput
          accessibilityLabel={title || p.placeholder}
          placeholderTextColor={placeholder}
          autoCorrect={false}
          secureTextEntry={secureTextEntry ? hidden : false}
          onFocus={(e) => {
            setFocused(true);
            p.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            p.onBlur?.(e);
          }}
          {...p}
          style={[s.inputInner, style]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            hitSlop={8}
            onPress={() => setHidden(!hidden)}
            style={s.eyeBtn}
          >
            <Icon name={hidden ? "Eye" : "EyeOff"} size={20} color={muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Badge({ children, tone = "neutral", style }) {
  const palette = {
    ok: { bg: okBg, fg: green },
    warn: { bg: warnBg, fg: clay },
    danger: { bg: errBg, fg: clay },
    gold: { bg: "#f4cf9938", fg: goldActive },
    neutral: { bg: lineSoft, fg: ink },
  }[tone] || { bg: lineSoft, fg: ink };
  return (
    <View style={[s.badge, { backgroundColor: palette.bg }, style]}>
      <T style={{ fontFamily: "Bold", fontSize: 12, color: palette.fg }}>
        {children}
      </T>
    </View>
  );
}
export function EmptyState({ icon = "Package", title, body, action, onAction }) {
  return (
    <View style={[s.card, { alignItems: "center", paddingVertical: 28, gap: 10 }]}>
      <View style={s.medallion}>
        <Icon name={icon} size={26} color={green} />
      </View>
      <T style={[s.heading, { fontSize: 23, textAlign: "center" }]}>{title}</T>
      {!!body && (
        <T style={[s.small, { textAlign: "center", maxWidth: 280 }]}>{body}</T>
      )}
      {!!action && onAction && (
        <B alt onPress={onAction} style={{ marginTop: 4 }}>
          {action}
        </B>
      )}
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
        <Icon name="Close" size={18} color={ok ? green : clay} />
      </Pressable>
    </View>
  );
}
export const statusTone = (st) =>
  ["delivered", "paid", "test-paid", "approved", "Listed"].includes(st)
    ? "ok"
    : [
          "failed",
          "cancelled",
          "expired",
          "refund-review",
          "refund-failed",
          "Low stock",
          "declined",
        ].includes(st)
      ? "danger"
      : ["pending", "cod-review", "refunding", "open", "packed", "shipped"].includes(
            st,
          )
        ? "warn"
        : "neutral";
export const s = StyleSheet.create({
  body: { fontFamily: "Sans", fontSize: 15, color: ink, lineHeight: 22 },
  title: {
    fontFamily: "Display",
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.7,
    color: green,
  },
  heading: {
    fontFamily: "Display",
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.3,
    color: green,
  },
  label: {
    fontFamily: "Bold",
    fontSize: 11,
    letterSpacing: 1.6,
    color: clay,
    textTransform: "uppercase",
  },
  fieldLabel: {
    fontFamily: "Bold",
    fontSize: 12,
    letterSpacing: 0.3,
    color: muted,
  },
  small: { fontSize: 13, lineHeight: 18, color: muted },
  price: { fontSize: 16, fontFamily: "Bold", color: ink },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  button: {
    paddingHorizontal: 18,
    backgroundColor: green,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 48,
    paddingVertical: 11,
  },
  outline: {
    borderWidth: 1,
    borderColor: borderOutline,
    backgroundColor: outlineBg,
  },
  chip: { minHeight: 44, borderRadius: 24, paddingHorizontal: 16 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: borderInput,
    backgroundColor: "white",
    borderRadius: 12,
    minHeight: 50,
    paddingLeft: 14,
    paddingRight: 6,
  },
  inputInner: {
    flex: 1,
    fontFamily: "Sans",
    fontSize: 16,
    color: ink,
    paddingVertical: 12,
    paddingRight: 8,
  },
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
    borderRadius: 12,
  },
  eyeBtn: {
    minWidth: 40,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: line,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    ...shadow(2, 6, 0.05, 2),
  },
  heroShadow: shadow(6, 12, 0.14, 6),
  shadowBtn: shadow(3, 6, 0.12, 3),
  shadowBar: shadow(6, 12, 0.18, 8),
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    alignSelf: "flex-start",
  },
  medallion: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: greenSoft,
    alignItems: "center",
    justifyContent: "center",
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
    backgroundColor: cardBg,
    borderTopWidth: 1,
    borderColor: line,
    padding: 14,
    gap: 10,
    ...shadow(-2, 8, 0.06, 4),
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: green,
    borderRadius: 22,
    marginHorizontal: 8,
    marginBottom: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: heroBorder,
    ...shadow(6, 12, 0.18, 8),
  },
  tabDot: {
    position: "absolute",
    top: 4,
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: goldActive,
  },
  tabBadge: {
    position: "absolute",
    top: 5,
    right: "22%",
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: goldActive,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  link: { color: clay, fontFamily: "Bold", fontSize: 14 },
  img: { backgroundColor: "#ebe6db", borderRadius: 14 },
  section: { padding: 18, gap: 16 },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingTop: 11,
    paddingBottom: 9,
    minHeight: 58,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 14,
  },
});
