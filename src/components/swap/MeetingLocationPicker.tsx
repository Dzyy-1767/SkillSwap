import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import type { MeetingCoordinate } from '@/constants/types';
import type { MeetingLocationPickerProps } from './meetingLocationTypes';

const DEFAULT_COORDINATE: MeetingCoordinate = { latitude: -2.5, longitude: 118 };
const FOCUSED_DELTA = 0.008;

function getRegion(coordinate: MeetingCoordinate, isDefault: boolean): Region {
  return {
    ...coordinate,
    latitudeDelta: isDefault ? 42 : FOCUSED_DELTA,
    longitudeDelta: isDefault ? 80 : FOCUSED_DELTA,
  };
}

export function MeetingLocationPicker({
  initialCoordinate,
  onCancel,
  onConfirm,
}: MeetingLocationPickerProps) {
  const mapRef = useRef<MapView | null>(null);
  const isMapReadyRef = useRef(false);
  const pendingRegionRef = useRef<Region | null>(null);
  const currentDeltaRef = useRef({
    latitudeDelta: initialCoordinate ? FOCUSED_DELTA : 42,
    longitudeDelta: initialCoordinate ? FOCUSED_DELTA : 80,
  });
  const [coordinate, setCoordinate] = useState<MeetingCoordinate | null>(initialCoordinate);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const animateTo = useCallback((region: Region, duration = 350) => {
    if (!isMapReadyRef.current || !mapRef.current) {
      pendingRegionRef.current = region;
      return;
    }
    mapRef.current.animateToRegion(region, duration);
  }, []);

  const centerMap = useCallback((nextCoordinate: MeetingCoordinate, keepZoom = false) => {
    setCoordinate(nextCoordinate);
    const current = currentDeltaRef.current;
    const isWideView = current.latitudeDelta > 0.25 || current.longitudeDelta > 0.25;
    const region: Region = keepZoom && !isWideView
      ? {
          ...nextCoordinate,
          latitudeDelta: current.latitudeDelta,
          longitudeDelta: current.longitudeDelta,
        }
      : getRegion(nextCoordinate, false);
    animateTo(region, 350);
  }, [animateTo]);

  const handleMapReady = useCallback(() => {
    isMapReadyRef.current = true;
    const pending = pendingRegionRef.current;
    if (pending && mapRef.current) {
      pendingRegionRef.current = null;
      mapRef.current.animateToRegion(pending, 350);
    }
  }, []);

  const locateCurrentPosition = async () => {
    setIsLocating(true);
    setLocationError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationError('Izin lokasi tidak diberikan. Kamu tetap bisa memilih titik dengan menggeser peta.');
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      centerMap({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      }, false);
    } catch {
      setLocationError('Lokasi perangkat gagal dibaca. Coba pilih titik dengan menggeser peta.');
    } finally {
      setIsLocating(false);
    }
  };

  const startingCoordinate = initialCoordinate ?? DEFAULT_COORDINATE;

  return (
    <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Tutup peta"
        >
          <Icon name="close" size={20} color={Colors.ink} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Pilih titik temu</Text>
          <Text style={styles.subtitle}>Ketuk peta atau geser pin ke lokasi pertemuan.</Text>
        </View>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={getRegion(startingCoordinate, !initialCoordinate)}
          onMapReady={handleMapReady}
          onRegionChangeComplete={(region) => {
            currentDeltaRef.current = {
              latitudeDelta: region.latitudeDelta,
              longitudeDelta: region.longitudeDelta,
            };
          }}
          onPress={(event) => centerMap(event.nativeEvent.coordinate, true)}
          showsCompass
          toolbarEnabled={false}
        >
          {coordinate && (
            <Marker
              coordinate={coordinate}
              title="Titik temu"
              description="Lokasi ini akan dibagikan dengan peserta swap."
              draggable
              onDragEnd={(event) => centerMap(event.nativeEvent.coordinate, true)}
            />
          )}
        </MapView>
        {!coordinate && (
          <View pointerEvents="none" style={styles.mapHint}>
            <Text style={styles.mapHintText}>Ketuk peta untuk memilih titik</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.privacyNote}>
          Lokasi perangkat hanya digunakan untuk memusatkan peta. Yang tersimpan adalah pin setelah kamu memilihnya.
        </Text>
        {locationError ? <Text style={styles.errorText}>{locationError}</Text> : null}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={() => { void locateCurrentPosition(); }}
            disabled={isLocating}
            accessibilityRole="button"
          >
            {isLocating
              ? <ActivityIndicator size="small" color={Colors.lavenderDark} />
              : <Icon name="mapPin" size={17} color={Colors.lavenderDark} />}
            <Text style={styles.locationButtonText}>
              {isLocating ? 'Mencari lokasi...' : 'Gunakan lokasi saya'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.confirmButton, !coordinate && styles.confirmButtonDisabled]}
            onPress={() => { if (coordinate) onConfirm(coordinate); }}
            disabled={!coordinate}
            accessibilityRole="button"
          >
            <Text style={styles.confirmText}>Gunakan pin</Text>
            <Icon name="check" size={16} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.paper,
  },
  header: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  headerCopy: { flex: 1 },
  title: {
    fontFamily: Typography.fontFamily,
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
  },
  subtitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.muted,
    marginTop: 2,
  },
  mapContainer: { flex: 1, overflow: 'hidden' },
  mapHint: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: Colors.white,
  },
  mapHintText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  footer: { padding: 16, gap: 10 },
  privacyNote: {
    fontFamily: Typography.fontFamily,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.muted,
  },
  errorText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    color: Colors.danger,
  },
  actions: { flexDirection: 'row', gap: 10 },
  locationButton: {
    minHeight: 48,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.line,
    backgroundColor: Colors.white,
  },
  locationButtonText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.lavenderDark,
  },
  confirmButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.ink,
  },
  confirmButtonDisabled: { opacity: 0.45 },
  confirmText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
});
