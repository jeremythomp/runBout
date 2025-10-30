# Notifications System Implementation

## Overview
Implemented a comprehensive notifications system for the RunBout app that includes:
- Friend request notifications
- Notification badge counter
- Global notification state management
- Proper Firestore security rules

## Architecture

### 1. Separate Notifications Collection (Best Practice)
We use a dedicated `notifications` collection in Firestore rather than an array in user documents because:
- **Scalability**: Better performance as user notification counts grow
- **Query Performance**: Can efficiently query by userId, read status, type, etc.
- **Indexing**: Firestore can index notification fields for faster queries
- **Atomic Operations**: Easier to manage individual notification CRUD operations
- **Real-time Updates**: Better support for real-time listeners
- **Storage Efficiency**: Only loads notifications when needed, not the entire user document

### 2. Data Structure

#### Notification Document Schema
```typescript
interface Notification {
  id: string;
  userId: string;  // The user who receives the notification
  type: 'event_invitation' | 'event_reminder' | 'friend_request' | 'event_update' | 'event_cancelled';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  relatedEventId?: string;  // Optional: Link to related event
  relatedUserId?: string;   // Optional: Link to user who triggered notification
}
```

## Implementation Details

### 1. Services Layer

#### NotificationsService.ts
- `getUserNotifications()`: Fetch all notifications for current user
- `getUnreadNotificationCount()`: Get count of unread notifications
- `createNotification()`: Create a new notification for any user
- `clearAllNotifications()`: Delete all notifications for current user
- `markNotificationAsRead()`: Mark a specific notification as read
- `deleteNotification()`: Delete a specific notification

#### FriendsService.ts
Updated to create notifications when adding friends:
```typescript
async addFriend(friendUserId: string) {
  // ... add friend logic ...
  
  // Create notification for the friend
  await createNotification(
    friendUserId,  // Send to the friend
    "friend_request",
    "New Friend Added",
    `${currentUserName} added you as a friend!`,
    undefined,
    currentUser.uid  // Link to the user who added them
  );
}
```

### 2. State Management

#### notificationStore.ts (Zustand)
Global state for notification badge count:
```typescript
interface NotificationStore {
  unreadCount: number;
  isLoading: boolean;
  fetchUnreadCount: () => Promise<void>;
  incrementCount: () => void;
  decrementCount: () => void;
  resetCount: () => void;
  setCount: (count: number) => void;
}
```

### 3. UI Components

#### Header Component
- Shows red badge with unread count
- Automatically fetches count on mount
- Updates dynamically when notifications change

#### Notifications Screen
- Lists all notifications with type-specific icons and colors
- Shows loading and empty states
- Integrates with notification store
- Refreshes badge count after loading
- Resets badge count when clearing all

### 4. Firestore Security Rules

```javascript
match /notifications/{notificationId} {
  // Users can only read their own notifications
  allow read: if request.auth != null && 
    resource.data.userId == request.auth.uid;
  
  // Any authenticated user can create notifications
  allow create: if request.auth != null;
  
  // Users can only update/delete their own notifications
  allow update, delete: if request.auth != null && 
    resource.data.userId == request.auth.uid;
}
```

## User Flow

### Adding a Friend
1. User A searches for User B
2. User A clicks "Add Friend"
3. System adds User B to User A's friends array
4. System creates a notification for User B:
   - Type: `friend_request`
   - Title: "New Friend Added"
   - Message: "{User A's Name} added you as a friend!"
   - relatedUserId: User A's ID
5. User B sees notification badge increase
6. User B opens notifications and sees the new friend notification

### Creating an Event with Invitations
1. User A creates a new event
2. User A selects friends from their friends list as participants
3. System creates the event in Firestore
4. System creates notifications for each invited participant:
   - Type: `event_invitation`
   - Title: "Event Invitation"
   - Message: "{User A's Name} invited you to '{Event Name}' on {Date} at {Time}"
   - relatedEventId: The created event's ID
   - relatedUserId: User A's ID
5. Each invited participant sees their notification badge increase
6. Participants can tap the notification to view event details

