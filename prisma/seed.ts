import { PrismaClient, Role, IssueCategory, Severity, Priority, ReportStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('CivicPulse123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@civicpulse.gov' },
    update: {},
    create: {
      email: 'admin@civicpulse.gov',
      name: 'Elena Vance (Ops Director)',
      passwordHash,
      role: Role.ADMIN,
      department: 'Central Operations',
      phone: '+1-555-0100',
    },
  });

  const staffRoads = await prisma.user.upsert({
    where: { email: 'marcus.roads@civicpulse.gov' },
    update: {},
    create: {
      email: 'marcus.roads@civicpulse.gov',
      name: 'Marcus Chen',
      passwordHash,
      role: Role.STAFF,
      department: 'Roads & Bridges',
      phone: '+1-555-0101',
    },
  });

  const staffLights = await prisma.user.upsert({
    where: { email: 'priya.lights@civicpulse.gov' },
    update: {},
    create: {
      email: 'priya.lights@civicpulse.gov',
      name: 'Priya Nair',
      passwordHash,
      role: Role.STAFF,
      department: 'Electrical & Streetlights',
      phone: '+1-555-0102',
    },
  });

  const staffWater = await prisma.user.upsert({
    where: { email: 'david.water@civicpulse.gov' },
    update: {},
    create: {
      email: 'david.water@civicpulse.gov',
      name: 'David Morales',
      passwordHash,
      role: Role.STAFF,
      department: 'Water & Sanitation',
      phone: '+1-555-0103',
    },
  });

  const citizen1 = await prisma.user.upsert({
    where: { email: 'alex.citizen@example.com' },
    update: {},
    create: {
      email: 'alex.citizen@example.com',
      name: 'Alex Rivera',
      passwordHash,
      role: Role.CITIZEN,
      phone: '+1-555-0201',
    },
  });

  const citizen2 = await prisma.user.upsert({
    where: { email: 'sarah.citizen@example.com' },
    update: {},
    create: {
      email: 'sarah.citizen@example.com',
      name: 'Sarah Jenkins',
      passwordHash,
      role: Role.CITIZEN,
      phone: '+1-555-0202',
    },
  });

  const existingCount = await prisma.report.count();
  if (existingCount === 0) {
    const seedReports = [
      {
        ticketNumber: 'CP-2026-0001',
        title: 'Deep pothole near Lincoln Elementary crosswalk',
        description:
          'Large 40cm asphalt crater in the eastbound lane right before the school crosswalk. Multiple cars swerving into oncoming lane.',
        category: IssueCategory.POTHOLE,
        severity: Severity.HIGH,
        priority: Priority.HIGH,
        status: ReportStatus.IN_PROGRESS,
        latitude: 37.7749,
        longitude: -122.4194,
        address: '450 Market St, Civic District',
        aiCategory: IssueCategory.POTHOLE,
        aiConfidence: 0.92,
        aiReasoning: 'Heuristic NLP engine matched 3 domain keywords for POTHOLE with urgency score 78/100.',
        aiSource: 'heuristic',
        urgencyScore: 78,
        reporterId: citizen1.id,
        assignedToId: staffRoads.id,
        assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 18),
      },
      {
        ticketNumber: 'CP-2026-0002',
        title: 'Traffic signal completely out at 5th & Pine',
        description:
          'All four directions of the traffic signal at 5th & Pine intersection are dark. Heavy rush hour traffic creating accident risk.',
        category: IssueCategory.TRAFFIC_SIGNAL,
        severity: Severity.CRITICAL,
        priority: Priority.URGENT,
        status: ReportStatus.ASSIGNED,
        latitude: 37.7765,
        longitude: -122.4172,
        address: '5th Ave & Pine St',
        aiCategory: IssueCategory.TRAFFIC_SIGNAL,
        aiConfidence: 0.94,
        aiReasoning: 'Critical intersection outage detected with urgency score 94/100.',
        aiSource: 'heuristic',
        urgencyScore: 94,
        reporterId: citizen2.id,
        assignedToId: staffLights.id,
        assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
      },
      {
        ticketNumber: 'CP-2026-0003',
        title: 'Water main leak flooding Oak Avenue sidewalk',
        description:
          'Pressurized water bubbling up through sidewalk joints and pooling across the curb ramp.',
        category: IssueCategory.WATER_LEAK,
        severity: Severity.CRITICAL,
        priority: Priority.URGENT,
        status: ReportStatus.COMPLETED_PENDING_VERIFICATION,
        latitude: 37.7728,
        longitude: -122.4215,
        address: '210 Oak Ave',
        completionNotes: 'Isolated shutoff valve, replaced cracked 4-inch coupling, flushed line and restored pressure.',
        aiCategory: IssueCategory.WATER_LEAK,
        aiConfidence: 0.89,
        aiReasoning: 'Water leak with flooding indicator scored 86/100.',
        aiSource: 'heuristic',
        urgencyScore: 86,
        reporterId: citizen1.id,
        assignedToId: staffWater.id,
        assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 30),
      },
      {
        ticketNumber: 'CP-2026-0004',
        title: 'Flickering streetlight outside Community Center',
        description: 'Pole #SL-402 has been strobing and going dark intermittently for three nights.',
        category: IssueCategory.STREETLIGHT,
        severity: Severity.MEDIUM,
        priority: Priority.NORMAL,
        status: ReportStatus.SUBMITTED,
        latitude: 37.7753,
        longitude: -122.4189,
        address: '482 Market St',
        aiCategory: IssueCategory.STREETLIGHT,
        aiConfidence: 0.82,
        aiReasoning: 'Streetlight outage indicator scored 54/100.',
        aiSource: 'heuristic',
        urgencyScore: 54,
        reporterId: citizen2.id,
      },
      {
        ticketNumber: 'CP-2026-0005',
        title: 'Overflowing public waste bins at Harbor Plaza',
        description: 'Three municipal trash receptacles are overflowing onto the pedestrian walkway.',
        category: IssueCategory.GARBAGE,
        severity: Severity.LOW,
        priority: Priority.LOW,
        status: ReportStatus.RESOLVED,
        latitude: 37.7781,
        longitude: -122.414,
        address: '12 Harbor Plaza',
        completionNotes: 'Emptied all 3 bins, sanitized surrounding plaza pavement.',
        aiCategory: IssueCategory.GARBAGE,
        aiConfidence: 0.85,
        aiReasoning: 'Sanitation overflow scored 44/100.',
        aiSource: 'heuristic',
        urgencyScore: 44,
        reporterId: citizen1.id,
        assignedToId: staffWater.id,
        assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 50),
        resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
        verifiedById: admin.id,
      },
      {
        ticketNumber: 'CP-2026-0006',
        title: 'Broken sidewalk slab creating wheelchair hazard',
        description: 'Tree root heaved concrete slab 8cm above grade near bus stop.',
        category: IssueCategory.SIDEWALK,
        severity: Severity.HIGH,
        priority: Priority.HIGH,
        status: ReportStatus.ACKNOWLEDGED,
        latitude: 37.7745,
        longitude: -122.4201,
        address: '108 Cedar Blvd',
        aiCategory: IssueCategory.SIDEWALK,
        aiConfidence: 0.88,
        aiReasoning: 'Accessibility hazard indicator scored 72/100.',
        aiSource: 'heuristic',
        urgencyScore: 72,
        reporterId: citizen2.id,
      },
    ];

    for (const r of seedReports) {
      const created = await prisma.report.create({ data: r });
      await prisma.statusHistory.create({
        data: {
          reportId: created.id,
          fromStatus: null,
          toStatus: ReportStatus.SUBMITTED,
          note: 'Initial citizen submission logged.',
          changedById: r.reporterId,
        },
      });
      if (r.status !== ReportStatus.SUBMITTED) {
        await prisma.statusHistory.create({
          data: {
            reportId: created.id,
            fromStatus: ReportStatus.SUBMITTED,
            toStatus: r.status,
            note: r.completionNotes || 'Status updated during operations triage.',
            changedById: r.assignedToId || admin.id,
          },
        });
      }
    }

    await prisma.notification.createMany({
      data: [
        {
          userId: citizen1.id,
          title: 'Report CP-2026-0001 In Progress',
          message: 'Marcus Chen (Roads & Bridges) is actively repairing the pothole on 450 Market St.',
        },
        {
          userId: admin.id,
          title: 'Verification Required: CP-2026-0003',
          message: 'David Morales submitted completion evidence for Water main leak on 210 Oak Ave.',
        },
      ],
    });
  }

  console.log('Seeded CivicPulse database successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
