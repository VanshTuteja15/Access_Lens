# AccessLens — UI Flow & Screen Architecture

**Depends on:** [architecture-and-requirements.md](./architecture-and-requirements.md)  
**Purpose:** Define the user interface flow and per-screen architecture for mock-ups (Phase 3) and implementation (Phase 4).  
**Platforms:** Shared Expo Router screens; camera path on Android, upload-first path on web.

---

## 1. Navigation Overview

### 1.1 Information architecture

```
Root (Expo Router)
├── (tabs)
│   ├── Home
│   ├── Scan          ← camera / capture entry
│   ├── History
│   └── More          ← about, accessibility settings, help
├── Upload            ← modal or stack screen (image picker)
├── Analyzing         ← progress / waiting state
├── Report/[id]       ← score + issue list
├── Issue/[id]        ← issue detail + suggestion
└── Permissions       ← camera / library education + system prompt
```

### 1.2 Primary user journeys

```mermaid
flowchart TD
  Home --> Scan
  Home --> Upload
  Home --> History
  Scan --> Permissions
  Permissions --> ScanLive
  ScanLive --> CaptureConfirm
  CaptureConfirm --> Analyzing
  Upload --> Analyzing
  Analyzing --> Report
  Report --> IssueDetail
  Report --> History
  History --> Report
  Report --> Share
  CaptureConfirm -->|Retake| ScanLive
  Analyzing -->|Error| Retry
  Retry --> Scan
  Retry --> Upload
```

### 1.3 Shared UI shell

| Element | Behaviour |
|---------|-----------|
| Tab bar | Home, Scan, History, More — icons + text labels; ≥44×44 pt hit areas |
| Top bar | Screen title; back button on stack screens with accessible label |
| Safe area | Respect notches / web viewport; no critical controls under system UI |
| Theme | High-contrast default palette; WCAG AA documented per screen |

---

## 2. Global UI Rules (from architecture NFRs)

- Plain-language copy first; WCAG codes as secondary detail  
- Loading, empty, error, and success states on every data-driven screen  
- No colour-only status: pair severity with icon + text  
- Decorative images ignored by screen readers; informative images have alt text  
- Web: keyboard focus visible; Skip to content on tab root if needed  

---

## 3. Screens

Each screen section includes purpose, layout zones, components, states, actions, and accessibility checks to document in Figma.

---

### Screen 01 — Home

**Route:** `/(tabs)/home`  
**Purpose:** Orient the user and start the two main entry points (camera scan vs upload).  
**Maps to:** UC-1, UC-2; FR-01, FR-02

#### Layout

| Zone | Content |
|------|---------|
| Hero | App name **AccessLens** + one-line value prop (“Find accessibility problems in the world around you—and fix them.”) |
| Primary actions | **Scan with camera** (mobile), **Upload screenshot** (all platforms) |
| Secondary | Link/card to **Recent scans** (last 1–3) or empty prompt |
| Footer tip | Short tip: “Good lighting and filling the frame improve results.” |

#### Components

- Brand title (hero-level, not nav-only)  
- Two primary CTAs (buttons, not cards-as-decoration)  
- Compact recent-scan list row (thumbnail + date + overall score)  

#### States

| State | UI |
|-------|-----|
| Default | CTAs + tips |
| Has history | Show up to 3 recent rows |
| Web | Hide or disable camera CTA; emphasize Upload |

#### Actions

| Action | Destination |
|--------|-------------|
| Scan with camera | Scan (or Permissions if needed) |
| Upload screenshot | Upload |
| Tap recent item | Report/[id] |

#### Accessibility checklist

- [ ] Brand and headline hierarchy correct for screen readers  
- [ ] CTA contrast ≥ AA; height/padding ≥ 44 pt  
- [ ] Recent rows have accessible names including score  

---

### Screen 02 — Permissions

**Route:** `/permissions`  
**Purpose:** Explain why camera/library access is needed before the system dialog.  
**Maps to:** FR-15, NFR-05

#### Layout

