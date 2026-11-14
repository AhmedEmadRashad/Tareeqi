"use client"

import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

const stops = [
  { name: "Sohag University", position: [26.559, 31.694] as [number, number] },
  { name: "Sohag Station", position: [26.557, 31.7] as [number, number] },
  { name: "Corniche", position: [26.556, 31.704] as [number, number] },
  { name: "Souq", position: [26.555, 31.709] as [number, number] },
  { name: "Akhmim", position: [26.562, 31.75] as [number, number] },
  { name: "Tahta", position: [26.285, 31.725] as [number, number] },
]

const pin = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

export function RouteMap({ from, to, rtl = false }: { from: string; to: string; rtl?: boolean }) {
  const displayName = (name: string) => rtl ? ({ "Sohag University": "جامعة سوهاج", "Sohag Station": "محطة سوهاج", Corniche: "الكورنيش", Souq: "السوق", Akhmim: "أخميم", Tahta: "طهطا" }[name] ?? name) : name
  const fromIndex = Math.max(0, stops.findIndex((stop) => stop.name === from))
  const toIndex = Math.max(0, stops.findIndex((stop) => stop.name === to))
  const route = fromIndex <= toIndex ? stops.slice(fromIndex, toIndex + 1) : stops.slice(toIndex, fromIndex + 1).reverse()
  const center = route[Math.floor(route.length / 2)]?.position ?? [26.557, 31.701]

  return (
    <div className="h-[300px] overflow-hidden rounded-2xl border border-border shadow-sm" aria-label={rtl ? `خريطة المسار من ${displayName(from)} إلى ${displayName(to)}` : `Map route from ${from} to ${to}`}>
      <MapContainer center={center as [number, number]} zoom={from === "Tahta" || to === "Tahta" ? 10 : 14} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Polyline positions={route.map((stop) => stop.position)} pathOptions={{ color: "#0f766e", weight: 5 }} />
        {stops.map((stop) => <Marker key={stop.name} position={stop.position} icon={pin}><Popup>{displayName(stop.name)}</Popup></Marker>)}
      </MapContainer>
    </div>
  )
}
