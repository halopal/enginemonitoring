import React, { useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { EngineData } from '../types';

// Fix for default Leaflet icon issues in React
const iconPerson = new L.Icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

// Helper to center map on data change
const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

interface VesselMapProps {
  data: EngineData[];
}

export const VesselMap: React.FC<VesselMapProps> = ({ data }) => {
  const { positions, center, valid } = useMemo(() => {
    // Filter invalid coords (0,0 is often default for null GPS)
    const validPoints = data.filter(d => d.latitude !== 0 && d.longitude !== 0);
    
    if (validPoints.length === 0) {
      return { positions: [], center: [0, 0] as [number, number], valid: false };
    }

    const points = validPoints.map(d => [d.latitude, d.longitude] as [number, number]);
    const centerPoint = points[Math.floor(points.length / 2)];
    
    return { positions: points, center: centerPoint, valid: true };
  }, [data]);

  if (!valid) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-slate-950/50 text-slate-500 gap-2">
        <span className="text-sm">No valid GPS data found in current selection.</span>
      </div>
    );
  }

  const startPos = positions[0];
  const endPos = positions[positions.length - 1];

  return (
    <div className="h-full w-full rounded-lg overflow-hidden relative z-0">
      <MapContainer 
        center={center} 
        zoom={10} 
        style={{ height: '100%', width: '100%', background: '#0f172a' }}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap contributors'
        />
        <MapUpdater center={endPos} />
        
        <Polyline 
          positions={positions} 
          color="#f97316" 
          weight={3} 
          opacity={0.8} 
        />
        
        <Marker position={startPos} icon={iconPerson}>
           <Popup>
             <strong>Start</strong><br/>
             {new Date(data[0].dateTime).toLocaleString()}
           </Popup>
        </Marker>

        <Marker position={endPos} icon={iconPerson}>
           <Popup>
             <strong>Current Position</strong><br/>
             {new Date(data[data.length-1].dateTime).toLocaleString()}<br/>
             Lat: {endPos[0].toFixed(4)}<br/>
             Lon: {endPos[1].toFixed(4)}
           </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
};