| Zone | Content |
|------|---------|
| Explanation | Why AccessLens needs camera and/or photos |
| Privacy note | Images used for analysis; keep wording short and honest |
| Actions | **Continue** → system permission; **Not now** → back to Home |

#### States

| State | UI |
|-------|-----|
| Not determined | Education + Continue |
| Denied | Instructions to enable in system Settings + link guidance |
| Granted | Auto-advance to Scan |

#### Accessibility checklist

- [ ] Privacy text readable at AA contrast  
- [ ] Denied state not colour-only  

---

### Screen 03 — Scan (Camera)

**Route:** `/(tabs)/scan`  
**Purpose:** Live viewfinder to frame real-world text/interfaces and capture.  
**Maps to:** FR-01, UC-1  
**Platform:** Android (primary); web falls back to Upload CTA

#### Layout

| Zone | Content |
|------|---------|
| Viewfinder | Full-bleed camera preview |
| Guidance | Subtle frame + short instruction (“Fill the frame with the text”) — not floating badges |
| Controls | Capture shutter; flip camera (if available); open Upload as alternate |
| Status | Permission/error banner if preview unavailable |

#### Components

- Camera preview surface  
- Shutter button (large, centered, ≥44 pt)  
- Secondary text button: **Upload instead**  
- Optional torch toggle if hardware supports it  

#### States

| State | UI |
|-------|-----|
| Live | Preview + shutter |
| No permission | Inline prompt → Permissions |
| Hardware error | Message + Upload instead |
| Web unsupported | Message + Upload primary |

#### Actions

| Action | Destination |
|--------|-------------|
| Capture | Capture Confirm |
| Upload instead | Upload |
| Flip / torch | Stay on Scan |

#### Accessibility checklist

- [ ] Shutter labelled “Capture photo”  
- [ ] Controls remain reachable and labelled when preview is visual-only  
- [ ] Do not rely on colour alone for ready/error  

---

### Screen 04 — Capture Confirm

**Route:** `/capture-confirm`  
**Purpose:** Review the photo before spending an analysis call.  
**Maps to:** FR-01, NFR-03

#### Layout

| Zone | Content |
|------|---------|
| Preview | Captured image edge-to-edge or large preview |
| Actions | **Analyze** (primary), **Retake** (secondary) |

#### States

| State | UI |
|-------|-----|
| Ready | Image + actions |
| Submitting | Disable buttons; navigate to Analyzing |

#### Actions

| Action | Destination |
|--------|-------------|
| Analyze | Analyzing (pass local image URI) |
| Retake | Scan |

#### Accessibility checklist

- [ ] Image has alt (“Captured photo ready to analyze”)  
- [ ] Analyze/Retake meet target size  

---

### Screen 05 — Upload

**Route:** `/upload`  
**Purpose:** Pick a screenshot or gallery image for analysis (mobile + web).  
**Maps to:** FR-02, UC-2

#### Layout

| Zone | Content |
|------|---------|
| Instruction | “Upload a screenshot of a website or app screen.” |
| Primary control | **Choose image** |
| Optional | Drag-and-drop zone on web (same accessible control underneath) |
| Preview | Selected image + **Analyze** / **Choose another** |

#### States

| State | UI |
|-------|-----|
| Empty | Choose image |
| Selected | Preview + Analyze |
| Invalid type/size | Inline error with fix (“Use PNG or JPG under X MB”) |

#### Actions

| Action | Destination |
|--------|-------------|
| Choose image | System picker |
| Analyze | Analyzing |
| Choose another | Stay; reset preview |

#### Accessibility checklist

- [ ] File input / picker button properly labelled  
- [ ] Errors announced (live region on web)  

---

### Screen 06 — Analyzing

**Route:** `/analyzing`  
**Purpose:** Communicate progress while OCR + vision + contrast pipeline runs.  
**Maps to:** NFR-03, §6.3 Analysis Pipeline

#### Layout

| Zone | Content |
|------|---------|
| Status | Progress indicator + rotating plain-language steps (“Reading text…”, “Checking contrast…”, “Writing suggestions…”) |
| Thumbnail | Small preview of source image (optional) |
| Cancel | **Cancel** returns to previous entry screen |

