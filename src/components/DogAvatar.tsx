import { Image } from "expo-image";
import { useState } from "react";
import { Text, View } from "react-native";
import type { DogPhoto } from "../types/dog";

type DogAvatarProps = {
  name: string;
  photo: DogPhoto | null;
  size: number;
  previewUri?: string | null;
  useFullSizePhoto?: boolean;
  accessibilityLabel?: string;
};

export function DogAvatar({
  name,
  photo,
  size,
  previewUri,
  useFullSizePhoto = false,
  accessibilityLabel,
}: DogAvatarProps) {
  const photoUri =
    previewUri ??
    (useFullSizePhoto ? photo?.url : photo?.thumbnailUrl) ??
    null;
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <View
      className="shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent"
      style={{ width: size, height: size }}
    >
      {photoUri && failedUri !== photoUri ? (
        <Image
          accessibilityLabel={accessibilityLabel ?? `${name} photo`}
          accessible={Boolean(accessibilityLabel)}
          contentFit="cover"
          onError={() => setFailedUri(photoUri)}
          source={{ uri: photoUri }}
          style={{ width: size, height: size }}
          transition={150}
        />
      ) : (
        <Text
          className="font-semibold text-accent-foreground"
          style={{ fontSize: size * 0.42 }}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}
