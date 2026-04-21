import { createEventSchema } from '@/schemas/event';

const futureDate = (offsetMs: number = 60 * 60 * 1000) => new Date(Date.now() + offsetMs);

describe('createEventSchema', () => {
  const validEvent = {
    name: 'Pickup Basketball',
    type: 'basketball',
    location: {
      coordinates: [10.6918, -61.2225] as [number, number],
      name: 'Queen\'s Park Savannah',
      address: 'Port of Spain, Trinidad',
    },
    startsAt: futureDate(2 * 60 * 60 * 1000),   // 2 hours from now
    endsAt: futureDate(4 * 60 * 60 * 1000),     // 4 hours from now
    description: 'Come join us for a friendly game',
    maxParticipants: 10,
    visibility: 'Public' as const,
    participants: [],
  };

  it('accepts valid event data', () => {
    expect(createEventSchema.safeParse(validEvent).success).toBe(true);
  });

  it('rejects empty event name', () => {
    const result = createEventSchema.safeParse({ ...validEvent, name: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.name).toBeDefined();
    }
  });

  it('rejects event name shorter than 3 characters', () => {
    const result = createEventSchema.safeParse({ ...validEvent, name: 'AB' });
    expect(result.success).toBe(false);
  });

  it('accepts event name exactly 3 characters', () => {
    expect(createEventSchema.safeParse({ ...validEvent, name: 'Run' }).success).toBe(true);
  });

  it('rejects empty event type', () => {
    const result = createEventSchema.safeParse({ ...validEvent, type: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing location name', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      location: { coordinates: [10.6918, -61.2225] as [number, number], name: '' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects location with wrong coordinates type', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      location: { coordinates: [10.6918], name: 'Place' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects startsAt in the past', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      startsAt: new Date(Date.now() - 1000),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.startsAt).toBeDefined();
    }
  });

  it('rejects endsAt in the past', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      endsAt: new Date(Date.now() - 1000),
    });
    expect(result.success).toBe(false);
  });

  it('rejects endsAt before startsAt', () => {
    const result = createEventSchema.safeParse({
      ...validEvent,
      startsAt: futureDate(4 * 60 * 60 * 1000),
      endsAt: futureDate(2 * 60 * 60 * 1000),
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.endsAt).toBeDefined();
    }
  });

  it('rejects maxParticipants less than 2', () => {
    const result = createEventSchema.safeParse({ ...validEvent, maxParticipants: 1 });
    expect(result.success).toBe(false);
  });

  it('accepts maxParticipants exactly 2', () => {
    expect(createEventSchema.safeParse({ ...validEvent, maxParticipants: 2 }).success).toBe(true);
  });

  it('rejects invalid visibility value', () => {
    const result = createEventSchema.safeParse({ ...validEvent, visibility: 'Friends' as 'Public' | 'Private' });
    expect(result.success).toBe(false);
  });

  it('accepts Private visibility', () => {
    expect(createEventSchema.safeParse({ ...validEvent, visibility: 'Private' }).success).toBe(true);
  });

  it('accepts description as optional', () => {
    const { description: _, ...noDesc } = validEvent;
    expect(createEventSchema.safeParse(noDesc).success).toBe(true);
  });

  it('accepts facilityId as optional', () => {
    expect(createEventSchema.safeParse({ ...validEvent, facilityId: 'facility-123' }).success).toBe(true);
    expect(createEventSchema.safeParse({ ...validEvent }).success).toBe(true);
  });

  it('accepts empty participants array', () => {
    expect(createEventSchema.safeParse({ ...validEvent, participants: [] }).success).toBe(true);
  });

  it('accepts participants array with user IDs', () => {
    expect(
      createEventSchema.safeParse({ ...validEvent, participants: ['user-1', 'user-2'] }).success
    ).toBe(true);
  });
});
