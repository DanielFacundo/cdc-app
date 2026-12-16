import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../../context/DogsContext";
import type { NewEncounter } from "../../lib/api";
import type { Encounter } from "../../types/dog";
import {
  getLocalDateInputValue,
  parseEncounterDate,
} from "../../utils/dogForm";

export default function DogDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { dogs, addEncounter } = useDogs();
  const dog = dogs.find((item) => item._id === id);
  const [encounterDate, setEncounterDate] = useState(() =>
    getLocalDateInputValue(new Date()),
  );
  const [location, setLocation] = useState("");
  const [encounterNotes, setEncounterNotes] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  if (!dog) {
    return (
      <SafeAreaView className="flex-1 bg-background p-6">
        <Text variant="muted">Dog not found.</Text>
      </SafeAreaView>
    );
  }

  const encounters = [...dog.encounters].sort(
    (first, second) => Date.parse(second.date) - Date.parse(first.date),
  );

  const handleAddEncounter = async () => {
    if (saving) {
      return;
    }

    const parsedDate = parseEncounterDate(encounterDate);
    if (!parsedDate) {
      setError("Enter a valid encounter date as YYYY-MM-DD.");
      return;
    }

    const encounter: NewEncounter = {
      date: parsedDate,
    };
    const trimmedLocation = location.trim();
    const trimmedNotes = encounterNotes.trim();
    if (trimmedLocation) {
      encounter.location = trimmedLocation;
    }
    if (trimmedNotes) {
      encounter.notes = trimmedNotes;
    }

    setError(undefined);
    setSaving(true);
    try {
      await addEncounter(dog._id, encounter);
      setEncounterDate(getLocalDateInputValue(new Date()));
      setLocation("");
      setEncounterNotes("");
      setError(undefined);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to add encounter.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList<Encounter>
        className="flex-1"
        contentContainerClassName="grow px-5 pb-8 pt-6"
        keyboardShouldPersistTaps="handled"
        data={encounters}
        keyExtractor={(encounter) => encounter._id}
        ListHeaderComponent={
          <View className="gap-6 pb-6">
            <Link href="/" asChild>
              <Button variant="ghost" className="self-start px-2">
                <Text>Back to dogs</Text>
              </Button>
            </Link>

            <Card className="gap-3 rounded-3xl border-border bg-card p-5 shadow-none">
              <CardTitle className="text-2xl">{dog.name}</CardTitle>
              <CardDescription>
                {dog.breed ?? "Breed not specified"}
              </CardDescription>
              {dog.notes ? (
                <Text className="text-sm leading-6 text-muted-foreground">
                  {dog.notes}
                </Text>
              ) : null}
            </Card>

            <Card className="gap-5 rounded-3xl border-border bg-card p-5 shadow-none">
              <CardHeader className="gap-1 px-0">
                <CardTitle className="text-xl">Add encounter</CardTitle>
                <CardDescription>Record another time you met.</CardDescription>
              </CardHeader>
              <CardContent className="gap-4 px-0">
                <View className="gap-2">
                  <Text className="text-sm font-medium text-foreground">
                    Date
                  </Text>
                  <Input
                    accessibilityLabel="Encounter date"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="numbers-and-punctuation"
                    onChangeText={setEncounterDate}
                    placeholder="YYYY-MM-DD"
                    className="h-12 rounded-xl"
                    value={encounterDate}
                  />
                </View>

                <View className="gap-2">
                  <Text className="text-sm font-medium text-foreground">
                    Location
                  </Text>
                  <Input
                    accessibilityLabel="Encounter location"
                    autoCapitalize="words"
                    onChangeText={setLocation}
                    placeholder="Where did you meet?"
                    className="h-12 rounded-xl"
                    value={location}
                  />
                </View>

                <View className="gap-2">
                  <Text className="text-sm font-medium text-foreground">
                    Notes
                  </Text>
                  <Input
                    accessibilityLabel="Encounter notes"
                    multiline
                    onChangeText={setEncounterNotes}
                    placeholder="Add a few details"
                    className="h-24 items-start rounded-xl py-3"
                    textAlignVertical="top"
                    value={encounterNotes}
                  />
                </View>
              </CardContent>

              {error ? (
                <Text className="text-sm text-destructive">{error}</Text>
              ) : null}

              <Button
                accessibilityState={{ busy: saving, disabled: saving }}
                disabled={saving}
                onPress={handleAddEncounter}
                className="h-12 rounded-xl"
              >
                <Text>{saving ? "Saving..." : "Save encounter"}</Text>
              </Button>
            </Card>

            <Text variant="h4">Encounters ({encounters.length})</Text>
          </View>
        }
        ListEmptyComponent={
          <Card className="rounded-2xl border-border bg-card p-5 shadow-none">
            <Text variant="muted">No encounters yet.</Text>
          </Card>
        }
        ItemSeparatorComponent={() => <View className="h-3" />}
        renderItem={({ item }) => (
          <Card className="gap-2 rounded-2xl border-border bg-card p-4 shadow-none">
            <Text className="font-semibold">
              {new Date(item.date).toLocaleString()}
            </Text>
            <Text variant="muted">
              {item.location ?? "Location not specified"}
            </Text>
            {item.notes ? (
              <Text className="text-sm leading-5 text-muted-foreground">
                {item.notes}
              </Text>
            ) : null}
          </Card>
        )}
      />
    </SafeAreaView>
  );
}
