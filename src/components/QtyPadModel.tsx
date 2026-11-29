import React, { useEffect, useState } from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../context/ThemeContext";
import { F, R, Shadow, ThemeColors } from "../theme";

// A number pad of its own for editing a cart line's quantity.
//
// A Bluetooth or USB barcode scanner connects as a hardware keyboard, and
// once the phone sees a hardware keyboard it stops showing the on-screen
// one — so a TextInput with keyboardType="number-pad" simply can't be
// typed into on a till that has a scanner paired. This pad doesn't use the
// system keyboard at all, so it works the same with or without a scanner.

type Key =
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "0"
  | "clear"
  | "back";

const ROWS: Key[][] = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["clear", "0", "back"],
];

const MAX_DIGITS = 5;

type Props = {
  visible: boolean;
  title: string;
  unit: string;
  initialQty: number;
  maxQty?: number;
  stockLabel?: string;
  cancelLabel: string;
  confirmLabel: string;
  onConfirm: (qty: number) => void;
  onClose: () => void;
};

export function QtyPadModal({
  visible,
  title,
  unit,
  initialQty,
  maxQty,
  stockLabel,
  cancelLabel,
  confirmLabel,
  onConfirm,
  onClose,
}: Props) {
  const { colors: C } = useTheme();
  const s = React.useMemo(() => makeStyles(C), [C]);

  const [draft, setDraft] = useState(String(initialQty));
  // Until the first key press the display holds the line's current
  // quantity, and the first digit replaces it, the way a calculator works:
  // typing 24 over a 3 gives 24, not 324, with no clearing first.
  const [fresh, setFresh] = useState(true);
  // Set when a typed number was cut back to the stock on hand, so the
  // stock line can say why the number didn't go higher.
  const [capped, setCapped] = useState(false);

  useEffect(() => {
    if (visible) {
      setDraft(String(initialQty));
      setFresh(true);
      setCapped(false);
    }
    // Reset only when the pad opens, not if the line changes underneath it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const limit = maxQty != null && maxQty > 0 ? maxQty : undefined;
  const value = parseInt(draft || "0", 10);
  const canConfirm = value > 0;

  const press = (key: Key) => {
    setCapped(false);
    if (key === "clear") {
      setDraft("");
      setFresh(false);
      return;
    }
    if (key === "back") {
      setDraft((d) => d.slice(0, -1));
      setFresh(false);
      return;
    }
    let next = (fresh ? key : draft + key).replace(/^0+(?=\d)/, "");
    if (next.length > MAX_DIGITS) return;
    if (limit != null && parseInt(next, 10) > limit) {
      next = String(limit);
      setCapped(true);
    }
    setDraft(next);
    setFresh(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <View style={s.box}>
          <Text style={s.title} numberOfLines={1}>
            {title}
          </Text>

          <View style={s.display}>
            <Text
              style={[s.displayNum, fresh && s.displayNumFresh]}
              numberOfLines={1}
            >
              {draft || "0"}
            </Text>
            {!!unit && (
              <Text style={s.displayUnit} numberOfLines={1}>
                {unit}
              </Text>
            )}
          </View>

          {!!stockLabel && (
            <Text style={[s.stock, capped && s.stockCapped]}>{stockLabel}</Text>
          )}

          <View style={s.keys}>
            {ROWS.map((row, i) => (
              <View key={i} style={s.keyRow}>
                {row.map((k) => (
                  <TouchableOpacity
                    key={k}
                    style={[s.key, (k === "clear" || k === "back") && s.keyAlt]}
                    onPress={() => press(k)}
                    activeOpacity={0.6}
                  >
                    {k === "back" ? (
                      <Ionicons
                        name="backspace-outline"
                        size={22}
                        color={C.text}
                      />
                    ) : k === "clear" ? (
                      <Text style={s.keyClearText}>C</Text>
                    ) : (
                      <Text style={s.keyText}>{k}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>

          <View style={s.actions}>
            <TouchableOpacity
              style={[s.btn, s.btnCancel]}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={s.btnCancelText}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btn, s.btnOk, !canConfirm && s.btnOff]}
              onPress={() => onConfirm(value)}
              disabled={!canConfirm}
              activeOpacity={0.85}
            >
              <Text style={s.btnOkText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (C: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: C.overlay,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    box: {
      backgroundColor: C.surface,
      borderRadius: R.xl,
      padding: 16,
      width: "100%",
      maxWidth: 320,
      borderWidth: 1,
      borderColor: C.border,
      ...Shadow.lg,
    },
    title: {
      color: C.textSub,
      fontSize: F.sm,
      fontWeight: "700",
      marginBottom: 10,
    },

    display: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "flex-end",
      gap: 6,
      backgroundColor: C.card,
      borderRadius: R.md,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    displayNum: {
      color: C.text,
      fontSize: F.xxl,
      fontWeight: "800",
      paddingHorizontal: 4,
      borderRadius: R.sm,
      flexShrink: 1,
    },
    // Shown like selected text: the next digit replaces this number.
    displayNumFresh: { backgroundColor: C.accentSoft, color: C.accent },
    displayUnit: { color: C.muted, fontSize: F.sm, fontWeight: "600" },

    stock: { color: C.muted, fontSize: F.xs, textAlign: "right", marginTop: 6 },
    stockCapped: { color: C.warning, fontWeight: "700" },

    keys: { marginTop: 12, gap: 8 },
    keyRow: { flexDirection: "row", gap: 8 },
    key: {
      flex: 1,
      height: 52,
      borderRadius: R.md,
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
    },
    keyAlt: { backgroundColor: C.surface },
    keyText: { color: C.text, fontSize: F.xl, fontWeight: "700" },
    keyClearText: { color: C.danger, fontSize: F.lg, fontWeight: "800" },

    actions: { flexDirection: "row", gap: 8, marginTop: 14 },
    btn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: R.md,
      alignItems: "center",
    },
    btnCancel: {
      backgroundColor: C.card,
      borderWidth: 1,
      borderColor: C.border,
    },
    btnCancelText: { color: C.textSub, fontSize: F.sm, fontWeight: "700" },
    btnOk: { backgroundColor: C.accent },
    btnOkText: { color: C.accentFg, fontSize: F.sm, fontWeight: "800" },
    btnOff: { opacity: 0.4 },
  });
