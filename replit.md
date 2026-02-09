# HearthNote - Memory & Journaling App

## Overview
HearthNote is a private, offline-first memory and journaling app designed to help users intentionally record and remember individual days of their life. The experience is calm, personal, reflective, and timeless.

## Project Architecture

### Tech Stack
- **Frontend**: React Native with Expo
- **Backend**: Express.js (minimal - primarily for landing page)
- **Storage**: AsyncStorage for offline-first local persistence
- **Navigation**: React Navigation 7+ with bottom tabs

### Directory Structure
```
client/
├── App.tsx                    # Root app with fonts, providers
├── components/
│   ├── CalendarModal.tsx     # Month calendar with entry dots
│   ├── EmptyState.tsx        # Empty state with illustration
│   ├── ExpandedDayModal.tsx  # Modal for viewing/editing timeline entries
│   ├── PhotoViewer.tsx       # Fullscreen photo carousel with zoom
│   ├── TimelineCard.tsx      # Landscape timeline entry card (3:2 ratio)
│   ├── ThemedText.tsx        # Typography with Fraunces/Inter fonts
│   └── ...
├── constants/
│   └── theme.ts              # Hearth color palette, spacing, typography
├── context/
│   ├── EntriesContext.tsx    # Entry state management with AsyncStorage
│   └── SettingsContext.tsx   # User preferences management
├── hooks/
│   ├── useTheme.ts           # Theme access hook
│   └── useScreenOptions.ts   # Navigation screen options
├── navigation/
│   ├── MainTabNavigator.tsx  # Today, Timeline, Settings tabs
│   └── RootStackNavigator.tsx # Main stack with modals
└── screens/
    ├── TodayScreen.tsx       # Current day entry with modular layout
    ├── TimelineScreen.tsx    # All entries chronologically
    └── SettingsScreen.tsx    # App preferences

assets/images/
├── icon.png                  # App icon (hearth flame)
├── splash-icon.png           # Splash screen icon
├── empty-today.png           # Empty state for Today
├── empty-timeline.png        # Empty state for Timeline
└── default-avatar.png        # Settings avatar
```

## Design Guidelines

### Color Palette (Updated)
- **Background**: #F6F4EF (light neutral cream)
- **Card Background**: #EEEAE3 (slightly darker, paper-like)
- **Input Background**: #FFFFFF (pure white)
- **Photo Placeholder**: #E5E2DC (warm gray)
- **Primary Text**: #2C2A27 (deep warm charcoal)
- **Secondary Text**: #8E8A83 (muted warm gray)
- **Accent**: #AEBDAF (muted sage green)

### Typography
- **Fraunces** (serif): Headers, dates, titles
- **Inter** (sans-serif): Body text, inputs, buttons, labels

### Principles
- Light, neutral, calm, paper-like aesthetic
- NOT dark or black backgrounds
- Generous spacing and line height
- Subtle shadows on cards
- Cards with 22px rounded corners

## Running the App

### Development
```bash
npm run expo:dev    # Start Expo dev server (port 8081)
npm run server:dev  # Start Express backend (port 5000)
```

### Testing
- Scan QR code from Replit URL bar to test on device via Expo Go
- Web preview available at port 8081

## Data Model

### Entry
```typescript
interface Entry {
  id: string;
  date: string;        // YYYY-MM-DD format
  headline?: string;   // One-line summary
  content: string;     // Brain dump / notes
  photos: string[];    // Array of photo URIs
  createdAt: string;   // ISO timestamp
  updatedAt: string;   // ISO timestamp
}
```

## Key Features

### Today Tab (Updated Layout)

**Static Header (does not scroll):**
- Title row: 56pt height, CENTERED "Today" (26pt, Fraunces)
- Date navigation row: 44pt height with:
  - Left/right chevrons to navigate days
  - Centered date text (16pt)
  - Calendar icon on far right (18pt)

**Today Card (modular structure):**
- Card background: #EEEAE3, corner radius 22pt
- Edit/X button in top-right inside card

**Module 1: Photo Area**
- Height: 260pt (large) / 220pt (small phones)
- Corner radius: 18pt
- Photos displayed with aspect-fit (never cropped)
- Add photo button: top-right, circular, 34pt
- Thumbnail strip when multiple photos exist

**Module 2: Headline Field**
- Label: "One line headline" (13pt, secondary)
- Input: height 44pt, WHITE background, radius 14pt
- Placeholder: "What made today worth keeping"

**Module 3: Brain Dump Field**
- Label: "Today's notes" (13pt)
- Input: WHITE background, radius 16pt, min height 160pt
- Placeholder: "Talk it out or type it out"
- Microphone button: bottom-right, 34pt circular

**Primary Action Button (fixed above tab bar):**
- Height: 56pt, radius 18pt
- Background: sage green (#AEBDAF)
- Text: "Keep this day" or "Save changes"

**Edit Mode:**
- Edit button appears when entry exists
- X button replaces Edit when in edit mode
- "Leave without saving?" modal for unsaved changes

### Timeline Tab (Updated Layout)

**Static Header:**
- Header height: 72px
- "Timeline" title centered (22pt, Fraunces serif)
- Calendar icon in upper right (#5F6B5B)
- Background: #F6F4EF

**Timeline Card Geometry:**
- Landscape cards with 3:2 aspect ratio (width * 2/3 = height)
- Card width: screen width - 32px (16px margins each side)
- Card background: #EEEAE3, corner radius 16px
- Inner padding: 14px, space between cards: 16px

**Card Layout (40/60 split - IMAGE LEFT, TEXT RIGHT):**
- Left column (40%): Main photo with swipe, thumbnails below (28x28, max 4, +N overlay)
- Right column (60%): Date (abbreviated: "Sun, Feb 1"), headline (17pt), body preview (2-3 lines)
- Photos use aspect-fit (contain, never cropped)
- Swipe horizontally on photo to cycle through images

**Card Colors:**
- Primary text: #2F2F2F
- Secondary text (date, body): #6B6B6B
- Accent (active elements): #AEBDAF

**Card Tap Behavior:**
- Opens ExpandedDayModal (blurred background)
- Modal shows: X close (upper left), Edit button (upper right)
- Date, photo viewer, headline, notes
- Edit mode allows editing headline/content

**Fullscreen Photo Viewer:**
- Background: #F6F4EF
- Swipe horizontally for carousel
- Pinch-to-zoom enabled
- Aspect-fit (never cropped)

### Settings Tab
- Account: Name input
- Privacy & Security: App Lock toggle
- Backups: iCloud backup toggle, Restore button
- Reminders: Daily reminder toggle with time picker
- Data: Export and Delete options
- Experience: Calendar dots toggle, Start screen selector
- About: Version, Privacy policy, Contact, Copyright
- Footer: Entry count display

## User Preferences
- Offline-first design - all data stored locally
- No account required
- Privacy focused - no analytics or tracking
