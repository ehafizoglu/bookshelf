import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import axios from "axios";
import { api } from "../api/client";
import { ScreenShell } from "../components/screen-shell";
import { palette } from "../theme/palette";

type ScanResult = {
  status: "owned" | "not-owned" | "not-found";
  userBookId?: string;
  book: {
    title: string;
    authors?: string[];
    isbn13?: string;
    coverImageUrl?: string;
    publisher?: string;
    description?: string;
  } | null;
  location: {
    shelfName: string;
    row: number;
    column: number;
  } | null;
};

type ShelfChoice = {
  id: string;
  name: string;
  rows: number;
  columns: number;
};

export function ScanScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [isbn, setIsbn] = useState("");
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerLocked, setScannerLocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pendingBook, setPendingBook] = useState<ScanResult["book"]>(null);
  const [pendingUserBookId, setPendingUserBookId] = useState<string | null>(null);
  const [ownedModalOpen, setOwnedModalOpen] = useState(false);
  const [ownedMessage, setOwnedMessage] = useState("");
  const [ownedPlacementMode, setOwnedPlacementMode] = useState(false);
  const [selectedShelfId, setSelectedShelfId] = useState<string | null>(null);
  const [placeRow, setPlaceRow] = useState("1");
  const [placeColumn, setPlaceColumn] = useState("");
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [acquiredFrom, setAcquiredFrom] = useState("");
  const [acquiredAt, setAcquiredAt] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [purchaseNotes, setPurchaseNotes] = useState("");
  const [purchaseShelfId, setPurchaseShelfId] = useState<string | null>(null);
  const [purchaseRow, setPurchaseRow] = useState("1");
  const [purchaseColumn, setPurchaseColumn] = useState("");

  const { data: shelves = [] } = useQuery({
    queryKey: ["shelves"],
    queryFn: async () => {
      const response = await api.get<ShelfChoice[]>("/shelves");
      return response.data;
    }
  });

  const sanitizeIsbn = (raw: string) => raw.replace(/[^0-9Xx]/g, "").toUpperCase();

  const openScanner = async () => {
    const granted = permission?.granted
      ? true
      : (await requestPermission()).granted;

    if (!granted) {
      Alert.alert(
        "Camera access needed",
        "Grant camera permission to scan ISBN barcodes."
      );
      return;
    }

    setScannerLocked(false);
    setScannerOpen(true);
  };

  const resetPurchaseForm = () => {
    setAcquiredFrom("");
    setPurchaseNotes("");
    setAcquiredAt(new Date().toISOString().slice(0, 10));
    setPurchaseShelfId(shelves[0]?.id ?? null);
    setPurchaseRow("1");
    setPurchaseColumn("1");
  };

  const saveToWishlist = async (result: NonNullable<ScanResult["book"]>) => {
    try {
      await api.post("/wishlist", {
        title: result.title,
        authors: result.authors?.length ? result.authors : ["Unknown"],
        isbn13: result.isbn13,
        coverImageUrl: result.coverImageUrl,
        publisher: result.publisher,
        description: result.description,
        priority: 3
      });

      Alert.alert("Saved", "Book has been added to your wishlist.");
      await queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      setPendingBook(null);
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Unknown error";
      Alert.alert("Wishlist failed", `Could not save wishlist item.\n\n${details}`);
    }
  };

  const saveAsOwned = async (result: NonNullable<ScanResult["book"]>) => {
    try {
      const shelfId = purchaseShelfId ?? shelves[0]?.id ?? null;
      const row = Number.parseInt(purchaseRow, 10);
      const column = purchaseColumn.trim()
        ? Number.parseInt(purchaseColumn, 10)
        : undefined;

      if (!shelfId) {
        Alert.alert("Shelf needed", "Create at least one shelf before adding the book.");
        return;
      }

      if (Number.isNaN(row) || (column !== undefined && Number.isNaN(column))) {
        Alert.alert("Invalid placement", "Row must be valid. Column is optional.");
        return;
      }

      const created = await api.post<{ id: string }>("/books", {
        title: result.title,
        authors: result.authors?.length ? result.authors : ["Unknown"],
        isbn13: result.isbn13,
        coverImageUrl: result.coverImageUrl,
        publisher: result.publisher,
        description: result.description,
        acquiredAt: acquiredAt
          ? new Date(`${acquiredAt}T12:00:00`).toISOString()
          : undefined,
        acquiredFrom: acquiredFrom.trim() || undefined,
        notes: purchaseNotes.trim() || undefined
      });

      await api.post(`/shelves/${shelfId}/place`, {
        userBookId: created.data.id,
        row,
        column,
        orientation: "spine"
      });

      Alert.alert(
        "Added to collection",
        "Book was saved as owned with purchase details and placed on a shelf."
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["books-owned"] }),
        queryClient.invalidateQueries({ queryKey: ["shelves"] })
      ]);
      setPendingBook(null);
      setPendingUserBookId(null);
      resetPurchaseForm();
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Unknown error";
      Alert.alert("Save failed", `Could not add to collection.\n\n${details}`);
    }
  };

  const handleLookup = async (isbnValue = isbn) => {
    const normalizedIsbn = sanitizeIsbn(isbnValue);

    if (!normalizedIsbn) {
      Alert.alert("Invalid ISBN", "Please scan again or enter a valid ISBN.");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post<ScanResult>("/scan/isbn", {
        isbn: normalizedIsbn
      });

      const result = response.data;

      if (result.status === "owned" && result.book) {
        const location = result.location
          ? `${result.location.shelfName}, row ${result.location.row}, column ${result.location.column}`
          : "your collection, but it is not placed on a shelf yet";

        setOwnedMessage(`${result.book.title} is in ${location}.`);
        setPendingUserBookId(result.userBookId ?? null);
        setOwnedModalOpen(true);
        return;
      }

      if (result.status === "not-owned" && result.book) {
        setPendingBook(result.book);
        setDecisionModalOpen(true);
        return;
      }

      Alert.alert(
        "Not found",
        "No metadata found for this ISBN. Try another barcode or type the title in Finder."
      );
    } catch (error) {
      const details = axios.isAxiosError(error)
        ? error.response?.data?.message ?? error.message
        : "Unknown error";
      Alert.alert("Lookup failed", `Could not scan via API.\n\n${details}`);
    } finally {
      setLoading(false);
    }
  };

  const onBarcodeScanned = ({ data }: { data: string }) => {
    if (scannerLocked) {
      return;
    }

    setScannerLocked(true);
    const parsed = sanitizeIsbn(data);
    setScannerOpen(false);
    setIsbn(parsed);

    if (!parsed) {
      Alert.alert("Unreadable barcode", "Try holding the camera closer and steady.");
      return;
    }

    // Scan sonrası kullanıcıdan ek aksiyon beklemeden ownership kontrolünü otomatik çalıştır.
    void handleLookup(parsed);
  };

  return (
    <ScreenShell
      title="Scan First"
      subtitle="The fastest path starts with a barcode. If we know it, we tell you instantly whether it is already on one of your shelves."
    >
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Barcode Flow</Text>
        <Text style={styles.copy}>
          Use the camera to read ISBN barcodes, then fetch details and offer to save not-owned books.
        </Text>
        <Pressable style={styles.secondaryButton} onPress={openScanner}>
          <Text style={styles.secondaryButtonLabel}>Open camera scanner</Text>
        </Pressable>
        {scannerOpen ? (
          <View style={styles.scannerContainer}>
            <CameraView
              onBarcodeScanned={onBarcodeScanned}
              style={StyleSheet.absoluteFillObject}
              barcodeScannerSettings={{
                barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128"]
              }}
            />
            <View style={styles.scannerOverlay}>
              <Text style={styles.overlayText}>Align the ISBN barcode inside the frame</Text>
              <Pressable
                style={[styles.secondaryButton, styles.closeButton]}
                onPress={() => setScannerOpen(false)}
              >
                <Text style={styles.secondaryButtonLabel}>Close camera</Text>
              </Pressable>
            </View>
          </View>
        ) : permission && !permission.granted ? (
          <Text style={styles.permissionWarning}>
            Camera permission is blocked. Enable it from your phone settings.
          </Text>
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Enter or paste ISBN"
          placeholderTextColor={palette.muted}
          value={isbn}
          onChangeText={setIsbn}
          keyboardType="number-pad"
        />
        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={() => {
            void handleLookup();
          }}
          disabled={loading}
        >
          <Text style={styles.buttonLabel}>{loading ? "Checking..." : "Check ownership"}</Text>
        </Pressable>
      </View>
      <View style={styles.panel}>
        <Text style={styles.sectionTitle}>Fallbacks</Text>
        <Text style={styles.copy}>1. Manual search by title or author.</Text>
        <Text style={styles.copy}>2. OCR cover text extraction for hard-to-read barcodes.</Text>
        <Text style={styles.copy}>3. Save to wishlist if you are browsing in a store.</Text>
      </View>

      <Modal
        animationType="fade"
        transparent
        visible={decisionModalOpen}
        onRequestClose={() => {
          if (!decisionBusy) {
            setDecisionModalOpen(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Not in collection</Text>
            <Text style={styles.copy}>
              {pendingBook
                ? `${pendingBook.title} was found online. What would you like to do?`
                : "Book was found online. What would you like to do?"}
            </Text>

            <View style={styles.modalActionsColumn}>
              <Pressable
                style={[styles.button, decisionBusy && styles.buttonDisabled]}
                disabled={decisionBusy}
                onPress={() => {
                  if (!pendingBook) {
                    return;
                  }

                  resetPurchaseForm();
                  setDecisionBusy(true);
                  setDecisionModalOpen(false);
                  setPurchaseModalOpen(true);
                  setDecisionBusy(false);
                }}
              >
                <Text style={styles.buttonLabel}>I bought it</Text>
              </Pressable>

              <Pressable
                style={[styles.secondaryButton, decisionBusy && styles.buttonDisabled]}
                disabled={decisionBusy}
                onPress={() => {
                  if (!pendingBook) {
                    return;
                  }

                  setDecisionBusy(true);
                  setDecisionModalOpen(false);
                  void saveToWishlist(pendingBook).finally(() => {
                    setDecisionBusy(false);
                  });
                }}
              >
                <Text style={styles.secondaryButtonLabel}>Save to wishlist</Text>
              </Pressable>

              <Pressable
                style={styles.secondaryButton}
                disabled={decisionBusy}
                onPress={() => {
                  setDecisionModalOpen(false);
                  setPendingBook(null);
                }}
              >
                <Text style={styles.secondaryButtonLabel}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent
        visible={purchaseModalOpen}
        onRequestClose={() => setPurchaseModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add as purchased</Text>
            <Text style={styles.copy}>
              Save purchase details and choose the shelf position before adding this scanned book.
            </Text>

            <TextInput
              style={styles.input}
              value={acquiredFrom}
              onChangeText={setAcquiredFrom}
              placeholder="Purchase place (e.g. D&R, Amazon)"
              placeholderTextColor={palette.muted}
            />
            <TextInput
              style={styles.input}
              value={acquiredAt}
              onChangeText={setAcquiredAt}
              placeholder="Purchase date (YYYY-MM-DD)"
              placeholderTextColor={palette.muted}
            />
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={purchaseNotes}
              onChangeText={setPurchaseNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={palette.muted}
              multiline
            />

            <Text style={styles.sectionLabel}>Place on shelf</Text>
            <View style={styles.shelfChoiceRow}>
              {shelves.map((shelf) => (
                <Pressable
                  key={shelf.id}
                  style={[
                    styles.shelfChoice,
                    purchaseShelfId === shelf.id && styles.shelfChoiceActive
                  ]}
                  onPress={() => setPurchaseShelfId(shelf.id)}
                >
                  <Text
                    style={[
                      styles.shelfChoiceLabel,
                      purchaseShelfId === shelf.id && styles.shelfChoiceLabelActive
                    ]}
                  >
                    {shelf.name}
                  </Text>
                  <Text style={styles.shelfChoiceMeta}>{shelf.rows} x {shelf.columns}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TextInput
                style={[styles.input, styles.flexInput]}
                value={purchaseRow}
                onChangeText={setPurchaseRow}
                keyboardType="number-pad"
                placeholder="Row"
                placeholderTextColor={palette.muted}
              />
              <TextInput
                style={[styles.input, styles.flexInput]}
                value={purchaseColumn}
                onChangeText={setPurchaseColumn}
                keyboardType="number-pad"
                placeholder="Column (optional)"
                placeholderTextColor={palette.muted}
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => {
                  setPurchaseModalOpen(false);
                  setPendingBook(null);
                  resetPurchaseForm();
                }}
              >
                <Text style={styles.secondaryButtonLabel}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.button}
                onPress={() => {
                  if (!pendingBook) {
                    return;
                  }

                  setPurchaseModalOpen(false);
                  void saveAsOwned(pendingBook);
                }}
              >
                <Text style={styles.buttonLabel}>Add to collection</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={ownedModalOpen}
        onRequestClose={() => setOwnedModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Already owned</Text>
            <Text style={styles.copy}>{ownedMessage}</Text>
            <View style={styles.modalActionsColumn}>
              <Pressable
                style={styles.button}
                onPress={() => {
                  setOwnedModalOpen(false);
                  if (ownedMessage.includes("not placed on a shelf yet")) {
                    const fallbackShelf = shelves[0];
                    setSelectedShelfId(fallbackShelf?.id ?? null);
                    setPlaceRow("1");
                    setPlaceColumn("");
                    setOwnedPlacementMode(true);
                    return;
                  }

                  navigation.navigate("Shelves");
                }}
              >
                <Text style={styles.buttonLabel}>
                  {ownedMessage.includes("not placed on a shelf yet")
                    ? "Place on shelf"
                    : "Go to shelves"}
                </Text>
              </Pressable>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => setOwnedModalOpen(false)}
              >
                <Text style={styles.secondaryButtonLabel}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        transparent
        visible={ownedPlacementMode}
        onRequestClose={() => setOwnedPlacementMode(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Place on shelf</Text>
            <Text style={styles.copy}>Pick a shelf, row, and column for this book.</Text>

            <View style={styles.shelfChoiceRow}>
              {shelves.map((shelf) => (
                <Pressable
                  key={shelf.id}
                  style={[
                    styles.shelfChoice,
                    selectedShelfId === shelf.id && styles.shelfChoiceActive
                  ]}
                  onPress={() => setSelectedShelfId(shelf.id)}
                >
                  <Text
                    style={[
                      styles.shelfChoiceLabel,
                      selectedShelfId === shelf.id && styles.shelfChoiceLabelActive
                    ]}
                  >
                    {shelf.name}
                  </Text>
                  <Text style={styles.shelfChoiceMeta}>{shelf.rows} x {shelf.columns}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              style={styles.input}
              value={placeRow}
              onChangeText={setPlaceRow}
              keyboardType="number-pad"
              placeholder="Row"
              placeholderTextColor={palette.muted}
            />
            <TextInput
              style={styles.input}
              value={placeColumn}
              onChangeText={setPlaceColumn}
              keyboardType="number-pad"
              placeholder="Column (optional)"
              placeholderTextColor={palette.muted}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => {
                  setOwnedPlacementMode(false);
                  setPendingUserBookId(null);
                }}
              >
                <Text style={styles.secondaryButtonLabel}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.button}
                onPress={() => {
                  const shelfId = selectedShelfId ?? shelves[0]?.id;
                  const userBookId = pendingUserBookId;
                  const row = Number.parseInt(placeRow, 10);
                  const column = placeColumn.trim()
                    ? Number.parseInt(placeColumn, 10)
                    : undefined;

                  if (!shelfId || !userBookId || Number.isNaN(row) || (column !== undefined && Number.isNaN(column))) {
                    Alert.alert("Invalid placement", "Pick a shelf, valid row, and optional valid column.");
                    return;
                  }

                  setOwnedPlacementMode(false);
                  void (async () => {
                    try {
                      await api.post(`/shelves/${shelfId}/place`, {
                        userBookId,
                        row,
                        column,
                        orientation: "spine"
                      });

                      await Promise.all([
                        queryClient.invalidateQueries({ queryKey: ["books-owned"] }),
                        queryClient.invalidateQueries({ queryKey: ["shelves"] })
                      ]);

                      setPendingUserBookId(null);
                      navigation.navigate("Shelves");
                    } catch (error) {
                      const details = axios.isAxiosError(error)
                        ? error.response?.data?.message ?? error.message
                        : "Unknown error";
                      Alert.alert("Placement failed", `Could not place book.\n\n${details}`);
                    }
                  })();
                }}
              >
                <Text style={styles.buttonLabel}>Place book</Text>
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
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: palette.ink
  },
  copy: {
    color: palette.muted,
    lineHeight: 21
  },
  scannerContainer: {
    height: 260,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#000"
  },
  scannerOverlay: {
    flex: 1,
    justifyContent: "space-between",
    padding: 12,
    backgroundColor: "rgba(0,0,0,0.22)"
  },
  overlayText: {
    color: "#fff",
    fontWeight: "700"
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  button: {
    backgroundColor: palette.woodDark,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center"
  },
  buttonDisabled: {
    opacity: 0.6
  },
  buttonLabel: {
    color: "white",
    fontWeight: "700"
  },
  secondaryButton: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center"
  },
  secondaryButtonLabel: {
    color: palette.ink,
    fontWeight: "700"
  },
  closeButton: {
    backgroundColor: "rgba(255,255,255,0.95)"
  },
  permissionWarning: {
    color: "#9B2C2C",
    fontWeight: "600"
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
    fontWeight: "800",
    color: palette.ink
  },
  sectionLabel: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: "700"
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: "top"
  },
  flexInput: {
    flex: 1
  },
  modalActions: {
    flexDirection: "row",
    gap: 10
  },
  modalActionsColumn: {
    gap: 10
  },
  shelfChoiceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  shelfChoice: {
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 92,
    backgroundColor: "#fff"
  },
  shelfChoiceActive: {
    borderColor: palette.woodDark,
    backgroundColor: "#F7EFE6"
  },
  shelfChoiceLabel: {
    color: palette.ink,
    fontWeight: "700"
  },
  shelfChoiceLabelActive: {
    color: palette.woodDark
  },
  shelfChoiceMeta: {
    color: palette.muted,
    fontSize: 12,
    marginTop: 2
  }
});
