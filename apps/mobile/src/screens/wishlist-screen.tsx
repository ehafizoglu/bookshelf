import { useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { ScreenShell } from "../components/screen-shell";
import { useSessionStore } from "../store/session-store";
import { palette } from "../theme/palette";

type ApiWishlistItem = {
  id: string;
  priority: number;
  desiredFrom?: string | null;
  notes?: string | null;
  book: {
    title: string;
    authorsText: string;
  };
};

function parseAuthors(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistScreen() {
  const queryClient = useQueryClient();
  const accessToken = useSessionStore((state) => state.accessToken);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [desiredFrom, setDesiredFrom] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState("3");
  const [busy, setBusy] = useState(false);

  const { data: wishlist = [], isLoading } = useQuery({
    queryKey: ["wishlist"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiWishlistItem[]>("/wishlist");
      return response.data;
    }
  });

  const refreshWishlist = async () => {
    await queryClient.invalidateQueries({ queryKey: ["wishlist"] });
  };

  const openEdit = (item: ApiWishlistItem) => {
    setEditingId(item.id);
    setDesiredFrom(item.desiredFrom ?? "");
    setNotes(item.notes ?? "");
    setPriority(String(item.priority));
    setEditModalOpen(true);
  };

  const updateItem = async () => {
    if (!editingId) {
      return;
    }

    const parsedPriority = Number.parseInt(priority, 10);
    if (Number.isNaN(parsedPriority) || parsedPriority < 1 || parsedPriority > 5) {
      Alert.alert("Invalid priority", "Priority must be between 1 and 5.");
      return;
    }

    try {
      setBusy(true);
      await api.patch(`/wishlist/${editingId}`, {
        priority: parsedPriority,
        desiredFrom: desiredFrom.trim() || undefined,
        notes: notes.trim() || undefined
      });
      setEditModalOpen(false);
      setEditingId(null);
      await refreshWishlist();
    } catch {
      Alert.alert("Update failed", "Could not update wishlist item.");
    } finally {
      setBusy(false);
    }
  };

  const deleteItem = (item: ApiWishlistItem) => {
    Alert.alert("Delete wishlist item", `${item.book.title} will be removed.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              await api.delete(`/wishlist/${item.id}`);
              await refreshWishlist();
            } catch {
              Alert.alert("Delete failed", "Could not delete wishlist item.");
            }
          })();
        }
      }
    ]);
  };

  return (
    <ScreenShell
      title="Wishlist"
      subtitle="Capture bookstore finds now and move them onto a shelf the moment you buy them."
    >
      {isLoading ? <Text style={styles.empty}>Loading wishlist...</Text> : null}
      {!isLoading && wishlist.length === 0 ? (
        <Text style={styles.empty}>
          Wishlist is empty. Scan a new book and choose Save to wishlist.
        </Text>
      ) : null}
      {wishlist.map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.priority}>
            <Text style={styles.priorityLabel}>P{item.priority}</Text>
          </View>
          <View style={styles.content}>
            <Text style={styles.title}>{item.book.title}</Text>
            <Text style={styles.author}>{parseAuthors(item.book.authorsText).join(", ")}</Text>
            <Text style={styles.meta}>Wanted from {item.desiredFrom ?? "Anywhere"}</Text>
          </View>
          <View style={styles.actions}>
            <Pressable style={styles.secondaryButton} onPress={() => openEdit(item)}>
              <Text style={styles.secondaryButtonLabel}>Edit</Text>
            </Pressable>
            <Pressable style={styles.dangerButton} onPress={() => deleteItem(item)}>
              <Text style={styles.dangerButtonLabel}>Delete</Text>
            </Pressable>
          </View>
        </View>
      ))}

      <Modal transparent visible={editModalOpen} onRequestClose={() => setEditModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit wishlist item</Text>
            <TextInput
              style={styles.input}
              value={desiredFrom}
              onChangeText={setDesiredFrom}
              placeholder="Desired from"
            />
            <TextInput
              style={styles.input}
              value={priority}
              onChangeText={setPriority}
              placeholder="Priority (1-5)"
              keyboardType="number-pad"
            />
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Notes"
              multiline
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setEditModalOpen(false)}>
                <Text style={styles.secondaryButtonLabel}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.primaryButton, busy && styles.disabled]} disabled={busy} onPress={() => void updateItem()}>
                <Text style={styles.primaryButtonLabel}>{busy ? "Saving..." : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.paper,
    borderRadius: 22,
    padding: 16,
    flexDirection: "row",
    gap: 14,
    alignItems: "center"
  },
  priority: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#F6E7D5",
    alignItems: "center",
    justifyContent: "center"
  },
  priorityLabel: {
    color: palette.accent,
    fontWeight: "800"
  },
  content: {
    flex: 1,
    gap: 4
  },
  title: {
    fontWeight: "800",
    color: palette.ink,
    fontSize: 16
  },
  author: {
    color: palette.muted
  },
  meta: {
    color: palette.muted,
    fontSize: 12
  },
  actions: {
    gap: 8
  },
  secondaryButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  secondaryButtonLabel: {
    color: palette.ink,
    fontWeight: "700",
    fontSize: 12
  },
  dangerButton: {
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#E5A4A4",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  dangerButtonLabel: {
    color: "#9B2C2C",
    fontWeight: "700",
    fontSize: 12
  },
  empty: {
    color: palette.muted,
    lineHeight: 20
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
    padding: 16
  },
  modalCard: {
    backgroundColor: palette.paper,
    borderRadius: 20,
    padding: 16,
    gap: 10
  },
  modalTitle: {
    fontSize: 20,
    color: palette.ink,
    fontWeight: "800"
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  notesInput: {
    minHeight: 74,
    textAlignVertical: "top"
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8
  },
  primaryButton: {
    backgroundColor: palette.woodDark,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  primaryButtonLabel: {
    color: "white",
    fontWeight: "700",
    fontSize: 12
  },
  disabled: {
    opacity: 0.6
  }
});
