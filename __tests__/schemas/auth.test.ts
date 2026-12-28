import {
  amenitySchema,
  dayScheduleSchema,
  equipmentSchema,
  facilityOnboardingStep1Schema,
  facilityOnboardingStep2Schema,
  facilitySignupSchema,
  facilityFeatureSchema,
  loginSchema,
  signupSchema,
} from '@/schemas/auth';

// ---------------------------------------------------------------------------
// signupSchema
// ---------------------------------------------------------------------------
describe('signupSchema', () => {
  const validData = {
    firstName: 'John',
    lastName: 'Smith',
    day: '15',
    month: '06',
    year: '1995',
    email: 'john@example.com',
    password: 'Password1',
    confirmPassword: 'Password1',
  };

  it('accepts valid signup data', () => {
    expect(signupSchema.safeParse(validData).success).toBe(true);
  });

  it('rejects empty first name', () => {
    const result = signupSchema.safeParse({ ...validData, firstName: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.firstName).toBeDefined();
    }
  });

  it('rejects first name exceeding 50 characters', () => {
    const result = signupSchema.safeParse({ ...validData, firstName: 'A'.repeat(51) });
    expect(result.success).toBe(false);
  });

  it('rejects empty last name', () => {
    const result = signupSchema.safeParse({ ...validData, lastName: '' });
    expect(result.success).toBe(false);
  });

  it('rejects last name exceeding 50 characters', () => {
    const result = signupSchema.safeParse({ ...validData, lastName: 'B'.repeat(51) });
    expect(result.success).toBe(false);
  });

  it('rejects invalid day (0)', () => {
    const result = signupSchema.safeParse({ ...validData, day: '0' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid day (32)', () => {
    const result = signupSchema.safeParse({ ...validData, day: '32' });
    expect(result.success).toBe(false);
  });

  it('accepts valid day values (1 and 31)', () => {
    expect(signupSchema.safeParse({ ...validData, day: '1' }).success).toBe(true);
    expect(signupSchema.safeParse({ ...validData, day: '31' }).success).toBe(true);
  });

  it('rejects invalid month (0)', () => {
    const result = signupSchema.safeParse({ ...validData, month: '0' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid month (13)', () => {
    const result = signupSchema.safeParse({ ...validData, month: '13' });
    expect(result.success).toBe(false);
  });

  it('accepts valid month values (1 and 12)', () => {
    expect(signupSchema.safeParse({ ...validData, month: '1' }).success).toBe(true);
    expect(signupSchema.safeParse({ ...validData, month: '12' }).success).toBe(true);
  });

  it('rejects invalid year (less than 4 digits)', () => {
    const result = signupSchema.safeParse({ ...validData, year: '199' });
    expect(result.success).toBe(false);
  });

  it('rejects year outside 1900-2099 range', () => {
    const result = signupSchema.safeParse({ ...validData, year: '1800' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = signupSchema.safeParse({ ...validData, email: 'not-an-email' });
    expect(result.success).toBe(false);
  });

  it('rejects password without uppercase letter', () => {
    const result = signupSchema.safeParse({ ...validData, password: 'password1', confirmPassword: 'password1' });
    expect(result.success).toBe(false);
  });

  it('rejects password without lowercase letter', () => {
    const result = signupSchema.safeParse({ ...validData, password: 'PASSWORD1', confirmPassword: 'PASSWORD1' });
    expect(result.success).toBe(false);
  });

  it('rejects password without a number', () => {
    const result = signupSchema.safeParse({ ...validData, password: 'PasswordA', confirmPassword: 'PasswordA' });
    expect(result.success).toBe(false);
  });

  it('rejects password shorter than 8 characters', () => {
    const result = signupSchema.safeParse({ ...validData, password: 'Pw1', confirmPassword: 'Pw1' });
    expect(result.success).toBe(false);
  });

  it('rejects mismatched passwords', () => {
    const result = signupSchema.safeParse({ ...validData, confirmPassword: 'DifferentPassword1' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.confirmPassword).toBeDefined();
    }
  });

  it('rejects user under 13 years old', () => {
    const currentYear = new Date().getFullYear();
    const result = signupSchema.safeParse({ ...validData, year: String(currentYear - 10) });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      expect(errors.year).toBeDefined();
    }
  });

  it('accepts user exactly 13 years old', () => {
    const currentYear = new Date().getFullYear();
    const result = signupSchema.safeParse({ ...validData, year: String(currentYear - 13) });
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// loginSchema
// ---------------------------------------------------------------------------
describe('loginSchema', () => {
  const validLogin = {
    email: 'user@example.com',
    password: 'secret123',
    rememberMe: false,
  };

  it('accepts valid login data', () => {
    expect(loginSchema.safeParse(validLogin).success).toBe(true);
  });

  it('rejects invalid email', () => {
    const result = loginSchema.safeParse({ ...validLogin, email: 'bad-email' });
    expect(result.success).toBe(false);
  });

  it('rejects password shorter than 6 characters', () => {
    const result = loginSchema.safeParse({ ...validLogin, password: '12345' });
    expect(result.success).toBe(false);
  });

  it('accepts rememberMe as true', () => {
    expect(loginSchema.safeParse({ ...validLogin, rememberMe: true }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// facilitySignupSchema
// ---------------------------------------------------------------------------
describe('facilitySignupSchema', () => {
  const validFacility = {
    facilityName: 'City Sports Centre',
    facilityType: 'Gymnasium',
    primaryContact: 'Jane Doe',
    address: {
      address: '123 Main Street, Port of Spain',
      latitude: 10.6918,
      longitude: -61.2225,
    },
    phone: '+18681234567',
    email: 'facility@example.com',
    businessRegistrationNumber: 'BRN-12345',
    password: 'Secure123',
    confirmPassword: 'Secure123',
  };

  it('accepts valid facility signup data', () => {
    expect(facilitySignupSchema.safeParse(validFacility).success).toBe(true);
  });

  it('rejects empty facility name', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, facilityName: '' });
    expect(result.success).toBe(false);
  });

  it('rejects facility name exceeding 100 characters', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, facilityName: 'F'.repeat(101) });
    expect(result.success).toBe(false);
  });

  it('rejects empty facility type', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, facilityType: '' });
    expect(result.success).toBe(false);
  });

  it('rejects empty primary contact', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, primaryContact: '' });
    expect(result.success).toBe(false);
  });

  it('rejects missing address string', () => {
    const result = facilitySignupSchema.safeParse({
      ...validFacility,
      address: { address: '', latitude: 10.6918, longitude: -61.2225 },
    });
    expect(result.success).toBe(false);
  });

  it('rejects address without latitude', () => {
    const result = facilitySignupSchema.safeParse({
      ...validFacility,
      address: { address: '123 Main St', latitude: undefined as unknown as number, longitude: -61.2225 },
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid phone number', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, phone: 'not-a-phone' });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, email: 'bad' });
    expect(result.success).toBe(false);
  });

  it('rejects empty business registration number', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, businessRegistrationNumber: '' });
    expect(result.success).toBe(false);
  });

  it('rejects password shorter than 6 characters', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, password: '12345', confirmPassword: '12345' });
    expect(result.success).toBe(false);
  });

  it('rejects mismatched passwords', () => {
    const result = facilitySignupSchema.safeParse({ ...validFacility, confirmPassword: 'WrongPass' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.confirmPassword).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// dayScheduleSchema
// ---------------------------------------------------------------------------
describe('dayScheduleSchema', () => {
  it('accepts valid day schedule', () => {
    const result = dayScheduleSchema.safeParse({ isOpen: true, openTime: '08:00', closeTime: '18:00' });
    expect(result.success).toBe(true);
  });

  it('rejects missing isOpen', () => {
    const result = dayScheduleSchema.safeParse({ openTime: '08:00', closeTime: '18:00' });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// facilityOnboardingStep1Schema
// ---------------------------------------------------------------------------
describe('facilityOnboardingStep1Schema', () => {
  const validStep1 = {
    description: 'A great facility',
    openingHours: {
      monday: { isOpen: true, openTime: '08:00', closeTime: '20:00' },
      tuesday: { isOpen: false, openTime: '', closeTime: '' },
    },
  };

  it('accepts valid step 1 data', () => {
    expect(facilityOnboardingStep1Schema.safeParse(validStep1).success).toBe(true);
  });

  it('accepts without description (optional)', () => {
    const { description: _, ...noDesc } = validStep1;
    expect(facilityOnboardingStep1Schema.safeParse(noDesc).success).toBe(true);
  });

  it('rejects description exceeding 500 characters', () => {
    const result = facilityOnboardingStep1Schema.safeParse({
      ...validStep1,
      description: 'D'.repeat(501),
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// facilityOnboardingStep2Schema
// ---------------------------------------------------------------------------
describe('facilityOnboardingStep2Schema', () => {
  const validStep2 = {
    fieldTypes: [{ name: 'Basketball court', quantity: 1 }],
    facilityFeatures: [{ name: 'Courts', quantity: 4 }],
    amenities: [{ name: 'Showers', added: true }],
    equipment: [{ name: 'Rackets', quantity: 10 }],
  };

  it('accepts valid step 2 data', () => {
    expect(facilityOnboardingStep2Schema.safeParse(validStep2).success).toBe(true);
  });

  it('accepts empty arrays', () => {
    const result = facilityOnboardingStep2Schema.safeParse({
      fieldTypes: [],
      facilityFeatures: [],
      amenities: [],
      equipment: [],
    });
    expect(result.success).toBe(true);
  });

  it('rejects facility feature with empty name', () => {
    const result = facilityFeatureSchema.safeParse({ name: '', quantity: 1 });
    expect(result.success).toBe(false);
  });

  it('rejects equipment with negative quantity', () => {
    const result = equipmentSchema.safeParse({ name: 'Balls', quantity: -1 });
    expect(result.success).toBe(false);
  });

  it('rejects amenity with empty name', () => {
    const result = amenitySchema.safeParse({ name: '' });
    expect(result.success).toBe(false);
  });
});
