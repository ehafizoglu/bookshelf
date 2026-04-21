import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { api } from "../api/client";
import { BookshelfGrid } from "../components/bookshelf-grid";
import { ScreenShell } from "../components/screen-shell";
import { useSessionStore } from "../store/session-store";
import { palette } from "../theme/palette";
import { Book, Shelf } from "../types/models";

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
  book: ApiBook;
  slot?: {
    id: string;
    row: number;
    column: number;
    shelf: {
      id: string;
      name: string;
    };
  } | null;
};

function parseArray(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapBook(item: ApiBook): Book {
  return {
    id: item.id,
    title: item.title,
    authors: parseArray(item.authorsText),
    categories: parseArray(item.categoriesText),
    isbn13: item.isbn13 ?? undefined
  };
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
        book: mapBook(slot.userBook.book)
      }
    }))
  };
}

export function ShelfEditorScreen() {
  const queryClient = useQueryClient();
  const accessToken = useSessionStore((state) => state.accessToken);
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(null);
  const [selectedUserBookId, setSelectedUserBookId] = useState<string | null>(null);
  const [targetRow, setTargetRow] = useState("1");
  const [targetColumn, setTargetColumn] = useState("");
  const [targetOrientation, setTargetOrientation] = useState<"spine" | "cover">("spine");
  const [busy, setBusy] = useState(false);
  const [removeBusy, setRemoveBusy] = useState<string | null>(null);

  const { data: shelves = [] } = useQuery({
    queryKey: ["shelves"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiShelf[]>("/shelves");
      return response.data.map(mapShelf);
    }
  });

  const { data: ownedBooks = [] } = useQuery({
    queryKey: ["books-owned"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiOwnedBook[]>("/books");
      return response.data;
    }
  });

  useEffect(() => {
    if (!selectedShelfId && shelves.length > 0) {
      setSelectedShelfId(shelves[0].id);
    }
  }, [selectedShelfId, shelves]);

  const selectedShelf = useMemo(
    () => shelves.find((shelf) => shelf.id === selectedShelfId) ?? null,
    [selectedShelfId, shelves]
  );

  const shelfBooks = selectedShelf?.slots ?? [];
  const moveCandidates = useMemo(
    () =>
      ownedBooks.filter(
        (item) => !item.slot || item.slot.shelf.id === selectedShelfId
      ),
    [ownedBooks, selectedShelfId]
  );

  useEffect(() => {
    if (!selectedUserBookId) {
      const firstUnplaced = moveCandidates.find((item) => !item.slot)?.id;
      const firstPlacedOnShelf = shelfBooks[0]?.userBook.id;
      setSelectedUserBookId(firstUnplaced ?? firstPlacedOnShelf ?? null);
      return;
    }

    const stillExists = moveCandidates.some((item) => item.id === selectedUserBookId);
    if (!stillExists) {
      setSelectedUserBookId(moveCandidates[0]?.id ?? null);
    }
  }, [moveCandidates, selectedUserBookId, shelfBooks]);

  const invalidateData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["shelves"] }),
      queryClient.invalidateQueries({ queryKey: ["books-owned"] })
    ]);
  };

  const placeBook = async () => {
    if (!selectedShelf || !selectedUserBookId) {
      return;
    }

    const row = Number.parseInt(targetRow, 10);
    const column = targetColumn.trim() ? Number.parseInt(targetColumn, 10) : undefined;

    if (Number.isNaN(row) || (column !== undefined && Number.isNaN(column))) {
      Alert.alert("Invalid position", "Row must be a number. Column is optional.");
      return;
    }

    try {
      setBusy(true);
      await api.post(`/shelves/${selectedShelf.id}/place`, {
        userBookId: selectedUserBookId,
        row,
        column,
        orientation: targetOrientation
      });
      await invalidateData();
      Alert.alert("Placed", "Book position has been updated.");
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Unknown error";
      Alert.alert("Move failed", `Could not update placement.\n\n${details}`);
    } finally {
      setBusy(false);
    }
  };

  const removeBook = (userBookId: string) => {
    if (!selectedShelf) {
      return;
    }

    Alert.alert("Remove from shelf", "This book will be taken off the current shelf.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              setRemoveBusy(userBookId);
              await api.delete(`/shelves/${selectedShelf.id}/slots/${userBookId}`);
              await invalidateData();

              if (selectedUserBookId === userBookId) {
                setSelectedUserBookId(ownedBooks.find((item) => !item.slot)?.id ?? null);
              }
            } catch (error) {
              const details = axios.isAxiosError(error)
                ? error.response?.data?.message ?? error.message
                : "Unknown error";
              Alert.alert("Remove failed", `Could not remove the book.\n\n${details}`);
            } finally {
              setRemoveBusy(null);
            }
          })();
        }
      }
    ]);
  };

  const deleteBookFromCollection = (userBookId: string) => {
    Alert.alert("Delete from collection", "This book will be removed completely.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void (async () => {
            try {
              setRemoveBusy(userBookId);
              await api.delete(`/books/${userBookId}`);
              await invalidateData();

              if (selectedUserBookId === userBookId) {
                setSelectedUserBookId(null);
              }
            } catch (error) {
              const details = axios.isAxiosError(error)
                ? error.response?.data?.message ?? error.message
                : "Unknown error";
              Alert.alert("Delete failed", `Could not delete the book.\n\n${details}`);
            } finally {
              setRemoveBusy(null);
            }
          })();
        }
      }
    ]);
  };

  return (
    <ScreenShell
      title="Shelf Editor"
      subtitle="Drag-and-drop is not wired yet, but you can move books by picking a row and column, or remove them from the shelf entirely."
    >
      <View style={styles.panel}>
        <Text style={styles.heading}>Select shelf</Text>
        <View style={styles.chipsRow}>
          {shelves.map((shelf) => {
            const active = shelf.id === selectedShelfId;

            return (
              <Pressable
                key={shelf.id}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedShelfId(shelf.id)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {shelf.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {selectedShelf ? (
        <>
          <BookshelfGrid shelf={selectedShelf} highlightedBookId={selectedUserBookId ?? undefined} />

          <View style={styles.panel}>
            <Text style={styles.heading}>Placed books</Text>
            {shelfBooks.length === 0 ? (
              <Text style={styles.copy}>This shelf is empty. Select any owned book below to place it.</Text>
            ) : (
              shelfBooks.map((slot) => {
                const active = slot.userBook.id === selectedUserBookId;

                return (
                  <View key={slot.id ?? `${slot.row}:${slot.column}`} style={styles.bookRow}>
                    <Pressable
                      style={[styles.bookCard, active && styles.bookCardActive]}
                      onPress={() => {
                        setSelectedUserBookId(slot.userBook.id);
                        setTargetRow(String(slot.row));
                        setTargetColumn(String(slot.column));
                        setTargetOrientation(slot.orientation);
                      }}
                    >
                      <Text style={styles.bookTitle}>{slot.userBook.book.title}</Text>
                      <Text style={styles.bookMeta}>
                        Row {slot.row}, column {slot.column} · {slot.orientation}
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[styles.removeButton, removeBusy === slot.userBook.id && styles.disabled]}
                      disabled={removeBusy === slot.userBook.id}
                      onPress={() => removeBook(slot.userBook.id)}
                    >
                      <Text style={styles.removeButtonLabel}>
                        {removeBusy === slot.userBook.id ? "Removing..." : "Remove"}
                      </Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.panel}>
            <Text style={styles.heading}>Move or place book</Text>
            <Text style={styles.copy}>Only unplaced books and books on this shelf are listed. Leave column empty to append at the end of the row.</Text>

            <View style={styles.chipsRow}>
              {moveCandidates.map((item) => {
                const active = item.id === selectedUserBookId;
                const placement = item.slot
                  ? `${item.slot.shelf.name} · ${item.slot.row}:${item.slot.column}`
                  : "Unplaced";

                return (
                  <Pressable
                    key={item.id}
                    style={[styles.bookSelector, active && styles.bookSelectorActive]}
                    onPress={() => setSelectedUserBookId(item.id)}
                  >
                    <Text style={styles.bookSelectorTitle}>{item.book.title}</Text>
                    <Text style={styles.bookSelectorMeta}>{placement}</Text>
                    <Pressable
                      style={[styles.removeButton, removeBusy === item.id && styles.disabled]}
                      disabled={removeBusy === item.id}
                      onPress={() => deleteBookFromCollection(item.id)}
                    >
                      <Text style={styles.removeButtonLabel}>
                        {removeBusy === item.id ? "Deleting..." : "Delete from collection"}
                      </Text>
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.inputRow}>
              <TextInput
                style={[styles.input, styles.flexInput]}
                value={targetRow}
                onChangeText={setTargetRow}
                placeholder="Row"
                placeholderTextColor={palette.muted}
                keyboardType="number-pad"
              />
              <TextInput
                style={[styles.input, styles.flexInput]}
                value={targetColumn}
                onChangeText={setTargetColumn}
                placeholder="Column (optional)"
                placeholderTextColor={palette.muted}
                keyboardType="number-pad"
              />
            </View>

            <View style={styles.chipsRow}>
              {(["spine", "cover"] as const).map((orientation) => (
                <Pressable
                  key={orientation}
                  style={[
                    styles.chip,
                    targetOrientation === orientation && styles.chipActive
                  ]}
                  onPress={() => setTargetOrientation(orientation)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      targetOrientation === orientation && styles.chipTextActive
                    ]}
                  >
                    {orientation}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={[styles.primaryButton, (!selectedShelf || busy || !selectedUserBookId) && styles.disabled]}
              disabled={!selectedShelf || busy || !selectedUserBookId}
              onPress={() => void placeBook()}
            >
              <Text style={styles.primaryButtonLabel}>{busy ? "Saving..." : "Move / Place"}</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.copy}>Create a shelf first, then come back here to arrange books.</Text>
        </View>
      )}

    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: palette.paper,
    borderRadius: 24,
    padding: 18,
    gap: 12
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
    color: palette.ink
  },
  copy: {
    color: palette.muted,
    lineHeight: 21
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  chip: {
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  chipActive: {
    backgroundColor: palette.woodDark,
    borderColor: palette.woodDark
  },
  chipText: {
    color: palette.ink,
    fontWeight: "700"
  },
  chipTextActive: {
    color: "white"
  },
  bookRow: {
    gap: 8
  },
  bookCard: {
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 12,
    gap: 4
  },
  bookCardActive: {
    borderColor: palette.woodDark,
    backgroundColor: "#FFF6EA"
  },
  bookTitle: {
    color: palette.ink,
    fontWeight: "800"
  },
  bookMeta: {
    color: palette.muted,
    fontSize: 12
  },
  removeButton: {
    alignSelf: "flex-start",
    backgroundColor: "#FFF1F1",
    borderWidth: 1,
    borderColor: "#E5A4A4",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  removeButtonLabel: {
    color: "#9B2C2C",
    fontWeight: "700"
  },
  bookSelector: {
    minWidth: 150,
    maxWidth: 220,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 16,
    backgroundColor: "#fff",
    padding: 12,
    gap: 4
  },
  bookSelectorActive: {
    borderColor: palette.woodDark,
    backgroundColor: "#FFF6EA"
  },
  bookSelectorTitle: {
    color: palette.ink,
    fontWeight: "800"
  },
  bookSelectorMeta: {
    color: palette.muted,
    fontSize: 12
  },
  inputRow: {
    flexDirection: "row",
    gap: 10
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: palette.ink
  },
  flexInput: {
    flex: 1
  },
  primaryButton: {
    alignSelf: "flex-start",
    backgroundColor: palette.woodDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  primaryButtonLabel: {
    color: "white",
    fontWeight: "700"
  },
  disabled: {
    opacity: 0.5
  }
});