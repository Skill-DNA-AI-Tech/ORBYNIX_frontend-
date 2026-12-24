import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadows } from '@/theme/tokens';

interface LogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'lg';
}

export function Logo({ variant = 'light', size = 'sm' }: LogoProps) {
  const tileSize = size === 'lg' ? 42 : 36;
  const ringOuter = size === 'lg' ? 20 : 17;
  const ringInner = size === 'lg' ? 10 : 8.5;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.tile,
          {
            width: tileSize,
            height: tileSize,
            borderRadius: radii.lg,
          },
        ]}
      >
        <View
          style={{
            width: ringOuter,
            height: ringOuter,
            borderRadius: ringOuter / 2,
            borderWidth: (ringOuter - ringInner) / 2,
            borderColor: colors.surface,
          }}
        />
      </View>
      <Text
        style={[
          styles.wordmark,
          size === 'lg' ? styles.wordmarkLg : styles.wordmarkSm,
          { color: variant === 'dark' ? colors.textOnDark : colors.ink },
        ]}
      >
        ORBYNIX
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  tile: {
    backgroundColor: colors.electric,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.logo,
  },
  wordmark: {
    fontWeight: '900',
    letterSpacing: 3.4,
  },
  wordmarkSm: {
    fontSize: 15,
  },
  wordmarkLg: {
    fontSize: 18,
  },
});
