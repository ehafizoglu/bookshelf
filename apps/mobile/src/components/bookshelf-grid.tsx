import { StyleSheet, Text, View } from "react-native";
import { Shelf } from "../types/models";
import { BookSpine } from "./book-spine";
import { palette } from "../theme/palette";

type Props = {
  shelf: Shelf;
  highlightedBookId?: string;
};

export function BookshelfGrid({ shelf, highlightedBookId }: Props) {
  const slots = Array.isArray(shelf.slots) ? shelf.slots : [];
  const slotMap = new Map(slots.map((slot) => [`${slot.row}:${slot.column}`, slot]));
  const maxPlacedColumn = slots.reduce(
    (max, slot) => Math.max(max, slot.column),
    0
  );
  const columnsToRender = Math.max(maxPlacedColumn, 1);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>{shelf.name}</Text>
      <Text style={styles.meta}>
        {shelf.room ?? "Custom Shelf"} · {shelf.rows} rows · horizontal order is unlimited
      </Text>
      <View style={styles.shelfBody}>
        {Array.from({ length: shelf.rows }).map((_, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {Array.from({ length: columnsToRender }).map((__, columnIndex) => {
              const key = `${rowIndex + 1}:${columnIndex + 1}`;
              const slot = slotMap.get(key);

              return (
                <View
                  key={key}
                  style={[
                    styles.cell,
                    slot?.userBook.id === highlightedBookId && styles.highlight
                  ]}
                >
                  {slot ? (
                    <BookSpine
                      title={slot.userBook.book.title}
                      author={slot.userBook.book.authors?.[0] ?? "Unknown"}
                      accent={
                        slot.userBook.id === highlightedBookId
                          ? palette.success
                          : palette.accent
                      }
                    />
                  ) : (
                    <View style={styles.emptySlot} />
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: palette.paper,
    borderRadius: 24,
    padding: 16,
    gap: 12
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: palette.ink
  },
  meta: {
    color: palette.muted
  },
  shelfBody: {
    backgroundColor: palette.woodDark,
    padding: 10,
    borderRadius: 20,
    gap: 14
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    borderBottomWidth: 12,
    borderBottomColor: palette.woodMid,
    paddingBottom: 8
  },
  cell: {
    flex: 1,
    minHeight: 144,
    alignItems: "center",
    justifyContent: "flex-end"
  },
  emptySlot: {
    width: 32,
    height: 120,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderStyle: "dashed"
  },
  highlight: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16
  }
});
