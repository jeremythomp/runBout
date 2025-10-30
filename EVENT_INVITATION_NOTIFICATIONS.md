# Event Invitation Notifications

## Overview
Event invitation notifications are automatically created when a user creates an event and invites friends from their friends list to participate.

## Implementation Details

### How It Works

When a user creates an event and selects participants:

1. **Event Creation**: The event is created in Firestore with the participants array
2. **Notification Creation**: For each participant ID in the array, a notification is created
3. **User Information**: The system fetches the creator's name from their user document
4. **Date Formatting**: Event date and time are formatted in a user-friendly way
5. **Async Processing**: Notifications are sent asynchronously and don't block event creation

### Code Flow

```typescript
// In EventService.createEvent()
async createEvent(eventData: CreateEventFormData): Promise<string> {
  // 1. Create the event
  const docRef = await addDoc(eventsRef, eventDoc);
  const eventId = docRef.id;

  // 2. Get creator's name
  const currentUserName = await getUserName(user.uid);

  // 3. Format date/time
  const dateStr = eventDate.toLocaleDateString('en-US', { 
    weekday: 'short', month: 'short', day: 'numeric' 
  });
  const timeStr = eventDate.toLocaleTimeString('en-US', { 
    hour: 'numeric', minute: '2-digit', hour12: true 
  });

  // 4. Create notifications for each participant
  if (eventData.participants && eventData.participants.length > 0) {
    const notificationPromises = eventData.participants.map(participantId =>
      createNotification(
        participantId,
        "event_invitation",
        "Event Invitation",
        `${currentUserName} invited you to "${eventData.name}" on ${dateStr} at ${timeStr}`,
        eventId,
        user.uid
      )
    );

    // 5. Send all notifications (without blocking if one fails)
    await Promise.allSettled(notificationPromises);
  }

  return eventId;
}
```

### Notification Structure

```typescript
{
  userId: "participant-uid",              // Who receives the notification
  type: "event_invitation",               // Notification type
  title: "Event Invitation",              // Display title
  message: "John Doe invited you to \"Basketball Game\" on Fri, Nov 1 at 7:00 PM",
  read: false,                            // Initially unread
  createdAt: Timestamp,                   // When created
  relatedEventId: "event-123",           // Link to the event
  relatedUserId: "creator-uid"           // Link to who invited them
}
```

### Message Format

The notification message includes:
- **Creator's Name**: First Last name or email
- **Event Name**: The name of the event in quotes
- **Date**: Formatted as "Fri, Nov 1"
- **Time**: Formatted as "7:00 PM"

Example: `John Doe invited you to "Basketball Game" on Fri, Nov 1 at 7:00 PM`

## UI Display

### Notification Icon
- **Icon**: Blue mail envelope (`mail-outline`)
- **Color**: `#00B0FF` (primary blue)
- **Background**: Light blue with 10% opacity

### In Notifications Screen
```
┌─────────────────────────────────────┐
│  📧  Event Invitation               │
│      John Doe invited you to        │
│      "Basketball Game" on           │
│      Fri, Nov 1 at 7:00 PM         │
│                      2 hours ago    │
└─────────────────────────────────────┘
```

## Error Handling

### Graceful Failure
- If notification creation fails for one participant, others still receive their notifications
- Event creation succeeds even if all notifications fail
- Errors are logged but don't throw

### Reasons for Failure
1. **User Not Found**: Participant user document doesn't exist
2. **Permission Denied**: Firestore rules prevent notification creation
3. **Network Issues**: Temporary connectivity problems
4. **Invalid Data**: Malformed participant ID

### Logging
```typescript
console.error(`Error creating notification for participant ${participantId}:`, notificationError);
```

## Testing

### Manual Testing Steps

1. **Setup**: Log in as User A, have User B available
2. **Add Friend**: User A adds User B as a friend
3. **Create Event**:
   - Navigate to Create Event screen
   - Fill in event details (name, sport, location, date/time)
   - Select User B from the participants list
   - Submit the event
4. **Verify Notification**:
   - Log in as User B
   - Check notification badge appears
   - Open notifications screen
   - Verify invitation notification is displayed
5. **Multiple Invites**:
   - Create another event with multiple participants
   - Verify each participant receives their notification

### Test Cases

