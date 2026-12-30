import { describe, it, expect } from 'vitest';
import { createReportSchema, registerSchema, updateReportSchema } from '@/lib/validation';

describe('Input & Security Validation Schemas', () => {
  it('validates citizen registration and rejects short passwords', () => {
    const bad = registerSchema.safeParse({
      name: 'Test User',
      email: 'test@example.com',
      password: '123',
    });
    expect(bad.success).toBe(false);

    const good = registerSchema.safeParse({
      name: 'Test User',
      email: 'TEST@Example.com',
      password: 'StrongPassword123!',
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.email).toBe('test@example.com');
    }
  });

  it('rejects javascript: or arbitrary relative photoUrl paths', () => {
    const bad = createReportSchema.safeParse({
      title: 'Broken curb',
      description: 'Sidewalk curb is broken near bus stop.',
      latitude: 37.77,
      longitude: -122.41,
      address: '100 Main St',
      photoUrl: 'javascript:alert(1)',
    });
    expect(bad.success).toBe(false);

    const good = createReportSchema.safeParse({
      title: 'Broken curb',
      description: 'Sidewalk curb is broken near bus stop.',
      latitude: 37.77,
      longitude: -122.41,
      address: '100 Main St',
      photoUrl: '/uploads/1234-abcd.jpg',
    });
    expect(good.success).toBe(true);
  });

  it('validates report update payloads', () => {
    const res = updateReportSchema.safeParse({
      status: 'RESOLVED',
      priority: 'HIGH',
      note: 'Verified completion photo.',
    });
    expect(res.success).toBe(true);
  });
});
