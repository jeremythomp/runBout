import { calculateDistance, formatDistance } from '@/utils/distance';

describe('calculateDistance', () => {
  it('returns 0 for the same point', () => {
    const dist = calculateDistance(10.6918, -61.2225, 10.6918, -61.2225);
    expect(dist).toBe(0);
  });

  it('calculates distance between Port of Spain and San Fernando (~53km)', () => {
    // Port of Spain: 10.6918, -61.2225
    // San Fernando: 10.2796, -61.4681
    const dist = calculateDistance(10.6918, -61.2225, 10.2796, -61.4681);
    // Should be approximately 53km (53000 meters)
    expect(dist).toBeGreaterThan(50000);
    expect(dist).toBeLessThan(56000);
  });

  it('calculates distance between Sydney and Melbourne (~714km)', () => {
    // Sydney: -33.8688, 151.2093
    // Melbourne: -37.8136, 144.9631
    const dist = calculateDistance(-33.8688, 151.2093, -37.8136, 144.9631);
    expect(dist).toBeGreaterThan(700000);
    expect(dist).toBeLessThan(730000);
  });

  it('works with negative latitudes and longitudes', () => {
    const dist = calculateDistance(-33.8688, 151.2093, -37.8136, 144.9631);
    expect(dist).toBeGreaterThan(0);
  });

  it('is symmetric (A to B equals B to A)', () => {
    const dist1 = calculateDistance(10.6918, -61.2225, 10.2796, -61.4681);
    const dist2 = calculateDistance(10.2796, -61.4681, 10.6918, -61.2225);
    expect(Math.abs(dist1 - dist2)).toBeLessThan(0.001);
  });

  it('returns a positive number for any two distinct points', () => {
    const dist = calculateDistance(0, 0, 1, 1);
    expect(dist).toBeGreaterThan(0);
  });
});

describe('formatDistance', () => {
  it('formats distances less than 1000m as meters', () => {
    expect(formatDistance(0)).toBe('0m');
    expect(formatDistance(50)).toBe('50m');
    expect(formatDistance(999)).toBe('999m');
  });

  it('rounds meters to nearest whole number', () => {
    expect(formatDistance(50.6)).toBe('51m');
    expect(formatDistance(50.4)).toBe('50m');
  });

  it('formats distances >= 1000m as kilometers with 1 decimal', () => {
    expect(formatDistance(1000)).toBe('1.0km');
    expect(formatDistance(1500)).toBe('1.5km');
    expect(formatDistance(10000)).toBe('10.0km');
  });

  it('formats exactly 1000m as 1.0km', () => {
    expect(formatDistance(1000)).toBe('1.0km');
  });

  it('formats large distances correctly', () => {
    expect(formatDistance(714000)).toBe('714.0km');
  });

  it('formats 1200m as 1.2km', () => {
    expect(formatDistance(1200)).toBe('1.2km');
  });
});