| Test Case | Expected Result |
|-----------|----------------|
| Create event with 1 participant | 1 notification created |
| Create event with 3 participants | 3 notifications created |
| Create event with 0 participants | 0 notifications created |
| Create event, one participant fails | Event created, partial notifications sent |
| Participant views notification | Badge count decreases |
| Event creator doesn't receive notification | Only participants notified |

## Edge Cases Handled

### 1. No Participants Selected
- **Behavior**: Event is created, no notifications sent
- **Code**: `if (eventData.participants && eventData.participants.length > 0)`

### 2. Creator in Participants List
- **Current Behavior**: Creator would receive their own notification
- **Potential Enhancement**: Filter out creator from notification recipients

### 3. Invalid Participant ID
- **Behavior**: Error is logged, other notifications still sent
- **Code**: Individual try-catch per participant

### 4. Event Creation Fails
- **Behavior**: No notifications are sent
- **Reason**: Notifications are created after event is successfully added to Firestore

### 5. User Document Doesn't Exist
- **Behavior**: Default name "Someone" is used
- **Fallback**: `currentUserName = 'Someone'`

## Future Enhancements

### 1. Notification Actions
Add "Accept" and "Decline" buttons to invitations:
```typescript
{
  ...notification,
  actions: [
    { id: 'accept', label: 'Accept', action: 'join_event' },
    { id: 'decline', label: 'Decline', action: 'decline_event' }
  ]
}
```

### 2. Batch Notifications
For events with many participants, batch notification creation:
```typescript
// Create notifications in batches of 100
const batchSize = 100;
for (let i = 0; i < participants.length; i += batchSize) {
  const batch = participants.slice(i, i + batchSize);
  await createBatchNotifications(batch, eventData);
}
```

### 3. Rich Notifications
Include event preview image or location map

### 4. Notification Preferences
Respect user's event invitation notification settings

### 5. Deep Linking
Tap notification to navigate directly to event details

### 6. Smart Timing
Avoid sending notifications for events far in the future (e.g., > 30 days)

### 7. Participant Confirmation
Track who has viewed/accepted the invitation

### 8. Reminder Notifications
Send reminder notifications closer to event start time

## Performance Considerations

### Concurrent Notifications
- Uses `Promise.allSettled()` to send notifications in parallel
- Doesn't block event creation
- Maximum concurrent operations: Number of participants

### Database Writes
- 1 event write + N notification writes (N = number of participants)
- All writes happen after event creation succeeds
- Notifications use separate Firestore collection

### Optimization Tips
1. **Limit Participants**: Set reasonable max (e.g., 50) per event
2. **Index Notifications**: Ensure userId and createdAt are indexed
3. **Cleanup Old Notifications**: Implement auto-deletion after 30 days
4. **Use Cloud Functions**: Move notification creation to server-side for better reliability

## Security

### Firestore Rules
```javascript
match /notifications/{notificationId} {
  // Anyone can create notifications (event creator sends to participants)
  allow create: if request.auth != null;
  
  // Only the recipient can read their notifications
  allow read: if request.auth != null && 
    resource.data.userId == request.auth.uid;
  
  // Only the recipient can update/delete their notifications
  allow update, delete: if request.auth != null && 
    resource.data.userId == request.auth.uid;
}
```

### Privacy Considerations
- Participants receive event details in notification
- Private events: Only invited participants can see notification
- Public events: Anyone can see in community events
- User names visible in notifications

## Monitoring

### Metrics to Track
1. **Notification Success Rate**: % of notifications successfully created
2. **Delivery Time**: Time from event creation to notification creation
3. **Read Rate**: % of notifications that are viewed
4. **Badge Accuracy**: Unread count matches actual unread notifications

### Logging
```typescript
console.log(`Created ${successCount}/${totalCount} notifications for event ${eventId}`);
console.error(`Failed to create notification for participant ${participantId}:`, error);
```

## Related Documentation
- [NOTIFICATIONS_IMPLEMENTATION.md](./NOTIFICATIONS_IMPLEMENTATION.md) - Full notifications system
- [services/EventService.ts](./services/EventService.ts) - Event creation logic
- [services/NotificationsService.ts](./services/NotificationsService.ts) - Notification functions

## Conclusion

Event invitation notifications provide a seamless way to keep users informed when they're invited to events. The implementation is robust, handles failures gracefully, and provides a great user experience with informative, timely notifications.

