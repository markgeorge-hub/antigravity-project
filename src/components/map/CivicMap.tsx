'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapReportPin {
  id: string;
  ticketNumber: string;
  title: string;
  category: string;
  status: string;
  severity: string;
  latitude: number;
  longitude: number;
  address: string;
}

export interface MapHotspot {
  id: string;
  centerLat: number;
  centerLng: number;
  count: number;
  topCategory: string;
  avgUrgency: number;
}

interface CivicMapProps {
  reports?: MapReportPin[];
  hotspots?: MapHotspot[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  selectableLocation?: { lat: number; lng: number } | null;
  onSelectLocation?: (lat: number, lng: number) => void;
  onSelectReport?: (reportId: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: '#64748b',
  ACKNOWLEDGED: '#0284c7',
  ASSIGNED: '#4f46e5',
  IN_PROGRESS: '#d97706',
  COMPLETED_PENDING_VERIFICATION: '#7c3aed',
  RESOLVED: '#059669',
  CLOSED: '#047857',
  DUPLICATE: '#e11d48',
};

export default function CivicMap({
  reports = [],
  hotspots = [],
  center = [37.7752, -122.4185],
  zoom = 14,
  heightClass = 'h-96',
  selectableLocation,
  onSelectLocation,
  onSelectReport,
}: CivicMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView(center, zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    if (onSelectLocation) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onSelectLocation(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      pickMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    hotspots.forEach((h) => {
      L.circle([h.centerLat, h.centerLng], {
        radius: 180 + h.count * 40,
        color: '#dc2626',
        fillColor: '#ef4444',
        fillOpacity: 0.18,
        weight: 1.5,
      })
        .bindPopup(
          `<div style="font-size:12px;"><strong>Hotspot Zone</strong><br/>${h.count} open incidents<br/>Top: ${h.topCategory.replaceAll('_', ' ')}<br/>Avg Urgency: ${h.avgUrgency}/100</div>`
        )
        .addTo(group);
    });

    reports.forEach((r) => {
      const color = STATUS_COLORS[r.status] || '#4f46e5';
      const marker = L.circleMarker([r.latitude, r.longitude], {
        radius: r.severity === 'CRITICAL' ? 10 : 8,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      marker.bindPopup(
        `<div style="font-size:12px;min-width:170px;">
          <div style="font-weight:700;color:#0f172a;">${r.ticketNumber}</div>
          <div style="margin:2px 0;font-weight:600;">${r.title}</div>
          <div style="color:#475569;">${r.address}</div>
          <div style="margin-top:4px;font-size:11px;">Status: <strong>${r.status.replaceAll('_', ' ')}</strong></div>
        </div>`
      );

      if (onSelectReport) {
        marker.on('click', () => onSelectReport(r.id));
      }

      marker.addTo(group);
    });
  }, [reports, hotspots, onSelectReport]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectableLocation) return;

    if (pickMarkerRef.current) {
      pickMarkerRef.current.setLatLng([selectableLocation.lat, selectableLocation.lng]);
    } else {
      pickMarkerRef.current = L.circleMarker([selectableLocation.lat, selectableLocation.lng], {
        radius: 10,
        color: '#4f46e5',
        weight: 3,
        fillColor: '#818cf8',
        fillOpacity: 0.85,
      }).addTo(map);
    }
    map.panTo([selectableLocation.lat, selectableLocation.lng]);
  }, [selectableLocation]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-slate-200 overflow-hidden bg-slate-100`}
    />
  );
}
