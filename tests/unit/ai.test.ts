import { describe, it, expect } from 'vitest';
import {
  classifyWithHeuristics,
  detectPotentialDuplicates,
  clusterHotspots,
  haversineMeters,
} from '@/lib/ai';

describe('CivicPulse AI Intelligence Engine', () => {
  it('classifies pothole reports accurately with high urgency near schools', () => {
    const res = classifyWithHeuristics(
      'Deep pothole outside school',
      'Large asphalt crater in the main road lane creating a dangerous hazard near school.'
    );
    expect(res.category).toBe('POTHOLE');
    expect(res.source).toBe('heuristic');
    expect(res.urgencyScore).toBeGreaterThanOrEqual(65);
    expect(['HIGH', 'CRITICAL']).toContain(res.severity);
  });

  it('classifies traffic signal outages as critical/urgent', () => {
    const res = classifyWithHeuristics(
      'Traffic signal out at intersection',
      'Stoplight is completely dark at main intersection causing near accident.'
    );
    expect(res.category).toBe('TRAFFIC_SIGNAL');
    expect(res.severity).toBe('CRITICAL');
    expect(res.suggestedPriority).toBe('URGENT');
  });

  it('computes Haversine distance and detects nearby duplicates', () => {
    const dist = haversineMeters(37.7749, -122.4194, 37.775, -122.4194);
    expect(dist).toBeLessThan(20);

    const dupes = detectPotentialDuplicates(
      {
        title: 'Deep pothole near Market St',
        description: 'Large crater on Market St',
        latitude: 37.77495,
        longitude: -122.41942,
      },
      [
        {
          id: 'r1',
          ticketNumber: 'CP-2026-0001',
          title: 'Deep pothole on Market St',
          description: 'Large asphalt crater on Market St',
          category: 'POTHOLE',
          status: 'SUBMITTED',
          latitude: 37.7749,
          longitude: -122.4194,
        },
        {
          id: 'r2',
          ticketNumber: 'CP-2026-0002',
          title: 'Graffiti in park',
          description: 'Spray paint on bench',
          category: 'GRAFFITI',
          status: 'SUBMITTED',
          latitude: 37.8049,
          longitude: -122.4594,
        },
      ]
    );

    expect(dupes.length).toBe(1);
    expect(dupes[0].ticketNumber).toBe('CP-2026-0001');
  });

  it('clusters nearby open reports into geographic hotspots', () => {
    const clusters = clusterHotspots([
      { id: '1', latitude: 37.775, longitude: -122.419, category: 'POTHOLE', urgencyScore: 80 },
      { id: '2', latitude: 37.7751, longitude: -122.4191, category: 'POTHOLE', urgencyScore: 70 },
      { id: '3', latitude: 37.79, longitude: -122.43, category: 'STREETLIGHT', urgencyScore: 50 },
    ]);

    expect(clusters[0].count).toBe(2);
    expect(clusters[0].topCategory).toBe('POTHOLE');
    expect(clusters[0].avgUrgency).toBe(75);
  });
});
