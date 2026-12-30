import { IssueCategory, Priority, Severity } from '@prisma/client';

export interface AIAnalysisResult {
  category: IssueCategory;
  confidence: number;
  severity: Severity;
  urgencyScore: number;
  suggestedPriority: Priority;
  reasoning: string;
  source: 'openai' | 'heuristic';
}

export interface DuplicateCandidate {
  id: string;
  ticketNumber: string;
  title: string;
  category: IssueCategory;
  status: string;
  distanceMeters: number;
  textSimilarity: number;
}

export interface HotspotCluster {
  id: string;
  centerLat: number;
  centerLng: number;
  count: number;
  topCategory: IssueCategory;
  avgUrgency: number;
  reportIds: string[];
}

const CATEGORY_KEYWORDS: Record<IssueCategory, string[]> = {
  POTHOLE: ['pothole', 'asphalt', 'road', 'crater', 'pavement', 'sinkhole', 'street crack', 'lane'],
  STREETLIGHT: ['streetlight', 'lamp', 'light', 'dark', 'flickering', 'bulb', 'pole', 'outage'],
  WATER_LEAK: ['water', 'leak', 'pipe', 'burst', 'flood', 'hydrant', 'sewer', 'drain', 'main'],
  GARBAGE: ['garbage', 'trash', 'waste', 'dump', 'litter', 'bin', 'overflow', 'debris'],
  SIDEWALK: ['sidewalk', 'paving', 'curb', 'trip', 'pedestrian', 'walkway', 'slab', 'ramp'],
  TRAFFIC_SIGNAL: ['traffic', 'signal', 'stoplight', 'intersection', 'crosswalk', 'red light', 'sign'],
  GRAFFITI: ['graffiti', 'vandalism', 'spray', 'paint', 'tag', 'mural'],
  OTHER: [],
};

const CRITICAL_KEYWORDS = [
  'exposed wire',
  'live wire',
  'burst',
  'flooding',
  'collapsed',
  'sinkhole',
  'signal out',
  'intersection out',
  'accident',
  'emergency',
  'school',
  'hospital',
  'hazard',
  'dangerous',
];

const HIGH_KEYWORDS = [
  'deep',
  'large',
  'blocking',
  'broken',
  'dark',
  'slippery',
  'overflowing',
  'urgent',
  'wheelchair',
  'main road',
];

export function classifyWithHeuristics(title: string, description: string): AIAnalysisResult {
  const text = `${title} ${description}`.toLowerCase();

  let bestCategory: IssueCategory = 'OTHER';
  let bestMatches = 0;

  for (const cat of Object.keys(CATEGORY_KEYWORDS) as IssueCategory[]) {
    if (cat === 'OTHER') continue;
    const matches = CATEGORY_KEYWORDS[cat].reduce(
      (acc, kw) => acc + (text.includes(kw) ? 1 : 0),
      0
    );
    if (matches > bestMatches) {
      bestMatches = matches;
      bestCategory = cat;
    }
  }

  const criticalHits = CRITICAL_KEYWORDS.filter((kw) => text.includes(kw)).length;
  const highHits = HIGH_KEYWORDS.filter((kw) => text.includes(kw)).length;

  let urgencyScore = 40 + Math.min(bestMatches * 6, 18) + criticalHits * 22 + highHits * 10;
  if (bestCategory === 'TRAFFIC_SIGNAL' || bestCategory === 'WATER_LEAK') {
    urgencyScore += 12;
  }
  urgencyScore = Math.max(15, Math.min(99, urgencyScore));

  let severity: Severity = 'MEDIUM';
  let suggestedPriority: Priority = 'NORMAL';

  if (urgencyScore >= 82) {
    severity = 'CRITICAL';
    suggestedPriority = 'URGENT';
  } else if (urgencyScore >= 65) {
    severity = 'HIGH';
    suggestedPriority = 'HIGH';
  } else if (urgencyScore < 35) {
    severity = 'LOW';
    suggestedPriority = 'LOW';
  }

  const confidence = bestMatches > 0 ? Math.min(0.94, 0.62 + bestMatches * 0.1) : 0.48;

  const reasoning =
    `Heuristic NLP engine matched ${bestMatches} domain keyword(s) for ${bestCategory.replace('_', ' ')} ` +
    `with urgency score ${urgencyScore}/100 (${criticalHits} critical, ${highHits} high-impact indicators).`;

  return {
    category: bestCategory,
    confidence: Number(confidence.toFixed(2)),
    severity,
    urgencyScore,
    suggestedPriority,
    reasoning,
    source: 'heuristic',
  };
}

