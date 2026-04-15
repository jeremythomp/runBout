# runBout — planned changes checklist

Use this file as the backlog when implementing product changes. Check items off (`[x]`) as they ship.

**Related code:** [components/AdBanner.tsx](components/AdBanner.tsx), [app/(app)/(tabs)/(home)/index.tsx](app/(app)/(tabs)/(home)/index.tsx), [components/CreateEventForm.tsx](components/CreateEventForm.tsx), [components/LocationPicker.tsx](components/LocationPicker.tsx), [services/FacilityService.ts](services/FacilityService.ts).

## Completed

- [x] **Firebase account / project switch** — app and native config pointed at the new Firebase project (e.g. `GoogleService-Info.plist`, `google-services.json`, `.firebaserc`, rules deployment target as applicable).

---

## 1. Ads carousel — dynamic / timed

**Current state:** [components/AdBanner.tsx](components/AdBanner.tsx) auto-advances every **5 seconds** when there is more than one ad (`setInterval` + `scrollViewRef.scrollTo`). Single-ad and empty states skip the timer.

- [ ] Confirm the production interval (keep 5s or change).
- [ ] Decide whether auto-play should **pause** while the user is manually swiping or interacting (today the timer keeps running).
- [ ] **Wire real ads:** [app/(app)/(tabs)/(home)/index.tsx](app/(app)/(tabs)/(home)/index.tsx) currently passes `<AdBanner ads={[]} />`. Load ads from Firestore (or your chosen source) and pass them into `AdBanner`.

---

## 2. Swipe and/or navigation arrows

**Current state:** Multiple ads use a horizontal `ScrollView` with `pagingEnabled`, so users can **swipe** between ads. **Prev/next arrow controls are not implemented.**

- [ ] Choose UX: swipe only, arrows only, or both (consider accessibility).
- [ ] If adding arrows: prev/next should call `scrollTo` and stay in sync with `currentIndex` and the dot indicators.

---

## 3. Full-flyer modal with swipe/nav inside the modal

**Current state:** `onAdPress` is optional; default behavior logs `ad.link`. There is **no** modal or full-resolution flyer viewer.

- [ ] On ad press, open a modal or full-screen viewer that shows the **entire** uploaded flyer (appropriate `resizeMode`; add pinch/zoom if desired).
- [ ] Pass the **full ad list + initial index** into the modal so users can swipe or use arrows **inside** the expanded view (same mental model as the home strip).
- [ ] Consider **expo-image** for caching and performance if many remote assets are used.

**Target UX (reference):**

```mermaid
flowchart LR
  homeStrip[Home_AdBanner]
  modal[FullFlyerModal]
  homeStrip -->|tap| modal
  homeStrip -->|swipe_or_auto| homeStrip
  modal -->|swipe_or_arrows| modal
```

---

## 4. Android beta testing

**Facts:**

- **TestFlight is iOS-only.** There is no Android equivalent named TestFlight.
- **Android distribution options** (pick what fits the team): Google Play Console **internal** / **closed** / **open** testing; **Firebase App Distribution**; **EAS Build** + internal distribution for Expo. Add links to current Google and Expo documentation when you finalize the process.

- [ ] Document the chosen Android testing path for the team.
- [ ] Document how testers install updates (Play track vs APK/App Bundle vs Firebase).

---

## 5. Pause in-app funds until banking is sorted

**Current state:** No obvious in-app payment processor (e.g. Stripe) in the app codebase; [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) still treats payments as future work. Facility equipment editing includes a “Cost ($)” field in [components/modals/EquipmentEditModal.tsx](components/modals/EquipmentEditModal.tsx); clarify whether that remains **informational only** or must be hidden/disabled.

- [ ] Audit all flows and copy that imply the app **collects**, **holds**, or **transfers** money.
- [ ] Adjust UX: e.g. disable payment CTAs, clarify that settlement is **offline**, update terms/support copy as needed.
- [ ] Document the **offline transfer** expectation for facilities and users.

---

## 6. Super user (platform owner) — ads + facility acceptance

**Current state:** Facility signup in [components/SignupFormFacility.tsx](components/SignupFormFacility.tsx) and onboarding ([app/(onboarding)/facility.tsx](app/(onboarding)/facility.tsx), [app/(onboarding)/facility-step2.tsx](app/(onboarding)/facility-step2.tsx)) complete without a **platform-level** approval step. “Admin” in [app/(app)/profile.tsx](app/(app)/profile.tsx) / [components/modals/AdminAddModal.tsx](components/modals/AdminAddModal.tsx) refers to **facility** admins, not a global owner.

- [ ] **Auth model:** e.g. Firebase custom claims (`platformAdmin`) and/or Firestore `users/{uid}` flag; update **Firestore security rules** so only privileged accounts can manage ads and approvals.
- [ ] **Owner surfaces:** screens or flows for (a) managing ads (CRUD, ordering, publish windows), (b) **pending facilities** — approve / reject, optional email or in-app notifications.
- [ ] **Security:** privilege cannot be granted from the client alone; use Admin SDK (or equivalent) for claim assignment; validate on every sensitive read/write.

---

## 7. Facilities list during event creation (alternative to map)

**Current state:** Location is set via [components/LocationPicker.tsx](components/LocationPicker.tsx) in [components/CreateEventForm.tsx](components/CreateEventForm.tsx) (map, search, `findClosestFacility` when facility detection is enabled). On submit, [app/(app)/(tabs)/(create)/index.tsx](app/(app)/(tabs)/(create)/index.tsx) calls `findClosestFacility` again and routes to [app/(app)/(tabs)/(create)/facilityOptions.tsx](app/(app)/(tabs)/(create)/facilityOptions.tsx) or [app/(app)/(tabs)/(create)/confirm.tsx](app/(app)/(tabs)/(create)/confirm.tsx). There is **no** “browse all facilities” list for users who avoid the map.

- [x] Add a **list/browse path** (button, tab, or modal on the create flow) that loads registered facilities via [services/FacilityService.ts](services/FacilityService.ts) (or a dedicated query) and lets the user pick one **without** using the map. Implemented as a "Facilities" FAB button on the map that slides up a vertical scrollable list of facilities as a bottom sheet overlay inside [components/LocationPicker.tsx](components/LocationPicker.tsx).
- [x] On selection, set `location` (coordinates, address/name) and `facilityId` the same way as the map path so `facilityOptions` / `confirm` behave consistently.
- [ ] UX: empty and loading states, errors; map remains available as a second option (map is the primary path; facility list is the alternative).

---

## How to use this with the AI / contributors

When asking for app changes, mention **“follow CHANGE_CHECKLIST.md”** or paste the relevant section so work stays aligned with this backlog. [CLAUDE.md](CLAUDE.md) also points here for planned product work.
