import React from 'react';
import { View } from 'react-native';

/**
 * Pure React Native View-drawn geometric icons.
 * Guaranteed consistent rendering across all Android OEMs with zero font or Play Services deps.
 */
interface IconProps {
  color: string;
  size?: number;
}

export function HomeIcon({ color, size = 20 }: IconProps) {
  const s = size;
  return (
    <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: s * 0.62,
          height: s * 0.62,
          borderTopWidth: 2,
          borderLeftWidth: 2,
          borderColor: color,
          transform: [{ rotate: '45deg' }],
          marginBottom: -s * 0.34,
        }}
      />
      <View
        style={{
          width: s * 0.62,
          height: s * 0.44,
          borderLeftWidth: 2,
          borderRightWidth: 2,
          borderBottomWidth: 2,
          borderColor: color,
          borderBottomLeftRadius: 3,
          borderBottomRightRadius: 3,
        }}
      />
    </View>
  );
}

export function WorkspaceIcon({ color, size = 20 }: IconProps) {
  const box = size * 0.36;
  const gap = size * 0.12;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', gap }}>
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: box, height: box, borderRadius: 2.5, borderWidth: 1.8, borderColor: color }} />
        <View style={{ width: box, height: box, borderRadius: 2.5, borderWidth: 1.8, borderColor: color }} />
      </View>
      <View style={{ flexDirection: 'row', gap }}>
        <View style={{ width: box, height: box, borderRadius: 2.5, borderWidth: 1.8, borderColor: color }} />
        <View style={{ width: box, height: box, borderRadius: 2.5, borderWidth: 1.8, borderColor: color }} />
      </View>
    </View>
  );
}

export function CustomersIcon({ color, size = 20 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.84,
          height: size * 0.84,
          borderRadius: size * 0.42,
          borderWidth: 2,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: size * 0.32,
            height: size * 0.32,
            borderRadius: size * 0.16,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

export function TasksIcon({ color, size = 20 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.84,
          height: size * 0.84,
          borderRadius: 5,
          borderWidth: 2,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: size * 0.4,
            height: size * 0.22,
            borderLeftWidth: 2,
            borderBottomWidth: 2,
            borderColor: color,
            transform: [{ rotate: '-45deg' }, { translateY: -1.5 }],
          }}
        />
      </View>
    </View>
  );
}

export function MoreIcon({ color, size = 20 }: IconProps) {
  const bar = { width: size * 0.72, height: 2, borderRadius: 1, backgroundColor: color };
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <View style={bar} />
      <View style={bar} />
      <View style={bar} />
    </View>
  );
}

export function ChevronRightIcon({ color = '#cbd5e1', size = 14 }: IconProps) {
  return (
    <View
      style={{
        width: size * 0.6,
        height: size * 0.6,
        borderTopWidth: 2,
        borderRightWidth: 2,
        borderColor: color,
        transform: [{ rotate: '45deg' }],
      }}
    />
  );
}

export function ChevronLeftIcon({ color = '#0a1732', size = 18 }: IconProps) {
  return (
    <View
      style={{
        width: size * 0.55,
        height: size * 0.55,
        borderBottomWidth: 2.2,
        borderLeftWidth: 2.2,
        borderColor: color,
        transform: [{ rotate: '45deg' }],
        marginLeft: 3,
      }}
    />
  );
}

export function CalendarIcon({ color, size = 20 }: IconProps) {
  return (
    <View
      style={{
        width: size * 0.84,
        height: size * 0.8,
        borderRadius: 4,
        borderWidth: 1.8,
        borderColor: color,
        overflow: 'hidden',
      }}
    >
      <View style={{ height: size * 0.24, backgroundColor: color }} />
    </View>
  );
}

export function InboxIcon({ color, size = 20 }: IconProps) {
  return (
    <View
      style={{
        width: size * 0.86,
        height: size * 0.66,
        borderRadius: 3.5,
        borderWidth: 1.8,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'flex-start',
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: size * 0.54,
          height: size * 0.54,
          borderRightWidth: 1.8,
          borderBottomWidth: 1.8,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateY: -size * 0.34 }],
        }}
      />
    </View>
  );
}

export function SparkleIcon({ color, size = 18 }: IconProps) {
  const arm = size * 0.72;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: 2.5,
          height: arm,
          borderRadius: 1.5,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: arm,
          height: 2.5,
          borderRadius: 1.5,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.34,
          height: size * 0.34,
          borderRadius: size * 0.17,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function SettingsIcon({ color, size = 20 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.76,
          height: size * 0.76,
          borderRadius: size * 0.38,
          borderWidth: 3.2,
          borderColor: color,
          borderStyle: 'dashed',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: size * 0.24,
            height: size * 0.24,
            borderRadius: size * 0.12,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

export function ChartIcon({ color, size = 20 }: IconProps) {
  return (
    <View
      style={{
        width: size,
        height: size,
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 2.5,
        paddingBottom: 2,
      }}
    >
      <View style={{ width: 3.2, height: size * 0.36, borderRadius: 1.5, backgroundColor: color }} />
      <View style={{ width: 3.2, height: size * 0.62, borderRadius: 1.5, backgroundColor: color }} />
      <View style={{ width: 3.2, height: size * 0.82, borderRadius: 1.5, backgroundColor: color }} />
    </View>
  );
}

export function BoxIcon({ color, size = 20 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.78,
          height: size * 0.78,
          borderRadius: 4,
          borderWidth: 1.8,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: '100%', height: 1.8, backgroundColor: color }} />
      </View>
    </View>
  );
}

export function UsersIcon({ color, size = 20 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', gap: 1.5 }}>
      <View
        style={{
          width: size * 0.36,
          height: size * 0.36,
          borderRadius: size * 0.18,
          borderWidth: 1.8,
          borderColor: color,
        }}
      />
      <View
        style={{
          width: size * 0.7,
          height: size * 0.32,
          borderTopLeftRadius: size * 0.3,
          borderTopRightRadius: size * 0.3,
          borderWidth: 1.8,
          borderBottomWidth: 0,
          borderColor: color,
        }}
      />
    </View>
  );
}

export function SearchIcon({ color, size = 18 }: IconProps) {
  const circle = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: circle,
          height: circle,
          borderRadius: circle / 2,
          borderWidth: 1.9,
          borderColor: color,
          marginRight: size * 0.16,
          marginBottom: size * 0.16,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: size * 0.12,
          bottom: size * 0.14,
          width: size * 0.34,
          height: 2,
          borderRadius: 1,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}

export function BellIcon({ color, size = 18 }: IconProps) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.62,
          height: size * 0.56,
          borderTopLeftRadius: size * 0.31,
          borderTopRightRadius: size * 0.31,
          borderWidth: 1.8,
          borderColor: color,
          borderBottomWidth: 2,
        }}
      />
      <View
        style={{
          width: size * 0.82,
          height: 2,
          borderRadius: 1,
          backgroundColor: color,
          marginTop: -1,
        }}
      />
      <View
        style={{
          width: size * 0.22,
          height: size * 0.16,
          borderBottomLeftRadius: size * 0.11,
          borderBottomRightRadius: size * 0.11,
          backgroundColor: color,
          marginTop: 1,
        }}
      />
    </View>
  );
}
