# Hearth - Memory & Journaling App

## Overview
Hearth is a private, offline-first memory and journaling app designed to help users intentionally record and keep individual days of their life. The experience is calm, personal, reflective, and timeless.

## Project Architecture

### Tech Stack
- **Frontend**: React Native with Expo
- **Backend**: Express.js (minimal - primarily for landing page)
- **Storage**: AsyncStorage for offline-first local persistence
- **Navigation**: React Navigation 7+ with bottom tabs

### Directory Structure
```
client/
├── App.tsx                 # Root app with fonts, providers
├── components/             # Reusable UI components
│   ├── EntryCard.tsx      # Journal entry preview card
│   ├── EmptyState.tsx     # Empty state with illustration
│   ├── FloatingButton.tsx # FAB for adding entries
│   ├── SettingsRow.tsx    # Settings list item
│   ├── SettingsSection.tsx # Settings group container
│   ├── ThemedText.tsx     # Typography with Fraunces/Inter fonts
│   └── ...
├── constants/
│   └── theme.ts           # Hearth color palette, spacing, typography
├── context/
│   └── EntriesContext.tsx # Entry state management with AsyncStorage
├── hooks/
│   ├── useTheme.ts        # Theme access hook
│   └── useScreenOptions.ts # Navigation screen options
├── navigation/
│   ├── MainTabNavigator.tsx # Today, Timeline, Settings tabs
│   └── RootStackNavigator.tsx # Main stack with modals
└── screens/
    ├── TodayScreen.tsx      # Current day entry view
    ├── TimelineScreen.tsx   # All entries chronologically
    ├── SettingsScreen.tsx   # App preferences
    ├── EntryDetailScreen.tsx # Full entry view modal
    └── EntryEditorScreen.tsx # Create/edit entry modal

assets/images/
├── icon.png               # App icon (hearth flame)
├── splash-icon.png        # Splash screen icon
├── empty-today.png        # Empty state for Today
├── empty-timeline.png     # Empty state for Timeline
└── default-avatar.png     # Settings avatar
```

## Design Guidelines

### Color Palette
- **Primary Background**: #F6F1EB (warm cream)
- **Primary Text**: #2E2B28 (soft charcoal)
- **Secondary Text**: #8A7F74 (muted clay)
- **Accent**: #4F6B5A (quiet moss green)
- **Secondary Accent**: #A9B8AE (faded sage)

### Typography
- **Fraunces** (serif): Headers, dates, titles
- **Inter** (sans-serif): Body text, buttons, labels

### Principles
- Calm, warm, paper-like aesthetic
- No all-caps text
- Generous spacing and line height
- Subtle animations with slow, intentional motion
- Cards with 16px rounded corners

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
  content: string;     // Journal text
  createdAt: string;   // ISO timestamp
  updatedAt: string;   // ISO timestamp
}
```

## Key Features
- **Today Screen**: Write or view today's journal entry
- **Timeline**: Browse all past entries chronologically by month
- **Entry Detail**: Full-screen reading experience with edit/delete
- **Entry Editor**: Distraction-free writing with autosave prompt
- **Settings**: Entry count, daily reminder toggle, about/privacy info

## User Preferences
- Offline-first design - all data stored locally
- No account required
- Privacy focused - no analytics or tracking