### Viewing Notifications
1. User sees red badge on notification icon
2. User taps notification icon
3. Notifications screen opens showing all notifications
4. Badge count refreshes based on unread count
5. User can:
   - View notification details
   - See time ago (e.g., "2 hours ago")
   - Identify notification type by icon color
   - Clear all notifications

## Features

### Notification Badge
- Red circular badge on notification icon
- Shows count up to 99 (displays "99+" for higher counts)
- Automatically updates across all screens
- Persists across app sessions via Firestore

### Notification Icons & Colors
Each notification type has a unique icon and color:
- **Friend Request**: Green person-add icon (#3ADE53)
- **Event Invitation**: Blue mail icon (#00B0FF)
- **Event Reminder**: Yellow time icon (#FFC107)
- **Event Update**: Blue info icon (#00B0FF)
- **Event Cancelled**: Red alert icon (#EF4444)

### Time Formatting
Smart relative time display:
- "just now" (< 1 minute)
- "X minutes ago" (< 1 hour)
- "X hours ago" (< 24 hours)
- "X days ago" (< 7 days)
- "X weeks ago" (< 4 weeks)
- "X months ago" (>= 4 weeks)

### Unread Indicator
- Blue left border on unread notifications
- Distinguished visually from read notifications

## Testing the Implementation

1. **Create Test Users**:
   ```bash
   # Log in as User A
   # Log in as User B (different device/emulator)
   ```

2. **Test Friend Addition**:
   - User A adds User B as friend
   - Verify User B receives notification
   - Check badge count increases for User B
   - Verify notification appears in User B's notifications screen

3. **Test Badge Updates**:
   - Add multiple friends
   - Check badge count accuracy
   - Clear all notifications
   - Verify badge resets to 0

4. **Test Security**:
   - Try to read another user's notifications (should fail)
   - Try to delete another user's notifications (should fail)
   - Verify only own notifications are visible

## Future Enhancements

Potential improvements:
1. **Real-time Updates**: Use Firestore listeners for live notification updates
2. **Push Notifications**: Integrate Firebase Cloud Messaging
3. **Notification Actions**: Add "Accept/Reject" for friend requests
4. **Notification Categories**: Filter by type
5. **Mark as Read**: Tap notification to mark as read
6. **Delete Individual**: Swipe to delete single notification
7. **Notification Settings**: Save user preferences to Firestore
8. **Rich Notifications**: Add images, deep links to events/profiles
9. **Notification History**: Archive old notifications
10. **Batch Operations**: Select multiple notifications to mark read/delete

## Troubleshooting

### Badge Not Updating
- Ensure Firestore rules are deployed: `firebase deploy --only firestore:rules`
- Check notification store is being called
- Verify `fetchUnreadCount()` is executing

### Permission Denied Errors
- Redeploy Firestore rules
- Verify user is authenticated
- Check notification userId matches current user

### Notifications Not Appearing
- Check createNotification is being called
- Verify friendUserId is correct
- Inspect Firestore console for notification documents
- Check error logs for failed writes

## Files Modified/Created

### Created:
- `stores/notificationStore.ts` - Global notification badge state
- `NOTIFICATIONS_IMPLEMENTATION.md` - This documentation

### Modified:
- `services/NotificationsService.ts` - Added createNotification, getUnreadNotificationCount
- `services/FriendsService.ts` - Create notification when adding friend
- `services/EventService.ts` - Create notifications when inviting participants to events
- `components/Header.tsx` - Added notification badge display
- `app/(app)/notifications.tsx` - Integrated with notification store
- `firestore.rules` - Added proper security rules for notifications

## Deployment

To deploy the updated security rules:
```bash
firebase deploy --only firestore:rules
```

To test locally with emulators:
```bash
firebase emulators:start
```

## Conclusion

This implementation follows Firebase best practices by:
- Using a dedicated collection for scalability
- Implementing proper security rules
- Using global state management for UI updates
- Providing a clean, intuitive user experience
- Supporting future extensibility

The system is production-ready and can handle growth as users and notifications increase.

