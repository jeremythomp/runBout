# Firestore Database Seeding

This guide explains how to seed your Firebase Firestore database with sample data.

## Prerequisites

Before running the seeding script, you need to set up Firebase Admin SDK authentication. Choose one of the following methods:

### Option 1: Use Firebase CLI (Recommended for Local Development)

1. Install Firebase CLI if you haven't already:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Set your application default credentials:
   ```bash
   firebase login:application-default
   ```

### Option 2: Use Service Account Key

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`my-runbout-app`)
3. Go to Project Settings → Service Accounts
4. Click "Generate New Private Key"
5. Save the JSON file securely (keep it out of version control!)
6. Set the environment variable:
   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-key.json"
   ```

### Option 3: Manually Configure in Script

Edit `scripts/seedFirestore.js` and uncomment/modify the service account section:
```javascript
const serviceAccount = require('../path-to-your-service-account-key.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'my-runbout-app'
});
```

## Running the Seeding Script

Once authentication is set up, run:

```bash
npm run seed-firestore
```

Or directly:

```bash
node scripts/seedFirestore.js
```

## What Gets Created

The script will create:

- **10 sample users** with:
  - Random names and email addresses
  - Date of birth (ages 18-50)
  - 2-5 randomly selected sports interests
  - Some friend relationships between users

- **15 sample events** with:
  - Various sport types (all 12 sports represented)
  - Random locations from popular Barbadian sports venues and beaches (Kensington Oval, National Stadium, Queen's Park, Garrison Savannah, Carlisle Bay, etc.)
  - Start times 1-30 days in the future (all events guaranteed to be in the future)
  - Times between 6 AM and 7 PM
  - Duration of 1-4 hours
  - Mix of Public (70%) and Private (30%) events
  - Some participants already joined

## Customizing the Data

You can edit `scripts/seedFirestore.js` to customize:

- **Number of users/events**: Change the loop counts in `generateSampleUsers()` and `generateSampleEvents()`
- **Locations**: Modify the `SAMPLE_LOCATIONS` array with your own Barbadian coordinates
- **Event distribution**: Adjust the random distributions for event timing, participants, etc.

## Important Notes

⚠️ **Warning**: This script will write data to your production Firebase project (`my-runbout-app`). If you want to seed a different environment, update the `projectId` in the script.

⚠️ **Security**: Never commit service account keys to version control. Add them to `.gitignore`.

## Troubleshooting

**Error: "The default Firebase app does not exist"**
- Make sure you've set up authentication using one of the methods above
- Verify your Firebase CLI is logged in: `firebase login`

**Error: "Permission denied"**
- Check your Firestore security rules
- Ensure your service account or user has write permissions

**Error: "Failed to parse application credentials"**
- Verify your service account key file is valid JSON
- Check the file path is correct