#### States

| State | UI |
|-------|-----|
| In progress | Indeterminate or stepped progress |
| Success | Navigate to Report/[id] |
| Failure | Error message + **Try again** / **New scan** |

#### Actions

| Action | Destination |
|--------|-------------|
| Cancel | Home or prior screen |
| Try again | Re-POST analyze with same image |
| New scan | Scan or Upload |

#### Accessibility checklist

- [ ] Progress updates announced politely (not every tick)  
- [ ] Error text explains next step  

---

### Screen 07 — Report

**Route:** `/report/[id]`  
**Purpose:** Show overall scores, issue list, and entry to details / share.  
**Maps to:** FR-07–10, report contract §6.4, UC-1/UC-2 result

#### Layout

| Zone | Content |
|------|---------|
| Header | Source thumbnail + date/time + source type (camera/upload) |
| Score summary | Overall, contrast, readability — numeric + short plain verdict |
| Issue list | Ranked by severity; each row: icon, title, severity label, chevron |
| Empty issues | Positive state: “No major issues detected” + caveats |
| Footer actions | **Share report**, **Scan again** |

#### Components

- Score meter or large numerals with text verdict (e.g., “Needs work on contrast”)  
- Issue list items (not decorative cards; tappable rows)  
- Severity chip with text + icon  

#### States

| State | UI |
|-------|-----|
| Loaded with issues | Scores + list |
| Loaded clean | Celebration-free positive summary |
| Load error | Retry fetch |

#### Actions

| Action | Destination |
|--------|-------------|
| Tap issue | Issue Detail |
| Share report | System share sheet / copy summary |
| Scan again | Scan or Upload |
| Back | History or Home |

#### Accessibility checklist

- [ ] Scores exposed as text, not only charts  
- [ ] Severity not colour-only  
- [ ] List items have accessible names including severity  

---

### Screen 08 — Issue Detail

**Route:** `/issue/[id]` (or nested under report)  
**Purpose:** Explain one issue and present a concrete fix.  
**Maps to:** FR-07, FR-08

#### Layout

| Zone | Content |
|------|---------|
| Title | Issue title + severity |
| Region | Optional image crop / highlight of affected area |
| Explanation | Plain-language “What’s wrong” |
| Suggestion | “What to do” — colour adjustment, alt-text draft, or layout note |
| Reference | Optional WCAG reference (collapsed or secondary text) |
| Navigation | Prev/next issue within same report |

#### States

| State | UI |
|-------|-----|
| With region | Show highlight on image |
| Without region | Text-only explanation |
| Alt-text suggestion | Editable/copyable suggested alt text when category is altText |

#### Actions

| Action | Destination |
|--------|-------------|
| Copy suggestion | Clipboard + toast/confirmation |
| Next / Previous | Sibling issue |
| Back | Report |

#### Accessibility checklist

- [ ] Highlight region described in text, not only visually  
- [ ] Copy action confirmed accessibly  

---

### Screen 09 — History

**Route:** `/(tabs)/history`  
**Purpose:** Revisit past scans (UC-3, FR-12).  

#### Layout

| Zone | Content |
|------|---------|
| List | Chronological rows: thumbnail, date, overall score, source badge |
| Empty | Illustration-free empty copy + CTA to Scan/Upload |
| Optional filter | Camera vs Upload (simple segmented control) |

#### States

| State | UI |
|-------|-----|
| Empty | CTA to start first scan |
| Populated | Scrollable list |
| Offline stale | Show cached list + subtle sync note |

#### Actions

| Action | Destination |
|--------|-------------|
| Tap row | Report/[id] |
| Empty CTA | Home / Scan / Upload |

#### Accessibility checklist

- [ ] Each row name includes date and score  
- [ ] Filters labelled  

---

### Screen 10 — Share / Export (sheet)

**Route:** modal sheet from Report  
**Purpose:** Export a short summary (FR-14).  

