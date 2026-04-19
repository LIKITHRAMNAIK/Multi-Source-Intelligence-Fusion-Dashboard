import L from "leaflet";

const TYPE_COLORS = {
  OSINT: "#3b82f6",
  HUMINT: "#22c55e",
  IMINT: "#f59e0b",
};

export function getTypeColor(type) {
  return TYPE_COLORS[type] || "#a855f7";
}

// Simple colored marker using a div icon (bonus feature)
export function markerIconForType(type) {
  const color = getTypeColor(type);
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width: 16px;
        height: 16px;
        background: ${color};
        border: 2px solid rgba(255,255,255,0.9);
        border-radius: 999px;
        box-shadow: 0 8px 18px rgba(0,0,0,0.35);
      "></div>
    `,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  });
}

