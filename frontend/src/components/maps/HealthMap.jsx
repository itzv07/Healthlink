import React, { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const CATEGORY_ICONS = {
  pharmacy: "💊",
  hospital: "🏥",
  clinic: "🩺",
  doctors: "👨‍⚕️",
  dentist: "🦷",
};

const CATEGORY_COLORS = {
  pharmacy: "#1B3B36",
  hospital: "#E2725B",
  clinic: "#0D9488",
  doctors: "#4F46E5",
  dentist: "#0284C7",
};

export default function HealthMap({
  center = [80.35, 15.82], // [lon, lat]
  zoom = 13,
  userLocation = null,
  places = [],
  selectedPlaceId = null,
  onSelectPlace,
  className = "w-full h-[450px] rounded-2xl overflow-hidden shadow-sm",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const userMarkerRef = useRef(null);
  const popupRef = useRef(null);

  const mapsKey = process.env.REACT_APP_LATLNG_MAPS_KEY || "";

  // 1. Initialize MapLibre
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Build vector style referencing LatLng TileJSON metadata
    const styleSpec = {
      version: 8,
      sources: {
        "latlng-vector": {
          type: "vector",
          url: `https://tiles.latlng.work/v1/metadata?key=${mapsKey}`,
        },
        // Clean OpenStreetMap raster fallback for complete worldwide base coverage
        "osm-raster": {
          type: "raster",
          tiles: [
            "https://a.tile.openstreetmap.org/{z}/{x}/{y}.png",
            "https://b.tile.openstreetmap.org/{z}/{x}/{y}.png",
            "https://c.tile.openstreetmap.org/{z}/{x}/{y}.png",
          ],
          tileSize: 256,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> | LatLng',
        },
      },
      layers: [
        {
          id: "osm-raster-base",
          type: "raster",
          source: "osm-raster",
          minzoom: 0,
          maxzoom: 19,
        },
        // Accent layers from vector source if available
        {
          id: "latlng-water",
          type: "fill",
          source: "latlng-vector",
          "source-layer": "water",
          paint: {
            "fill-color": "#A5C9EB",
            "fill-opacity": 0.4,
          },
        },
        {
          id: "latlng-roads",
          type: "line",
          source: "latlng-vector",
          "source-layer": "roads",
          paint: {
            "line-color": "#FFFFFF",
            "line-width": 2,
            "line-opacity": 0.7,
          },
        },
      ],
    };

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: styleSpec,
      center: center,
      zoom: zoom,
      attributionControl: true,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const centerLon = center ? center[0] : 80.35;
  const centerLat = center ? center[1] : 15.82;
  // 2. Update Map Center & Zoom when center changes
  useEffect(() => {
    if (!mapInstanceRef.current || !center) return;
    mapInstanceRef.current.flyTo({
      center: [centerLon, centerLat],
      zoom: zoom,
      essential: true,
      speed: 1.2,
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerLon, centerLat, zoom]);

  // 3. User Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation && userLocation.lat && userLocation.lon) {
      const el = document.createElement("div");
      el.className = "healthlink-user-marker";
      el.innerHTML = `
        <div style="
          background: #2F4F4F;
          color: white;
          padding: 6px 10px;
          border-radius: 9999px;
          font-size: 12px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 4px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.25);
          border: 2px solid #FFFFFF;
          cursor: pointer;
        ">
          <span>📍</span>
          <span>You</span>
        </div>
      `;

      const userMarker = new maplibregl.Marker({ element: el })
        .setLngLat([userLocation.lon, userLocation.lat])
        .addTo(map);

      userMarkerRef.current = userMarker;
    }
  }, [userLocation]);

  // 4. Render Facility Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    if (popupRef.current) {
      popupRef.current.remove();
      popupRef.current = null;
    }

    places.forEach((place) => {
      const isSelected = place.id === selectedPlaceId;
      const icon = CATEGORY_ICONS[place.category] || "🏥";
      const color = CATEGORY_COLORS[place.category] || "#2F4F4F";

      const el = document.createElement("div");
      el.className = `healthlink-place-marker ${isSelected ? "selected" : ""}`;
      el.style.cursor = "pointer";
      el.innerHTML = `
        <div style="
          background: ${isSelected ? "#000000" : color};
          color: white;
          width: ${isSelected ? "38px" : "32px"};
          height: ${isSelected ? "38px" : "32px"};
          border-radius: 50%;
          display: grid;
          place-items: center;
          font-size: ${isSelected ? "18px" : "15px"};
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: 2px solid #FFFFFF;
          transform: ${isSelected ? "scale(1.15)" : "scale(1)"};
          transition: all 0.2s ease-in-out;
        ">
          ${icon}
        </div>
      `;

      const distLabel =
        place.distanceMeters < 1000
          ? `${Math.round(place.distanceMeters)} m`
          : `${(place.distanceMeters / 1000).toFixed(1)} km`;

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

      const popupContent = `
        <div style="font-family: inherit; padding: 4px 6px; min-width: 180px;">
          <div style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: ${color}; letter-spacing: 0.05em;">
            ${icon} ${place.category}
          </div>
          <div style="font-size: 14px; font-weight: 700; color: #111827; margin-top: 2px; line-height: 1.2;">
            ${place.name}
          </div>
          <div style="font-size: 12px; color: #4B5563; margin-top: 4px;">
            📏 <strong>${distLabel}</strong> away
          </div>
          ${place.address ? `<div style="font-size: 11px; color: #6B7280; margin-top: 2px;">📍 ${place.address}</div>` : ""}
          ${place.phone ? `<div style="font-size: 11px; color: #6B7280; margin-top: 2px;">📞 ${place.phone}</div>` : ""}
          <div style="margin-top: 8px; display: flex; gap: 6px;">
            <a href="${directionsUrl}" target="_blank" rel="noreferrer" style="
              background: #2F4F4F;
              color: #FFFFFF;
              font-size: 11px;
              font-weight: 600;
              padding: 5px 10px;
              border-radius: 9999px;
              text-decoration: none;
              display: inline-flex;
              align-items: center;
              gap: 4px;
            ">
              Directions ↗
            </a>
          </div>
        </div>
      `;

      const popup = new maplibregl.Popup({ offset: 18, closeButton: true }).setHTML(popupContent);

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onSelectPlace) onSelectPlace(place);
        popup.setLngLat([place.longitude, place.latitude]).addTo(map);
        popupRef.current = popup;
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.longitude, place.latitude])
        .setPopup(popup)
        .addTo(map);

      // If selected, automatically open popup & center
      if (isSelected) {
        popup.setLngLat([place.longitude, place.latitude]).addTo(map);
        popupRef.current = popup;
        map.flyTo({
          center: [place.longitude, place.latitude],
          zoom: Math.max(map.getZoom(), 14),
          essential: true,
        });
      }

      markersRef.current.push(marker);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, selectedPlaceId]);

  return (
    <div className={`relative ${className}`}>
      <div ref={mapContainerRef} className="w-full h-full" data-testid="health-map-canvas" />

      {/* Map Overlay Badge */}
      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm text-xs font-semibold text-[#2F4F4F] border border-[#E5E7EB] pointer-events-none flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Interactive Care Map</span>
      </div>
    </div>
  );
}
