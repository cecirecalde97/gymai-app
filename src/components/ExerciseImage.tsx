import { useState } from 'react';
import { View, Image, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';

interface Props {
  exerciseId?: string;
  exerciseName?: string;
  width: number;
  height: number;
  style?: ViewStyle;
}

// Barbell SVG placeholder as a simple unicode char (no svg lib dependency)
function BarbellPlaceholder({ width, height }: { width: number; height: number }) {
  return (
    <View style={[styles.placeholder, { width, height }]}>
      <View style={styles.barbellBar} />
      <View style={styles.barbellLeft} />
      <View style={styles.barbellRight} />
    </View>
  );
}

export default function ExerciseImage({ exerciseId, exerciseName: _exerciseName, width, height, style }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  if (!exerciseId || error) {
    return <BarbellPlaceholder width={width} height={height} />;
  }

  const uri = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${exerciseId}/0.jpg`;

  return (
    <View style={[{ width, height }, style]}>
      <Image
        source={{ uri }}
        style={{ width, height }}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onError={() => { setError(true); setLoading(false); }}
        resizeMode="cover"
      />
      {loading && (
        <View style={[StyleSheet.absoluteFillObject, styles.loadingOverlay]}>
          <ActivityIndicator color="#FF6B00" size="small" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: '#1C1C1C',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  loadingOverlay: {
    backgroundColor: '#1C1C1C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  barbellBar: {
    width: '70%',
    height: 4,
    backgroundColor: '#5C5C5C',
    borderRadius: 2,
  },
  barbellLeft: {
    position: 'absolute',
    left: '8%',
    width: 8,
    height: 20,
    backgroundColor: '#5C5C5C',
    borderRadius: 2,
  },
  barbellRight: {
    position: 'absolute',
    right: '8%',
    width: 8,
    height: 20,
    backgroundColor: '#5C5C5C',
    borderRadius: 2,
  },
});
