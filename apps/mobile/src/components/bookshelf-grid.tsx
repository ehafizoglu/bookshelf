import { Pressable, StyleSheet, Text, View } from "react-native";
import { Shelf } from "../types/models";
import { BookSpine } from "./book-spine";
import { palette } from "../theme/palette";

type Props = {
  shelf: Shelf;
  highlightedBookId?: string;
  onSelectBook?: (userBookId: string) => void;
};

export function BookshelfGrid({ shelf, highlightedBookId, onSelectBook }: Props) {
  const slots = Array.isArray(shelf.slots) ? shelf.slots : [];
  const hasAnyBook = slots.length > 0;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>{shelf.name}</Text>
      <Text style={styles.meta}>
        {shelf.room ?? "Custom Shelf"} · {shelf.rows} rows · horizontal order is unlimited
      </Text>
      <View style={styles.shelfBody}>
        {Array.from({ length: shelf.rows }).map((_, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {slots
              .filter((slot) => slot.row === rowIndex + 1)
              .sort((left, right) => left.column - right.column)
              .map((slot) => (
                <Pressable
                  key={slot.id ?? `${slot.row}:${slot.column}`}
                  style={[
                    styles.cell,
                    slot.userBook.id === highlightedBookId && styles.highlight
                  ]}
                  onPress={() => onSelectBook?.(slot.userBook.id)}
                >
                  <BookSpine
                    title={slot.userBook.book.title}
                    author={slot.userBook.book.authors?.[0] ?? "No author listed"}
                    pageCount={slot.userBook.book.pageCount}
                    coverImageUrl={slot.userBook.book.coverImageUrl}
                    accent={
                      slot.userBook.id === highlightedBookId
                        ? palette.success
                        : palette.accent
                    }
                  />
                </Pressable>
              ))}
          </View>
        ))}
        {!hasAnyBook ? <Text style={styles.emptyShelfText}>This shelf is currently empty.</Text> : null}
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
    justifyContent: "flex-start",
    alignItems: "flex-end",
    gap: 8,
    borderBottomWidth: 12,
    borderBottomColor: palette.woodMid,
    paddingBottom: 8,
    minHeight: 146
  },
  cell: {
    minHeight: 132,
    alignItems: "center",
    justifyContent: "flex-end"
  },
  highlight: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 16
  },
  emptyShelfText: {
    color: "rgba(255,255,255,0.82)",
    fontWeight: "700",
    alignSelf: "center",
    paddingVertical: 8
  }
});