#### Layout

- Options: **Share via system**, **Copy summary text**  
- Preview of text summary (scores + top issues)  

#### Accessibility checklist

- [ ] Modal title and dismiss labelled  
- [ ] Focus trapped appropriately on web  

---

### Screen 11 — More / About

**Route:** `/(tabs)/more`  
**Purpose:** Help, about, and accessibility preferences for the product UI.  

#### Layout

| Zone | Content |
|------|---------|
| About | What AccessLens does (short) |
| Help | How to get a good scan; what results mean |
| Preferences | Text size boost / reduce motion if implemented |
| Legal/privacy | Short privacy summary |

#### Accessibility checklist

- [ ] Preference controls use native-accessible switches  
- [ ] Help content structured with headings  

---

### Screen 12 — Error / Offline (reusable pattern)

**Not a unique route required** — pattern used by Analyzing, Report, History.

| Element | Content |
|---------|---------|
| Title | What failed |
| Body | What the user can do |
| Actions | Retry, go Home, change photo |

---

## 4. Screen-to-Requirement Traceability

| Screen | Requirements |
|--------|--------------|
| Home | FR-01, FR-02 entry |
| Permissions | FR-15, NFR-05 |
| Scan | FR-01, NFR-02 (mobile) |
| Capture Confirm | FR-01 |
| Upload | FR-02, NFR-02 (web+mobile) |
| Analyzing | NFR-03, NFR-04 |
| Report | FR-04–10, report contract |
| Issue Detail | FR-07, FR-08 |
| History | FR-12, FR-13 |
| Share | FR-14 |
| More | NFR-01, NFR-07 |

---

## 5. Component Architecture (UI)

Shared building blocks (implement once; reuse across screens):

| Component | Used on | Notes |
|-----------|---------|-------|
| `AppHeader` | Stack screens | Title + back |
| `PrimaryButton` / `SecondaryButton` | All | Min 44 pt; AA contrast variants |
| `ScoreSummary` | Report, History row | Numbers + text verdict |
| `IssueListItem` | Report | Severity icon + labels |
| `ImagePreview` | Confirm, Upload, Report, Issue | Always pass `accessibilityLabel` |
| `ProgressStatus` | Analyzing | Step messages |
| `EmptyState` | History, Report clean | One message + one CTA |
| `ErrorState` | Analyzing, Report, History | Retry actions |
| `SeverityBadge` | Report, Issue | Icon + text |

Styling: NativeWind tokens aligned to documented WCAG AA pairs (document hex + ratio in Figma notes per SMART Goal 2).

---

## 6. Platform Differences

| Concern | Android | Web |
|---------|---------|-----|
| Capture | Camera Scan flow | Upload-first; Scan tab explains limitation |
| Permissions | Runtime camera/photos | Browser file picker only |
| Share | Native share sheet | Web Share API or clipboard fallback |
| Navigation | Tab + stack | Same routes; ensure URL reflects Report/[id] |

Parity rule (SMART Goal 1): **Analyze → Report** must work end-to-end on both platforms even if capture entry differs.

---

## 7. Suggested Expo Router Map

```
app/
  _layout.tsx                 # root providers
  (tabs)/
    _layout.tsx               # tab bar
    index.tsx                 # Home
    scan.tsx                  # Scan camera
    history.tsx               # History
    more.tsx                  # More / About
  permissions.tsx
  upload.tsx
  capture-confirm.tsx
  analyzing.tsx
  report/[id].tsx
  issue/[id].tsx
```

---

## 8. Phase 3 Mock-Up Deliverable Checklist

For each screen above, Figma (or equivalent) must include:

1. Default layout (mobile frame)  
2. Key alternate state (empty, error, or web variant)  
3. Written note: contrast ratio for text/CTA vs background  
4. Written note: touch target size for primary controls (≥44×44 pt)  
5. Flow arrows covering UC-1 (camera) and UC-2 (upload) into Report  

Do not start Phase 4 coding until this checklist is complete for every screen in §3 (SMART Goal 2 gate).
