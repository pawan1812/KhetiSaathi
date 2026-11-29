import React from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet, Platform, Linking } from "react-native";
import { WebView } from "react-native-webview";
import { X, ExternalLink, MapPin } from "lucide-react-native";
import { useTheme } from "../../theme";

export interface MapMarkerPoint {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lon: number;
}

interface OsmMapModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  markers: MapMarkerPoint[];
  centerLat?: number;
  centerLon?: number;
}

/**
 * Configurable OpenStreetMap tile URL.
 * Respects OpenStreetMap tile usage policies: loaded strictly on demand, never bulk-cached.
 */
const OSM_TILE_URL =
  process.env.EXPO_PUBLIC_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export function OsmMapModal({
  visible,
  onClose,
  title,
  markers,
  centerLat,
  centerLon,
}: OsmMapModalProps) {
  const { palette, font } = useTheme();
  const focusLat = centerLat ?? markers[0]?.lat ?? 20.1472;
  const focusLon = centerLon ?? markers[0]?.lon ?? 74.2267;

  const escapedMarkers = JSON.stringify(markers);
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F4F5EF; }
    .leaflet-control-attribution { font-size: 10px !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const map = L.map('map').setView([${focusLat}, ${focusLon}], 8);
    L.tileLayer('${OSM_TILE_URL}', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    const pts = ${escapedMarkers};
    const bounds = [];
    pts.forEach(p => {
      if (typeof p.lat === 'number' && typeof p.lon === 'number') {
        L.marker([p.lat, p.lon]).addTo(map).bindPopup('<b>' + p.title + '</b><br/>' + p.subtitle);
        bounds.push([p.lat, p.lon]);
      }
    });
    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [28, 28] });
    }
  </script>
</body>
</html>`;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: palette.background }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <View style={styles.titleRow}>
            <MapPin size={18} color={palette.primary} />
            <Text style={[styles.title, { color: palette.text, fontFamily: font("bold") }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: palette.surfaceElevated }]}
          >
            <X size={20} color={palette.text} />
          </TouchableOpacity>
        </View>

        {Platform.OS === "web" ? (
          <View style={styles.webFallback}>
            <Text style={[styles.webInfo, { color: palette.textSecondary, fontFamily: font("regular") }]}>
              OpenStreetMap view ready ({markers.length} locations).
            </Text>
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(`https://www.openstreetmap.org/?mlat=${focusLat}&mlon=${focusLon}#map=10/${focusLat}/${focusLon}`)
              }
              style={[styles.extBtn, { backgroundColor: palette.primary }]}
            >
              <ExternalLink size={16} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>Open OpenStreetMap</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <WebView
            originWhitelist={["*"]}
            source={{ html }}
            style={styles.webview}
            javaScriptEnabled
            domStorageEnabled
          />
        )}

        <View style={[styles.footer, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
          <Text style={[styles.attrText, { color: palette.textMuted, fontFamily: font("regular") }]}>
            Map data © OpenStreetMap contributors (ODbL 1.0)
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? 36 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  title: { fontSize: 16, fontWeight: "700", flex: 1 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  webview: { flex: 1 },
  webFallback: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 14 },
  webInfo: { fontSize: 14, textAlign: "center" },
  extBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    alignItems: "center",
  },
  attrText: { fontSize: 11 },
});
