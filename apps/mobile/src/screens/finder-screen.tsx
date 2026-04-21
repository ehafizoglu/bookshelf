import { useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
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

export function FinderScreen() {
  const accessToken = useSessionStore((state) => state.accessToken);
  const [query, setQuery] = useState("");

  const { data: shelves = [] } = useQuery({
    queryKey: ["shelves"],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const response = await api.get<ApiShelf[]>("/shelves");
      return response.data.map(mapShelf);
    }
  });

  const match = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return null;
    }

    for (const shelf of shelves) {
      for (const slot of shelf.slots) {
        const title = slot.userBook.book.title.toLowerCase();
        const author = (slot.userBook.book.authors ?? []).join(" ").toLowerCase();
        const isbn = slot.userBook.book.isbn13 ?? "";

        if (
          title.includes(normalized) ||
          author.includes(normalized) ||
          isbn.includes(normalized)
        ) {
          return { shelf, slot };
        }
      }
    }

    return null;
  }, [query, shelves]);

  const displayShelf = match?.shelf ?? shelves[0] ?? null;

  return (
    <ScreenShell
      title="Find a Book"
      subtitle="Search by title, author, or ISBN and jump straight to the exact row and column."
    >
      <View style={styles.panel}>
        <TextInput
          style={styles.input}
          placeholder="Search title, author, or ISBN"
          placeholderTextColor={palette.muted}
          value={query}
          onChangeText={setQuery}
        />
        {match ? (
          <Text style={styles.result}>
            {match.slot.userBook.book.title} is in {match.shelf.name}, row {match.slot.row},
            column {match.slot.column}.
          </Text>
        ) : (
          <Text style={styles.result}>
            {query ? "No match yet. Try another keyword." : "Start typing to locate a book."}
          </Text>
        )}
      </View>
      {displayShelf ? (
        <BookshelfGrid
          shelf={displayShelf}
          highlightedBookId={match?.slot.userBook.id}
        />
      ) : (
        <View style={styles.panel}>
          <Text style={styles.result}>No shelves yet. Create a shelf and place books first.</Text>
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
  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  result: {
    color: palette.ink,
    lineHeight: 21
  }
});
