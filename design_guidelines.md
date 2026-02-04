# Hearth Design Guidelines

## Brand Identity

**Purpose**: Hearth is a private, offline-first memory and journaling app designed to help users intentionally record and keep individual days of their life.

**Tone**: Quiet, grounded, human, safe, timeless. The interface should feel like paper and print rather than tiles or dashboards.

**Memorable Element**: A calm, warm aesthetic with serif typography for dates and generous whitespace that respects the content like a physical journal.

---

## Navigation Architecture

**Root Navigation**: Bottom tab bar (fixed, always visible)

**Tabs**:
1. **Today** - Capture and reflect on the current day
2. **Timeline** - Browse past entries chronologically
3. **Settings** - App preferences and account

Tab labels use text and icons together. Tab order is always the same.

---

## Screen-by-Screen Specifications

### 1. Today Screen
- **Purpose**: Create or view today's entry
- **Layout**: 
  - Transparent header with date as title (Fraunces Medium)
  - Scrollable content area
  - Safe area: top = headerHeight + 24px, bottom = tabBarHeight + 24px
- **Components**: Entry card (if exists), empty state prompt, floating add button
- **Empty State**: Illustration with prompt to create today's entry

### 2. Timeline Screen
- **Purpose**: Browse all past entries
- **Layout**:
  - Transparent header with "Timeline" title
  - Scrollable list of entry cards
  - Safe area: top = headerHeight + 24px, bottom = tabBarHeight + 24px
- **Components**: Date-grouped entry cards, month/year section headers
- **Empty State**: Illustration encouraging first entry

### 3. Settings Screen
- **Purpose**: App preferences and user profile
- **Layout**:
  - Default navigation header
  - Scrollable form
  - Safe area: top = 24px, bottom = tabBarHeight + 24px
- **Components**: Avatar, display name, theme toggle, backup settings, about/legal links

### 4. Entry Detail Modal (from card tap)
- **Purpose**: Read or edit a full entry
- **Layout**: Full-screen modal with soft background blur, close button in header
- **Components**: Date header, entry text, edit button, delete option (nested in menu)

---

## Color Palette

- **Primary Background**: #F6F1EB (warm cream)
- **Surface**: #F6F1EB (cards match background)
- **Primary Text**: #2E2B28 (soft charcoal)
- **Secondary Text**: #8A7F74 (muted clay)
- **Primary/Accent**: #4F6B5A (quiet moss green)
- **Secondary Accent**: #A9B8AE (faded sage)

Use accent colors sparingly. Prioritize readability and warmth.

---

## Typography

**Primary (Serif)**: Fraunces — Regular, Medium
- Used for: dates, headers, titles

**Secondary (Sans-Serif)**: Inter — Regular, Medium  
- Used for: body text, buttons, inputs, labels, settings

**Principles**: No all-caps. Generous line spacing. Comfortable readability.

---

## Visual Design

- **Cards**: 16px rounded corners, 16px internal padding, match background color
- **Spacing**: 16px minimum horizontal padding, generous vertical spacing
- **Shadows**: Subtle drop shadows on floating buttons (offsetY: 2, opacity: 0.10, radius: 2)
- **Feedback**: All touchable components have visual feedback
- **Motion**: Slow, intentional transitions. Calm and predictable.
- **Modals**: Soft background blur, card expands to full screen

---

## Assets to Generate

1. **icon.png** - App icon with journal/hearth motif in warm cream and moss green tones — *Used on device home screen*

2. **splash-icon.png** - Simplified icon for launch screen — *Used during app launch*

3. **empty-today.png** - Subtle illustration of blank journal page or hearth glow — *Used on Today screen when no entry exists*

4. **empty-timeline.png** - Illustration of open journal with turning pages — *Used on Timeline screen when no entries exist*

5. **default-avatar.png** - Neutral, warm-toned user avatar — *Used in Settings screen*

All assets must use the defined color palette and feel hand-drawn or organic, not digital or geometric.