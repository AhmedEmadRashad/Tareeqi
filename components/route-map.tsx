"use client"

import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

const stops = [
  { name: "Sohag University", position: [26.559, 31.694] as [number, number] },
  { name: "Sohag Station", position: [26.557, 31.7] as [number, number] },
  { name: "Corniche", position: [26.556, 31.704] as [number, number] },
  { name: "Souq", position: [26.555, 31.709] as [number, number] },
]

const pin = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
})

export function RouteMap() {
  return (
    <div className="h-[260px] overflow-hidden rounded-2xl border border-border shadow-sm">
      <MapContainer center={[26.557, 31.701]} zoom={14} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Polyline positions={stops.map((stop) => stop.position)} pathOptions={{ color: "#0f766e", weight: 5 }} />
        {stops.map((stop) => <Marker key={stop.name} position={stop.position} icon={pin}><Popup>{stop.name}</Popup></Marker>)}
      </MapContainer>
    </div>
  )
}
