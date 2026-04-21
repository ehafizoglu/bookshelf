import { useState } from "react";
import { Alert, Modal, Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { BookshelfGrid } from "../components/bookshelf-grid";
import { ScreenShell } from "../components/screen-shell";
import { useSessionStore } from "../store/session-store";
import { palette } from "../theme/palette";
import { Shelf } from "../types/models";

type ApiBook = {
  id: string;
  title: string;
  authorsText: string;
  categoriesText: string;
  isbn13?: string | null;
};

type ApiShelf = {
  id: string;
  name: string;
  room?: string | null;
  rows: number;
  columns: number;
  slots: Array<{
    id: string;
    row: number;
    column: number;
    orientation: "spine" | "cover";
    userBook: {
      id: string;
      book: ApiBook;
    };
  }>;
};

type ApiOwnedBook = {
  id: string;
  slot?: { id: string } | null;
  book: ApiBook;
};

function parseArray(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapShelf(item: ApiShelf): Shelf {
  return {
    id: item.id,
    name: item.name,
    room: item.room ?? undefined,
    rows: item.rows,
    columns: item.columns,
    slots: item.slots.map((slot) => ({
      id: slot.id,
      row: slot.row,
      column: slot.column,
      orientation: slot.orientation,
      userBook: {
        id: slot.userBook.id,
        book: {
          id: slot.userBook.book.id,
          title: slot.userBook.book.title,
          authors: parseArray(slot.userBook.book.authorsText),
          categories: parseArray(slot.userBook.book.categoriesText),
          isbn13: slot.userBook.book.isbn13 ?? undefined
        }
      }
    }))
  };
}

export function HomeScreen() {
  const queryClient = useQueryClient();
  const accessToken = useSessionStore((state) => state.accessToken);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editingShelfId, setEditingShelfId] = useState<string | null>(null);
  const [shelfName, setShelfName] = useState("Office");
  const [shelfRoom, setShelfRoom] = useState("Home Office");
  const [shelfRows, setShelfRows] = useState("3");

  const { data: shelves = [], isLoading: shelvesLoading } = useQuery({
    queryKey: ["shelves"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiShelf[]>("/shelves");
      return response.data.map(mapShelf);
    }
  });

  const { data: ownedBooks = [], isLoading: booksLoading } = useQuery({
    queryKey: ["books-owned"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiOwnedBook[]>("/books");
      return response.data;
    }
  });

  const { data: wishlist = [], isLoading: wishlistLoading } = useQuery({
    queryKey: ["wishlist"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<Array<{ id: string }>>("/wishlist");
      return response.data;
    }
  });

  const loading = shelvesLoading || booksLoading || wishlistLoading;

  const resetForm = () => {
    setShelfName("Office");
    setShelfRoom("Home Office");
    setShelfRows("3");
    setEditingShelfId(null);
  };

  const invalidateShelves = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["shelves"] }),
      queryClient.invalidateQueries({ queryKey: ["books-owned"] })
    ]);
  };

  const createShelf = async () => {
    const rows = Number.parseInt(shelfRows, 10);

    if (!shelfName.trim() || Number.isNaN(rows)) {
      Alert.alert("Invalid shelf", "Name and rows are required.");
      return;
    }

    try {
      setBusy(true);
      await api.post("/shelves", {
        name: shelfName.trim(),
        room: shelfRoom.trim() || undefined,
        rows
      });
      setCreateModalOpen(false);
      resetForm();
      await invalidateShelves();
    } catch {
      Alert.alert("Create failed", "Could not create shelf.");
    } finally {
      setBusy(false);
    }
  };

  const openEditModal = (shelf: Shelf) => {
    setEditingShelfId(shelf.id);
    setShelfName(shelf.name);
    setShelfRoom(shelf.room ?? "");
    setShelfRows(String(shelf.rows));
    setEditModalOpen(true);
  };

  const updateShelf = async () => {
    if (!editingShelfId) {
      return;
    }

    const rows = Number.parseInt(shelfRows, 10);

    if (!shelfName.trim() || Number.isNaN(rows)) {
      Alert.alert("Invalid shelf", "Name and rows are required.");
      return;
    }

    try {
      setBusy(true);
      await api.patch(`/shelves/${editingShelfId}`, {
        name: shelfName.trim(),
        room: shelfRoom.trim() || undefined,
        rows
      });
      setEditModalOpen(false);
      resetForm();
      await invalidateShelves();
    } catch {
      Alert.alert("Update failed", "Could not update shelf.");
    } finally {
      setBusy(false);
    }
  };

  const deleteShelf = (shelf: Shelf) => {
    Alert.alert(
      "Delete shelf",
      `${shelf.name} will be deleted. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await api.delete(`/shelves/${shelf.id}`);
                await invalidateShelves();
              } catch {
                Alert.alert("Delete failed", "Could not delete shelf.");
              }
            })();
          }
        }
      ]
    );
  };

  return (
    <ScreenShell
      title="Your Shelves"
      subtitle="A visual bookshelf that keeps exact placement, just like the room you arranged by hand."
    >
      <View style={styles.stats}>
        <View style={styles.card}>
          <Text style={styles.label}>Owned</Text>
          <Text style={styles.value}>{ownedBooks.length}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.label}>Wishlist</Text>
          <Text style={styles.value}>{wishlist.length}</Text>
        </View>
      </View>
      <Pressable style={styles.addButton} onPress={() => setCreateModalOpen(true)}>
        <Text style={styles.addButtonLabel}>Create shelf</Text>
      </Pressable>
      {loading ? <Text style={styles.hint}>Loading shelves...</Text> : null}
      {!loading && shelves.length === 0 ? (
        <Text style={styles.hint}>
          No shelves yet. Create one from the API or shelf editor flow, then placed books will appear here.
        </Text>
      ) : null}
      {shelves.map((shelf) => (
        <View key={shelf.id} style={styles.shelfBlock}>
          <View style={styles.shelfActions}>
            <Text style={styles.shelfTitle}>{shelf.name}</Text>
            <View style={styles.actionButtons}>
              <Pressable style={styles.secondaryAction} onPress={() => openEditModal(shelf)}>
                <Text style={styles.secondaryActionLabel}>Edit</Text>
              </Pressable>
              <Pressable style={styles.dangerAction} onPress={() => deleteShelf(shelf)}>
                <Text style={styles.dangerActionLabel}>Delete</Text>
              </Pressable>
            </View>
          </View>
          <BookshelfGrid shelf={shelf} />
        </View>
      ))}

      <Modal transparent visible={createModalOpen} onRequestClose={() => setCreateModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create shelf</Text>
            <TextInput style={styles.input} value={shelfName} onChangeText={setShelfName} placeholder="Name" />
            <TextInput style={styles.input} value={shelfRoom} onChangeText={setShelfRoom} placeholder="Room" />
            <TextInput style={styles.input} value={shelfRows} onChangeText={setShelfRows} keyboardType="number-pad" placeholder="Rows" />
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryAction} onPress={() => setCreateModalOpen(false)}>
                <Text style={styles.secondaryActionLabel}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.addButton, busy && styles.disabled]} disabled={busy} onPress={() => void createShelf()}>
                <Text style={styles.addButtonLabel}>{busy ? "Saving..." : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal transparent visible={editModalOpen} onRequestClose={() => setEditModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit shelf</Text>
            <TextInput style={styles.input} value={shelfName} onChangeText={setShelfName} placeholder="Name" />
            <TextInput style={styles.input} value={shelfRoom} onChangeText={setShelfRoom} placeholder="Room" />
            <TextInput style={styles.input} value={shelfRows} onChangeText={setShelfRows} keyboardType="number-pad" placeholder="Rows" />
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryAction} onPress={() => setEditModalOpen(false)}>
                <Text style={styles.secondaryActionLabel}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.addButton, busy && styles.disabled]} disabled={busy} onPress={() => void updateShelf()}>
                <Text style={styles.addButtonLabel}>{busy ? "Saving..." : "Update"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row",
    gap: 12
  },
  card: {
    flex: 1,
    backgroundColor: palette.paper,
    padding: 16,
    borderRadius: 20
  },
  label: {
    color: palette.muted,
    fontSize: 13
  },
  value: {
    marginTop: 6,
    color: palette.ink,
    fontSize: 26,
    fontWeight: "800"
  },
  hint: {
    color: palette.muted,
    lineHeight: 20
  },
  addButton: {
    alignSelf: "flex-start",
    backgroundColor: palette.woodDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  addButtonLabel: {
    color: "white",
    fontWeight: "700"
  },
  shelfBlock: {
    gap: 8
  },
  shelfActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  shelfTitle: {
    color: palette.ink,
    fontWeight: "800",
    fontSize: 16
  },
  actionButtons: {
    flexDirection: "row",
    gap: 8
  },
  secondaryAction: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  secondaryActionLabel: {
    color: palette.ink,
    fontWeight: "700"
  },
  dangerAction: {
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#E5A4A4",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  dangerActionLabel: {
    color: "#9B2C2C",
    fontWeight: "700"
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
    color: palette.ink,
    fontWeight: "800",
    fontSize: 20
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8
  },
  disabled: {
    opacity: 0.6
  }
});
