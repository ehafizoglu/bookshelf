import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "@react-navigation/native";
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
  coverImageUrl?: string | null;
  isbn13?: string | null;
  publisher?: string | null;
  pageCount?: number | null;
  publishedDate?: string | null;
  language?: string | null;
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
      acquiredAt?: string | null;
      acquiredPrice?: number | null;
      acquiredFrom?: string | null;
      notes?: string | null;
      book: ApiBook;
    };
  }>;
};

type ApiOwnedBook = {
  id: string;
  acquiredAt?: string | null;
  acquiredPrice?: number | null;
  acquiredFrom?: string | null;
  notes?: string | null;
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
    coverImageUrl: item.coverImageUrl ?? undefined,
    isbn13: item.isbn13 ?? undefined,
    publisher: item.publisher ?? undefined,
    pageCount: item.pageCount ?? undefined,
    publishedDate: item.publishedDate ?? undefined,
    language: item.language ?? undefined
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
        acquiredAt: slot.userBook.acquiredAt ?? undefined,
        acquiredPrice: slot.userBook.acquiredPrice ?? undefined,
        acquiredFrom: slot.userBook.acquiredFrom ?? undefined,
        notes: slot.userBook.notes ?? undefined,
        book: mapBook(slot.userBook.book)
      }
    }))
  };
}

