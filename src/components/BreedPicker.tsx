import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { getBreeds } from "@/lib/api";
import { THEME } from "@/lib/theme";
import type { Breed, BreedCatalog, BreedGroup } from "@/types/breed";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useColorScheme } from "nativewind";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SectionList,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatBreeds } from "../utils/breeds";

type Props = {
  value: string[];
  onChange: (breedIds: string[]) => void;
};

type BreedSection = {
  group: BreedGroup;
  data: Breed[];
};

const GROUP_ORDER: BreedGroup[] = [
  "Sporting",
  "Hound",
  "Working",
  "Terrier",
  "Toy",
  "Non-Sporting",
  "Herding",
];

export function BreedPicker({ value, onChange }: Props) {
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  const [visible, setVisible] = useState(false);
  const [catalog, setCatalog] = useState<BreedCatalog | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const attemptedLoad = useRef(false);

  const loadCatalog = useCallback(async () => {
    if (loading) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setCatalog(await getBreeds());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load breeds.",
      );
    } finally {
      setLoading(false);
    }
  }, [loading]);

  useEffect(() => {
    if (visible && !catalog && !loading && !attemptedLoad.current) {
      attemptedLoad.current = true;
      void loadCatalog();
    }
  }, [visible, catalog, loading, loadCatalog]);

  const filteredSections = useMemo<BreedSection[]>(() => {
    if (!catalog) {
      return [];
    }
    const query = search.trim().toLocaleLowerCase();
    return GROUP_ORDER.flatMap((group) => {
      const data = catalog.breeds.filter(
        (breed) =>
          breed.group === group &&
          (!query || breed.name.toLocaleLowerCase().includes(query)),
      );
      return data.length ? [{ group, data }] : [];
    });
  }, [catalog, search]);

  const selectedBreeds = useMemo(() => {
    if (!catalog) {
      return [];
    }
    const breedNames = new Map(
      [...catalog.breeds, catalog.mixedUnknown].map((breed) => [
        breed.id,
        breed.name,
      ]),
    );
    return value.flatMap((id) => {
      const name = breedNames.get(id);
      return name ? [{ id, name }] : [];
    });
  }, [catalog, value]);

  const selectBreed = (id: string) => {
    if (id === catalog?.mixedUnknown.id) {
      onChange(value.includes(id) ? [] : [id]);
      return;
    }
    if (value.includes(id)) {
      onChange(value.filter((selectedId) => selectedId !== id));
      return;
    }
    onChange([
      ...value.filter((selectedId) => selectedId !== "mixed-unknown"),
      id,
    ]);
  };

  const openPicker = () => {
    setSearch("");
    setVisible(true);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          value.length
            ? `Selected breeds: ${selectedBreeds.map((breed) => breed.name).join(", ")}. Edit breeds.`
            : "Select up to 2 breeds"
        }
        onPress={openPicker}
        className="min-h-12 justify-center rounded-xl border border-input bg-background px-3 py-3 active:bg-accent"
      >
        <Text
          className={
        value.length ? "text-foreground" : "text-muted-foreground"
          }
        >
          {value.length
            ? formatBreeds(selectedBreeds)
            : "Select up to 2 breeds"}
        </Text>
      </Pressable>

      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        presentationStyle="fullScreen"
        visible={visible}
      >
        <SafeAreaView className="flex-1 bg-background">
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View className="flex-1 gap-4 px-5 pb-4 pt-3">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1 gap-1">
                  <Text variant="h3">Choose breeds</Text>
                  <Text variant="muted">
                    {value.length} of 2 selected
                  </Text>
                </View>
                <Button
                  accessibilityLabel="Done choosing breeds"
                  className="rounded-full"
                  onPress={() => setVisible(false)}
                  size="sm"
                >
                  <Text>Done</Text>
                </Button>
              </View>

              <Input
                accessibilityLabel="Search breeds"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setSearch}
                placeholder="Search breeds"
                returnKeyType="search"
                value={search}
              />

              {selectedBreeds.length > 0 ? (
                <View
                  accessibilityLabel="Selected breeds"
                  className="flex-row flex-wrap gap-2"
                >
                  {selectedBreeds.map((breed) => (
                    <Pressable
                      key={breed.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${breed.name}`}
                      onPress={() => selectBreed(breed.id)}
                      className="rounded-full border border-primary bg-primary/10 px-3 py-2 active:opacity-60"
                    >
                      <Text className="text-sm font-medium text-link">
                        {breed.name} ×
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {loading ? (
                <View className="flex-1 items-center justify-center gap-3">
                  <ActivityIndicator color={theme.link} />
                  <Text variant="muted">Loading breeds...</Text>
                </View>
              ) : error ? (
                <View className="flex-1 items-center justify-center gap-4">
                  <Text className="text-center text-destructive">{error}</Text>
                  <Button
                    className="rounded-full"
                    onPress={() => void loadCatalog()}
                    variant="outline"
                  >
                    <Text>Retry</Text>
                  </Button>
                </View>
              ) : catalog ? (
                <>
                  <SectionList
                    className="flex-1"
                    contentContainerClassName="gap-2 pb-8"
                    keyboardShouldPersistTaps="handled"
                    sections={filteredSections}
                    keyExtractor={(breed) => breed.id}
                    ListHeaderComponent={
                      <View className="gap-2 pb-3">
                        <Text className="px-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                          Mixed / unknown
                        </Text>
                        <BreedOptionRow
                          disabled={false}
                          name={catalog.mixedUnknown.name}
                          selected={value.includes(catalog.mixedUnknown.id)}
                          onPress={() => selectBreed(catalog.mixedUnknown.id)}
                        />
                      </View>
                    }
                    ListEmptyComponent={
                      <Card className="items-center rounded-2xl p-5 shadow-none">
                        <Text variant="muted">
                          No breeds match your search.
                        </Text>
                      </Card>
                    }
                    renderSectionHeader={({ section }) => (
                      <Text className="pb-2 pt-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        {section.group}
                      </Text>
                    )}
                    renderItem={({ item }) => {
                      const selected = value.includes(item.id);
                      const disabled = value.length >= 2 && !selected;
                      return (
                        <BreedOptionRow
                          disabled={disabled}
                          name={item.name}
                          selected={selected}
                          onPress={() => selectBreed(item.id)}
                        />
                      );
                    }}
                  />
                </>
              ) : null}
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

function BreedOptionRow({
  disabled,
  name,
  onPress,
  selected,
}: {
  disabled: boolean;
  name: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-between rounded-xl border px-4 py-3 ${
        selected
          ? "border-primary bg-primary/10"
          : "border-border bg-card"
      } ${disabled ? "opacity-40" : "active:opacity-70"}`}
    >
      <Text className="flex-1 text-foreground">{name}</Text>
      <Text
        accessibilityElementsHidden
        className={
          selected
            ? "font-bold text-link"
            : "text-muted-foreground"
        }
      >
        {selected ? "Selected" : disabled ? "Limit reached" : "Select"}
      </Text>
    </Pressable>
  );
}
