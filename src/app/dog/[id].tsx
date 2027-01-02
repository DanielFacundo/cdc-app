import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DogAvatar } from "@/components/DogAvatar";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Switch,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useDogs } from "../../context/DogsContext";
import type { NewEncounter } from "../../lib/api";
import { THEME } from "../../lib/theme";
import {
  pickDogPhoto,
  uploadDogPhoto,
  type DogPhotoSource,
} from "../../lib/photos";
import type { Encounter } from "../../types/dog";
import { formatBreeds } from "../../utils/breeds";
import {
  getLocalDateInputValue,
  parseEncounterDate,
} from "../../utils/dogForm";
import { useColorScheme } from "nativewind";

export default function DogDetailsScreen() {
  const { id, photoUploadFailed } = useLocalSearchParams<{
    id: string;
    photoUploadFailed?: string;
  }>();
  const {
    dogs,
    addEncounter,
    updateDog,
    setDogPhoto,
    removeDogPhoto,
    stats,
    refreshStats,
  } = useDogs();
  const { colorScheme } = useColorScheme();
  const theme = THEME[colorScheme === "dark" ? "dark" : "light"];
  const dog = dogs.find((item) => item._id === id);
  const [encounterDate, setEncounterDate] = useState(() =>
    getLocalDateInputValue(new Date()),
  );
  const [location, setLocation] = useState("");
  const [encounterNotes, setEncounterNotes] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [sharingOverride, setSharingOverride] = useState<{
    dogId: string;
    value: boolean;
  } | null>(null);
  const [sharingError, setSharingError] = useState<string>();
  const [savingSharing, setSavingSharing] = useState(false);
  const [feedback, setFeedback] = useState<string[] | null>(null);
  const [photoError, setPhotoError] = useState<string | undefined>(() =>
    photoUploadFailed === "true"
      ? "The dog was saved, but its photo wasn't uploaded. You can try adding it again here."
      : undefined,
  );
  const [photoAction, setPhotoAction] = useState<
    "choosing" | "uploading" | "removing" | null
  >(null);
  const [showPhotoSources, setShowPhotoSources] = useState(false);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPublic =
    dog && sharingOverride?.dogId === dog._id
      ? sharingOverride.value !== dog.isPublic
        ? sharingOverride.value
        : dog.isPublic
      : (dog?.isPublic ?? false);

  useEffect(
    () => () => {
      if (feedbackTimeout.current) {
        clearTimeout(feedbackTimeout.current);
      }
    },
    [],
  );

  const showFeedback = (messages: string[]) => {
    if (feedbackTimeout.current) {
      clearTimeout(feedbackTimeout.current);
    }
    setFeedback(messages);
    feedbackTimeout.current = setTimeout(() => {
      setFeedback(null);
      feedbackTimeout.current = null;
    }, 4500);
  };

  const handleSharingToggle = async (nextValue: boolean) => {
    if (!dog || savingSharing || nextValue === dog.isPublic) {
      return;
    }

    setSharingOverride({ dogId: dog._id, value: nextValue });
    setSharingError(undefined);
    setSavingSharing(true);
    try {
      await updateDog(dog._id, { isPublic: nextValue });
    } catch (saveError) {
      setSharingOverride(null);
      setSharingError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to update sharing setting.",
      );
    } finally {
      setSavingSharing(false);
    }
  };

  const handlePickPhoto = async (source: DogPhotoSource) => {
    if (!dog || photoAction) {
      return;
    }

    setShowPhotoSources(false);
    setPhotoError(undefined);
    setPhotoAction("choosing");
    try {
      const selectedUri = await pickDogPhoto(source);
      if (!selectedUri) {
        return;
      }

      setPhotoAction("uploading");
      const uploadedPhoto = await uploadDogPhoto(dog._id, selectedUri);
      await setDogPhoto(dog._id, uploadedPhoto);
    } catch (photoUploadError) {
      setPhotoError(
        photoUploadError instanceof Error
          ? photoUploadError.message
          : "Unable to upload this photo.",
      );
    } finally {
      setPhotoAction(null);
    }
  };

  const handleRemovePhoto = async () => {
    if (!dog || photoAction) {
      return;
    }

    setPhotoError(undefined);
    setPhotoAction("removing");
    try {
      await removeDogPhoto(dog._id);
    } catch (photoRemovalError) {
      setPhotoError(
        photoRemovalError instanceof Error
          ? photoRemovalError.message
          : "Unable to remove this photo.",
      );
    } finally {
      setPhotoAction(null);
    }
  };

  const confirmPhotoRemoval = () => {
    if (Platform.OS === "web") {
      if (
        typeof globalThis.confirm === "function" &&
        globalThis.confirm(`Remove ${dog?.name ?? "this dog's"} photo?`)
      ) {
        void handleRemovePhoto();
      }
      return;
    }

    Alert.alert("Remove photo?", "This will remove the photo from this dog.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => void handleRemovePhoto(),
      },
    ]);
  };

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
    setFeedback(null);
    setSaving(true);
    try {
      const statsBeforeEncounter = stats ?? (await refreshStats());
      const updatedDog = await addEncounter(dog._id, encounter);
      const messages: string[] = [];
      if (updatedDog.friendship.level > dog.friendship.level) {
        messages.push(`${dog.name} is now your ${updatedDog.friendship.title}!`);
      }
      if (
        statsBeforeEncounter &&
        statsBeforeEncounter.nextMilestone.target ===
          statsBeforeEncounter.encounters + 1
      ) {
        messages.push(
          `Milestone: ${statsBeforeEncounter.nextMilestone.target} encounters!`,
        );
      }
      if (messages.length > 0) {
        showFeedback(messages);
      }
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
      {feedback ? (
        <View className="absolute left-5 right-5 top-2 z-10">
          <Card className="gap-1 rounded-2xl border-0 bg-primary p-4 shadow-lg">
            {feedback.map((message) => (
              <Text
                key={message}
                className="font-semibold text-primary-foreground"
              >
                {message}
              </Text>
            ))}
          </Card>
        </View>
      ) : null}
      <FlatList<Encounter>
        className="flex-1"
        contentContainerClassName="grow px-5 pb-8 pt-6"
        keyboardShouldPersistTaps="handled"
        data={encounters}
        keyExtractor={(encounter) => encounter._id}
        ListHeaderComponent={
          <View className="gap-6 pb-6">
            <Button
              variant="ghost"
              className="self-start px-2"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            >
              <Text>Back</Text>
            </Button>

            <Card className="items-center gap-4 rounded-3xl border-border bg-card p-5 shadow-none">
              <DogAvatar
                accessibilityLabel={`Photo of ${dog.name}`}
                name={dog.name}
                photo={dog.photo}
                size={160}
                useFullSizePhoto
              />
              <View className="flex-row items-center justify-center gap-2">
                <Button
                  accessibilityLabel={
                    dog.photo
                      ? `Change photo of ${dog.name}`
                      : `Add photo of ${dog.name}`
                  }
                  accessibilityState={{
                    busy: photoAction !== null,
                    disabled: photoAction !== null,
                  }}
                  disabled={photoAction !== null}
                  onPress={() => setShowPhotoSources((visible) => !visible)}
                  variant="outline"
                  className="rounded-full"
                >
                  <Text>{dog.photo ? "Change" : "Add photo"}</Text>
                </Button>
                {dog.photo ? (
                  <Button
                    accessibilityLabel={`Remove photo of ${dog.name}`}
                    disabled={photoAction !== null}
                    onPress={confirmPhotoRemoval}
                    variant="outline"
                    className="rounded-full"
                  >
                    <Text>Remove</Text>
                  </Button>
                ) : null}
              </View>
              {showPhotoSources ? (
                <View className="w-full gap-2">
                  <Button
                    accessibilityLabel={`Choose a photo of ${dog.name} from your library`}
                    onPress={() => void handlePickPhoto("library")}
                    variant="outline"
                  >
                    <Text>Choose from library</Text>
                  </Button>
                  <Button
                    accessibilityLabel={`Take a photo of ${dog.name}`}
                    onPress={() => void handlePickPhoto("camera")}
                    variant="outline"
                  >
                    <Text>Take a photo</Text>
                  </Button>
                  <Button
                    onPress={() => setShowPhotoSources(false)}
                    variant="ghost"
                  >
                    <Text>Cancel</Text>
                  </Button>
                </View>
              ) : null}
              {photoAction === "uploading" || photoAction === "removing" ? (
                <View
                  accessibilityLiveRegion="polite"
                  className="flex-row items-center gap-2"
                >
                  <ActivityIndicator color={theme.link} />
                  <Text variant="muted">
                    {photoAction === "uploading"
                      ? "Uploading photo..."
                      : "Removing photo..."}
                  </Text>
                </View>
              ) : null}
              {photoError ? (
                <Text
                  accessibilityRole="alert"
                  className="text-center text-sm text-destructive"
                >
                  {photoError}
                </Text>
              ) : null}
            </Card>

            <Card className="gap-3 rounded-3xl border-border bg-card p-5 shadow-none">
              <CardTitle className="text-2xl">{dog.name}</CardTitle>
              <CardDescription>
                {formatBreeds(dog.breeds)}
              </CardDescription>
              {dog.notes ? (
                <Text className="text-sm leading-6 text-muted-foreground">
                  {dog.notes}
                </Text>
              ) : null}
              <View className="mt-2 flex-row items-center justify-between gap-4 border-t border-border pt-4">
                <View className="flex-1 gap-1">
                  <Text className="font-medium text-foreground">
                    Share publicly
                  </Text>
                  <Text variant="muted" className="text-sm leading-5">
                    Shows this dog&apos;s name, breed and last-seen date on the
                    Community page. Dog photos are also shown when sharing is
                    on. Notes and locations stay private.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Share publicly"
                  accessibilityState={{
                    busy: savingSharing,
                    disabled: savingSharing,
                  }}
                  disabled={savingSharing}
                  ios_backgroundColor={theme.muted}
                  thumbColor={
                    isPublic ? theme.primaryForeground : theme.foreground
                  }
                  trackColor={{ false: theme.muted, true: theme.primary }}
                  value={isPublic}
                  onValueChange={(nextValue) =>
                    void handleSharingToggle(nextValue)
                  }
                />
              </View>
              {sharingError ? (
                <Text className="text-sm text-destructive">{sharingError}</Text>
              ) : null}
            </Card>

            <Card className="gap-4 rounded-3xl border-border bg-card p-5 shadow-none">
              <View className="flex-row items-center justify-between gap-4">
                <View className="gap-1">
                  <CardTitle className="text-xl">
                    {dog.friendship.title}
                  </CardTitle>
                  <CardDescription>
                    Level {dog.friendship.level} · {dog.encounterCount}{" "}
                    {dog.encounterCount === 1 ? "encounter" : "encounters"}
                  </CardDescription>
                </View>
              </View>
              <View className="h-3 overflow-hidden rounded-full bg-muted">
                <View
                  className="h-full rounded-full bg-primary"
                  style={{
                    width: `${
                      dog.friendship.nextLevelAt === null
                        ? 100
                        : (dog.encounterCount / dog.friendship.nextLevelAt) *
                          100
                    }%`,
                  }}
                />
              </View>
              <Text variant="muted">
                {dog.friendship.nextLevelAt === null
                  ? "Max level!"
                  : `${
                      dog.friendship.nextLevelAt - dog.encounterCount
                    } more to ${dog.friendship.nextTitle}`}
              </Text>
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
