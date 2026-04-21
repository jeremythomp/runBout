import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  isNotificationTypeEnabled,
  normalizeNotificationPreferences,
  notificationTypeToPreferenceKey,
} from '@/utils/notificationPreferences';

describe('normalizeNotificationPreferences', () => {
  it('returns defaults for undefined', () => {
    expect(normalizeNotificationPreferences(undefined)).toEqual(
      DEFAULT_NOTIFICATION_PREFERENCES
    );
  });

  it('returns defaults for null', () => {
    expect(normalizeNotificationPreferences(null)).toEqual(
      DEFAULT_NOTIFICATION_PREFERENCES
    );
  });

  it('returns defaults for non-object', () => {
    expect(normalizeNotificationPreferences('x')).toEqual(
      DEFAULT_NOTIFICATION_PREFERENCES
    );
  });

  it('merges partial object with defaults', () => {
    expect(
      normalizeNotificationPreferences({
        eventUpdates: true,
        emailEnabled: true,
      })
    ).toEqual({
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      eventUpdates: true,
      emailEnabled: true,
    });
  });

  it('ignores non-boolean fields and uses defaults for those keys', () => {
    expect(
      normalizeNotificationPreferences({
        invitations: 'yes',
        reminders: false,
        extraKey: 1,
      } as unknown as Record<string, unknown>)
    ).toEqual({
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      reminders: false,
    });
  });
});

describe('notificationTypeToPreferenceKey', () => {
  it('maps invitation-related types', () => {
    expect(notificationTypeToPreferenceKey('event_invitation')).toBe(
      'invitations'
    );
    expect(notificationTypeToPreferenceKey('event_invite_accepted')).toBe(
      'invitations'
    );
    expect(notificationTypeToPreferenceKey('event_invite_declined')).toBe(
      'invitations'
    );
  });

  it('maps eventUpdates types including organiser and booking', () => {
    expect(notificationTypeToPreferenceKey('organiser_new_event')).toBe(
      'eventUpdates'
    );
    expect(notificationTypeToPreferenceKey('booking_request')).toBe(
      'eventUpdates'
    );
  });

  it('returns null for unknown types', () => {
    expect(notificationTypeToPreferenceKey('future_type')).toBeNull();
  });
});

describe('isNotificationTypeEnabled', () => {
  const allOn = {
    invitations: true,
    reminders: true,
    friendRequests: true,
    eventUpdates: true,
    pushEnabled: true,
    emailEnabled: true,
  };

  const allOffCategories = {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    invitations: false,
    reminders: false,
    friendRequests: false,
    eventUpdates: false,
  };

  it('returns true for unknown notification types', () => {
    expect(isNotificationTypeEnabled(allOffCategories, 'unknown_future')).toBe(
      true
    );
  });

  it('respects invitations flag', () => {
    expect(
      isNotificationTypeEnabled(allOffCategories, 'event_invitation')
    ).toBe(false);
    expect(isNotificationTypeEnabled(allOn, 'event_invitation')).toBe(true);
  });

  it('respects friendRequests flag', () => {
    expect(
      isNotificationTypeEnabled(allOffCategories, 'friend_request')
    ).toBe(false);
  });

  it('respects eventUpdates flag for organiser_new_event', () => {
    expect(
      isNotificationTypeEnabled(allOffCategories, 'organiser_new_event')
    ).toBe(false);
    expect(isNotificationTypeEnabled(allOn, 'organiser_new_event')).toBe(true);
  });
});