export function ShelfEditorScreen() {
  const route = useRoute<any>();
  const queryClient = useQueryClient();
  const accessToken = useSessionStore((state) => state.accessToken);
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(null);
  const [selectedUserBookId, setSelectedUserBookId] = useState<string | null>(null);
  const [targetRow, setTargetRow] = useState("1");
  const [targetColumn, setTargetColumn] = useState("");
  const [busy, setBusy] = useState(false);
  const [removeBusy, setRemoveBusy] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUserBookId, setEditingUserBookId] = useState<string | null>(null);
  const [editAcquiredAt, setEditAcquiredAt] = useState("");
  const [editAcquiredPrice, setEditAcquiredPrice] = useState("");
  const [editPageCount, setEditPageCount] = useState("");
  const [editAcquiredFrom, setEditAcquiredFrom] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  useEffect(() => {
    const targetShelfId = route.params?.shelfId as string | undefined;
    const targetUserBookId = route.params?.userBookId as string | undefined;

    if (targetShelfId) {
      setSelectedShelfId(targetShelfId);
    }

    if (targetUserBookId) {
      setSelectedUserBookId(targetUserBookId);
    }
  }, [route.params]);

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

  const getPlacementSuggestion = (shelfId?: string | null) => {
    const shelf = shelves.find((item) => item.id === shelfId) ?? null;

    if (!shelf) {
      return { row: "1", column: "" };
    }

    const firstRow = Math.max(1, Math.min(shelf.rows, 1));
    const rowSlots = shelf.slots.filter((slot) => slot.row === firstRow);
    const nextColumn = rowSlots.reduce((max, slot) => Math.max(max, slot.column), 0) + 1;

    return {
      row: String(firstRow),
      column: String(nextColumn)
    };
  };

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

  const formatDateForInput = (value?: string | null) => {
    if (!value) {
      return "";
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return "";
    }

    return parsed.toISOString().slice(0, 10);
  };

  const openEditBookModal = (bookId: string) => {
    const current = ownedBooks.find((item) => item.id === bookId);

    if (!current) {
      return;
    }

    setEditingUserBookId(bookId);
    setEditAcquiredAt(formatDateForInput(current.acquiredAt));
    setEditAcquiredPrice(
      typeof current.acquiredPrice === "number" ? String(current.acquiredPrice) : ""
    );
    setEditPageCount(
      typeof current.book.pageCount === "number" ? String(current.book.pageCount) : ""
    );
    setEditAcquiredFrom(current.acquiredFrom ?? "");
    setEditNotes(current.notes ?? "");
    setEditModalOpen(true);
  };

  const saveBookDetails = async () => {
    if (!editingUserBookId) {
      return;
    }

    try {
      const parsedPrice = editAcquiredPrice.trim()
        ? Number.parseFloat(editAcquiredPrice.replace(",", "."))
        : null;

      if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
        Alert.alert("Invalid price", "Price must be a valid number greater than or equal to 0.");
        return;
      }

      const parsedPageCount = editPageCount.trim()
        ? Number.parseInt(editPageCount, 10)
        : null;

      if (parsedPageCount !== null && (Number.isNaN(parsedPageCount) || parsedPageCount < 1)) {
        Alert.alert("Invalid page count", "Page count must be a whole number greater than 0.");
        return;
      }

      setEditBusy(true);
      await api.patch(`/books/${editingUserBookId}`, {
        acquiredAt: editAcquiredAt
          ? new Date(`${editAcquiredAt}T12:00:00`).toISOString()
          : null,
        acquiredPrice: parsedPrice,
        pageCount: parsedPageCount,
        acquiredFrom: editAcquiredFrom.trim() || null,
        notes: editNotes.trim() || null
      });

      await invalidateData();
      setEditModalOpen(false);
      setEditingUserBookId(null);
      Alert.alert("Updated", "Book details have been saved.");
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Unknown error";
      Alert.alert("Update failed", `Could not update book details.\n\n${details}`);
    } finally {
      setEditBusy(false);
    }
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

    const placeWithOptionalReplace = async (allowReplace: boolean) => {
      await api.post(`/shelves/${selectedShelf.id}/place`, {
        userBookId: selectedUserBookId,
        row,
        column,
        allowReplace
      });
    };

    try {
      setBusy(true);
      await placeWithOptionalReplace(false);
      await invalidateData();
      Alert.alert("Placed", "Book position has been updated.");
    } catch (error) {
      const slotConflict =
        axios.isAxiosError(error) &&
        (error.response?.data as { code?: string; message?: string } | undefined)
          ?.code === "SLOT_OCCUPIED";

      if (slotConflict && column !== undefined) {
        const conflictMessage =
          (error as any)?.response?.data?.message ??
          `Row ${row}, column ${column} already has a book.`;

        Alert.alert("Column occupied", conflictMessage, [
          { text: "Cancel", style: "cancel" },
          {
            text: "Replace",
            style: "destructive",
            onPress: () => {
              void (async () => {
                try {
                  await placeWithOptionalReplace(true);
                  await invalidateData();
                  Alert.alert("Replaced", "Book replaced successfully.");
                } catch (replaceError) {
                  const replaceDetails = axios.isAxiosError(replaceError)
                    ? replaceError.response?.data?.message ?? replaceError.message
                    : "Unknown error";
                  Alert.alert("Replace failed", `Could not replace existing book.\n\n${replaceDetails}`);
                }
              })();
            }
          }
        ]);
        return;
      }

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
      {/* Explicit bottom spacer to guarantee Remove button is above floating tab bar */}
      <View style={{ height: 160 }} />

      {selectedShelf ? (
        <>
          <BookshelfGrid shelf={selectedShelf} highlightedBookId={selectedUserBookId ?? undefined} />

          <View style={styles.panel}>
            <Text style={styles.heading}>Move or place book</Text>
            <Text style={styles.copy}>Only unplaced books and books on this shelf are listed. Leave column empty to append at the end of the row.</Text>

            <View style={[styles.chipsRow, styles.bookSelectorList]}>
              {moveCandidates.map((item) => {
                const active = item.id === selectedUserBookId;
                const placement = item.slot
                  ? `${item.slot.shelf.name} · ${item.slot.row}:${item.slot.column}`
                  : "Unplaced";

                return (
                  <Pressable
                    key={item.id}
                    style={[styles.bookSelector, active && styles.bookSelectorActive]}
                    onPress={() => {
                      setSelectedUserBookId(item.id);

                      if (item.slot && item.slot.shelf.id === selectedShelfId) {
                        setTargetRow(String(item.slot.row));
                        setTargetColumn(String(item.slot.column));
                        return;
                      }

                      const suggestion = getPlacementSuggestion(selectedShelfId);
                      setTargetRow(suggestion.row);
                      setTargetColumn(suggestion.column);
                    }}
                  >
                    <Text style={styles.bookSelectorTitle}>{item.book.title}</Text>
                    <Text style={styles.bookSelectorMeta}>{placement}</Text>
                    <View style={styles.bookSelectorActions}>
                      <Pressable style={styles.editButton} onPress={() => openEditBookModal(item.id)}>
                        <Text style={styles.editButtonLabel}>Edit details</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.removeButton, removeBusy === item.id && styles.disabled]}
                        disabled={removeBusy === item.id}
                        onPress={() => deleteBookFromCollection(item.id)}
                      >
                        <Text style={styles.removeButtonLabel}>
                          {removeBusy === item.id ? "Deleting..." : "Delete"}
                        </Text>
                      </Pressable>
                    </View>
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

            <Pressable
              style={[styles.primaryButton, (!selectedShelf || busy || !selectedUserBookId) && styles.disabled]}
              disabled={!selectedShelf || busy || !selectedUserBookId}
              onPress={() => void placeBook()}
            >
              <Text style={styles.primaryButtonLabel}>{busy ? "Saving..." : "Move / Place"}</Text>
            </Pressable>
          </View>

          <View style={styles.panel}>
            <Text style={styles.heading}>Placed books</Text>
            {shelfBooks.length === 0 ? (
              <Text style={styles.copy}>This shelf is empty. Select any owned book above to place it.</Text>
            ) : (
              shelfBooks.map((slot) => {
                  return (
                    <View key={slot.id ?? `${slot.row}:${slot.column}`} style={styles.bookRow}>
                      <View style={styles.bookCard}>
                        <Text style={styles.bookTitle}>{slot.userBook.book.title}</Text>
                        <Text style={styles.bookMeta}>
                          Row {slot.row}, column {slot.column}
                        </Text>
                      </View>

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
        </>
      ) : (
        <View style={styles.panel}>
          <Text style={styles.copy}>Create a shelf first, then come back here to arrange books.</Text>
        </View>
      )}

      <Modal transparent visible={editModalOpen} onRequestClose={() => setEditModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.heading}>Edit book details</Text>
            <TextInput
              style={styles.input}
              value={editAcquiredAt}
              onChangeText={setEditAcquiredAt}
              placeholder="Purchase date (YYYY-MM-DD)"
              placeholderTextColor={palette.muted}
            />
            <TextInput
              style={styles.input}
              value={editAcquiredPrice}
              onChangeText={setEditAcquiredPrice}
              placeholder="Purchase price (₺)"
              placeholderTextColor={palette.muted}
              keyboardType="decimal-pad"
            />
            <TextInput
              style={styles.input}
              value={editPageCount}
              onChangeText={setEditPageCount}
              placeholder="Page count"
              placeholderTextColor={palette.muted}
              keyboardType="number-pad"
            />
            <TextInput
              style={styles.input}
              value={editAcquiredFrom}
              onChangeText={setEditAcquiredFrom}
              placeholder="Purchased from"
              placeholderTextColor={palette.muted}
            />
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder="Notes"
              placeholderTextColor={palette.muted}
              multiline
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.chip} onPress={() => setEditModalOpen(false)}>
                <Text style={styles.chipText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryButton, editBusy && styles.disabled]}
                disabled={editBusy}
                onPress={() => void saveBookDetails()}
              >
                <Text style={styles.primaryButtonLabel}>{editBusy ? "Saving..." : "Save"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
  bookSelectorActions: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    width: "100%"
  },
  bookSelectorList: {
    width: "100%"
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
  editButton: {
    alignSelf: "flex-start",
    backgroundColor: "#F5F2FF",
    borderWidth: 1,
    borderColor: "#C9B8FF",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  editButtonLabel: {
    color: "#4C2E8F",
    fontWeight: "700"
  },
  bookSelector: {
    width: "100%",
    minWidth: 0,
    maxWidth: "100%",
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
  notesInput: {
    minHeight: 92,
    textAlignVertical: "top"
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8
  },
  disabled: {
    opacity: 0.5
  }
});