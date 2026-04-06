import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState, type ElementRef } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";

import { Coordinates, Destination } from "@/types/domain";
import { searchDestinations } from "@/services/search/destinationSearch";

type DestinationSearchProps = {
  countryCode?: string | null;
  currentLocation?: Coordinates | null;
  selectedDestination: Destination | null;
  onClearSelection: () => void;
  onFocus?: () => void;
  onSelect: (destination: Destination) => void;
};

export function DestinationSearch({
  countryCode,
  currentLocation,
  onClearSelection,
  selectedDestination,
  onFocus,
  onSelect
}: DestinationSearchProps) {
  const [query, setQuery] = useState(selectedDestination?.label ?? "");
  const [results, setResults] = useState<Destination[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<ElementRef<typeof BottomSheetTextInput>>(null);

  useEffect(() => {
    if (selectedDestination && query.trim() === selectedDestination.label) {
      setResults([]);
      return;
    }

    let active = true;
    const timeoutId = setTimeout(() => {
      void searchDestinations(query, {
        countryCode,
        currentLocation
      }).then((nextResults) => {
        if (active) {
          setResults(nextResults);
        }
      });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timeoutId);
    };
  }, [countryCode, currentLocation, query]);

  useEffect(() => {
    setQuery(selectedDestination?.label ?? "");
  }, [selectedDestination]);

  function handleSelect(destination: Destination) {
    setQuery(destination.label);
    setResults([]);
    setIsFocused(false);
    onSelect(destination);
  }

  function handleClear() {
    setQuery("");
    setResults([]);
    setIsFocused(true);
    onClearSelection();
    inputRef.current?.focus();
  }

  const shouldShowResults = isFocused && (results.length > 0 || !query.trim());

  return (
    <View style={styles.wrapper}>
      <View style={styles.inputRow}>
        <MaterialIcons name="location-pin" size={22} color="#6366F1" />
        <BottomSheetTextInput
          ref={inputRef}
          value={query}
          onChangeText={setQuery}
          onFocus={() => {
            setIsFocused(true);
            onFocus?.();
          }}
          onBlur={() => setIsFocused(false)}
          placeholder="Where to?"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />
        {query.length > 0 ? (
          <Pressable onPress={handleClear} hitSlop={10} style={styles.clearButton}>
            <MaterialIcons name="close" size={18} color="#64748B" />
          </Pressable>
        ) : null}
      </View>
      {shouldShowResults ? (
        <View style={styles.results}>
          {!query.trim() ? <Text style={styles.groupLabel}>Favorites</Text> : null}
          {results.map((result) => {
            const selected = result.id === selectedDestination?.id;

            return (
              <Pressable
                key={result.id}
                onPress={() => handleSelect(result)}
                style={[styles.resultCard, selected && styles.resultCardSelected]}
              >
                <Text style={styles.resultTitle}>{result.label}</Text>
                <Text style={styles.resultSubtitle}>{result.subtitle}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 12
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D6DAF8",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 14,
    paddingVertical: 2
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    color: "#0F172A",
    fontSize: 16
  },
  clearButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E2E8F0"
  },
  results: {
    gap: 10
  },
  groupLabel: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase"
  },
  resultCard: {
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 14
  },
  resultCardSelected: {
    borderColor: "#6366F1",
    backgroundColor: "#EEF2FF"
  },
  resultTitle: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700"
  },
  resultSubtitle: {
    color: "#64748B",
    fontSize: 13,
    marginTop: 4
  }
});