export async function analyzeInfrastructureIssue(params: {
  title: string;
  description: string;
}): Promise<AIAnalysisResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return classifyWithHeuristics(params.title, params.description);
  }

  try {
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are CivicPulse AI triage engine. Classify civic infrastructure reports into JSON with keys: ' +
              'category (one of POTHOLE, STREETLIGHT, WATER_LEAK, GARBAGE, SIDEWALK, TRAFFIC_SIGNAL, GRAFFITI, OTHER), ' +
              'confidence (0..1), severity (LOW, MEDIUM, HIGH, CRITICAL), urgencyScore (1..100), ' +
              'suggestedPriority (LOW, NORMAL, HIGH, URGENT), reasoning (short sentence).',
          },
          {
            role: 'user',
            content: `Title: ${params.title}\nDescription: ${params.description}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      return classifyWithHeuristics(params.title, params.description);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return classifyWithHeuristics(params.title, params.description);
    }

    const parsed = JSON.parse(content);
    return {
      category: parsed.category || 'OTHER',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.85,
      severity: parsed.severity || 'MEDIUM',
      urgencyScore: typeof parsed.urgencyScore === 'number' ? parsed.urgencyScore : 55,
      suggestedPriority: parsed.suggestedPriority || 'NORMAL',
      reasoning: parsed.reasoning || 'Classified via OpenAI.',
      source: 'openai',
    };
  } catch {
    return classifyWithHeuristics(params.title, params.description);
  }
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function jaccardSimilarity(a: string, b: string): number {
  const tokenize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((word) => {
    if (setB.has(word)) intersection++;
  });
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function detectPotentialDuplicates(
  candidate: { title: string; description: string; latitude: number; longitude: number },
  existingReports: Array<{
    id: string;
    ticketNumber: string;
    title: string;
    description: string;
    category: IssueCategory;
    status: string;
    latitude: number;
    longitude: number;
  }>,
  maxDistanceMeters = 250
): DuplicateCandidate[] {
  const candidateText = `${candidate.title} ${candidate.description}`;

  return existingReports
    .filter((r) => r.status !== 'CLOSED' && r.status !== 'DUPLICATE')
    .map((r) => {
      const distanceMeters = Math.round(
        haversineMeters(candidate.latitude, candidate.longitude, r.latitude, r.longitude)
      );
      const textSimilarity = Number(
        jaccardSimilarity(candidateText, `${r.title} ${r.description}`).toFixed(2)
      );
      return {
        id: r.id,
        ticketNumber: r.ticketNumber,
        title: r.title,
        category: r.category,
        status: r.status,
        distanceMeters,
        textSimilarity,
      };
    })
    .filter((d) => d.distanceMeters <= maxDistanceMeters || d.textSimilarity >= 0.45)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 5);
}

export function clusterHotspots(
  reports: Array<{
    id: string;
    latitude: number;
    longitude: number;
    category: IssueCategory;
    urgencyScore: number;
  }>
): HotspotCluster[] {
  // ~0.005 degree grid (~500m cells)
  const grid = new Map<
    string,
    Array<{
      id: string;
      latitude: number;
      longitude: number;
      category: IssueCategory;
      urgencyScore: number;
    }>
  >();

  for (const r of reports) {
    const key = `${Math.round(r.latitude * 200)}:${Math.round(r.longitude * 200)}`;
    const bucket = grid.get(key) ?? [];
    bucket.push(r);
    grid.set(key, bucket);
  }

  const clusters: HotspotCluster[] = [];
  grid.forEach((items, key) => {
    if (items.length === 0) return;
    const centerLat = items.reduce((s, i) => s + i.latitude, 0) / items.length;
    const centerLng = items.reduce((s, i) => s + i.longitude, 0) / items.length;
    const avgUrgency = Math.round(
      items.reduce((s, i) => s + i.urgencyScore, 0) / items.length
    );

    const catCounts = new Map<IssueCategory, number>();
    items.forEach((i) => catCounts.set(i.category, (catCounts.get(i.category) ?? 0) + 1));
    let topCategory: IssueCategory = items[0].category;
    let maxCat = 0;
    catCounts.forEach((count, cat) => {
      if (count > maxCat) {
        maxCat = count;
        topCategory = cat;
      }
    });

    clusters.push({
      id: key,
      centerLat: Number(centerLat.toFixed(6)),
      centerLng: Number(centerLng.toFixed(6)),
      count: items.length,
      topCategory,
      avgUrgency,
      reportIds: items.map((i) => i.id),
    });
  });

  return clusters.sort((a, b) => b.count - a.count || b.avgUrgency - a.avgUrgency);
}
