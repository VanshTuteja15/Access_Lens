# AccessLens — Architectural Design & Requirements

**App:** AccessLens (AI Accessibility Inspector)  
**Team:** Readability Solutions (Group 15)  
**Stack direction:** Expo (React Native) + Expo Router, companion web build, AI vision/OCR API layer  
**Source:** Phase 1 Project Planning document (July 18, 2026)

---

## 1. Product Summary

AccessLens is a cross-platform AI-powered accessibility inspector. Users capture or upload visual content—real-world signage, menus, posters, forms, classroom slides, or UI screenshots—and receive plain-language feedback on accessibility barriers plus actionable fix suggestions.

The product serves people who are **not** accessibility experts: students, small business owners, and developers who need WCAG-oriented guidance without deep domain knowledge.

---

## 2. Goals & Success Criteria

| Goal | Definition of done |
|------|--------------------|
| **Cross-platform parity** | Core scan-and-report flow runs without critical errors on Android and web from one Expo Router codebase; independently verified by each teammate |
| **Accessible-by-default** | Every screen meets WCAG AA contrast and ≥44×44 pt touch targets, with documented checks before Phase 4 coding |
| **Actionable reports** | Each scan yields a contrast/readability score, issue list, and suggested corrections (colour, alt-text, layout) |

---

## 3. Functional Requirements

### 3.1 Core capabilities (must have)

| ID | Requirement |
|----|-------------|
| FR-01 | Capture real-world content via device camera (mobile) |
| FR-02 | Upload a screenshot of a website or app screen (mobile + web) |
| FR-03 | Run vision-model analysis combined with OCR on captured/uploaded images |
| FR-04 | Detect low colour contrast relative to WCAG guidance |
| FR-05 | Detect undersized or unreadable text |
| FR-06 | Detect unclear or problematic layout cues |
| FR-07 | Explain each issue in plain language |
| FR-08 | Suggest concrete fixes (colour adjustments, alt-text suggestions, layout notes) |
| FR-09 | Produce a structured report with a WCAG-referenced contrast and readability score |
| FR-10 | List all detected issues in a scannable, prioritized format |
| FR-11 | Support Android and web builds from a single Expo Router codebase |

### 3.2 Supporting capabilities (should have)

| ID | Requirement |
|----|-------------|
| FR-12 | Persist recent scan history for revisit and comparison |
| FR-13 | Allow users to re-run analysis on a saved image |
| FR-14 | Share or export a report summary (text/image) |
| FR-15 | Request and handle camera / photo-library permissions gracefully |

### 3.3 Out of scope (Phase 1–4 baseline)

- Full automated WCAG audit of live DOM/HTML (screenshot/camera analysis only)
- Account federation / enterprise SSO
- Real-time continuous video inspection (frame-by-frame streaming)
- Native iOS App Store release as a graded deliverable (Android + web are the parity targets)

---

## 4. Non-Functional Requirements

| ID | Category | Requirement |
|----|----------|-------------|
| NFR-01 | Accessibility | App UI itself meets WCAG AA contrast; interactive targets ≥44×44 pt |
| NFR-02 | Platforms | Android build + web build from shared Expo Router app |
| NFR-03 | Performance | Scan feedback should feel usable on typical student devices; show clear progress while AI/OCR runs |
| NFR-04 | Reliability | Failed scans surface recoverable errors (retry, re-capture) without crashing |
| NFR-05 | Privacy | Images are processed for analysis only; avoid retaining sensitive captures longer than needed for history/report |
| NFR-06 | Maintainability | Clear separation between UI, API client, and analysis services |
| NFR-07 | Usability | Copy stays non-jargon for non-experts; WCAG references available but not required to understand results |

---

## 5. Users & Primary Use Cases

### Personas

1. **Student / educator** — checks classroom slides, posters, handouts for readability  
2. **Small business owner** — checks menus, storefront signs, printed materials  
3. **Developer / designer** — uploads UI screenshots for contrast and alt-text guidance  

### Primary use cases

```
UC-1  Camera scan (mobile)
      User opens Scan → grants camera permission → frames subject → captures
      → analysis runs → user reviews report → optionally saves/shares

UC-2  Screenshot upload (mobile + web)
      User chooses Upload → picks image → analysis runs → report → save/share

UC-3  Review past report
      User opens History → selects prior scan → views issues and suggestions
```

---

## 6. System Architecture

### 6.1 High-level view

```
┌─────────────────────────────────────────────────────────────┐
│                     AccessLens Clients                       │
│         Expo Router app (Android)  │  Expo Web (browser)     │
│  Camera / Image Picker │ Report UI │ History │ Settings       │
└───────────────┬───────────────────────┬─────────────────────┘
                │ HTTPS REST            │
                ▼                       ▼
┌─────────────────────────────────────────────────────────────┐
│                     API Layer (Node.js)                      │
│  /analyze  /reports  /health                                 │
│  Auth (optional later) · Rate limiting · Validation           │
└───────────────┬───────────────────────┬─────────────────────┘
                │                       │
                ▼                       ▼
┌──────────────────────────┐  ┌───────────────────────────────┐
│  Analysis Pipeline       │  │  Persistence                  │
│  • Image ingest          │  │  • Scan metadata              │
│  • OCR text extraction   │  │  • Report JSON                │
│  • Vision model review   │  │  • Optional image refs        │
│  • Contrast heuristics   │  └───────────────────────────────┘
│  • Issue aggregation     │
│  • Fix suggestion gen    │
└──────────────────────────┘
```

### 6.2 Client architecture (Expo)

| Layer | Responsibility | Suggested tech |
|-------|----------------|----------------|
| Presentation | Screens, accessible components, NativeWind styles | Expo Router, React Native, NativeWind |
| Domain UI state | Scan session, report view models, history list | React state / context (or lightweight store) |
| Platform services | Camera, image picker, permissions, share | `expo-camera`, `expo-image-picker`, etc. |
| API client | Typed calls to `/analyze`, report fetch | `fetch` / REST client |
| Local cache | Recent reports offline-friendly list | AsyncStorage / SQLite (as needed) |

**Routing:** file-based Expo Router shared across Android and web; camera features gated with platform checks on web (upload-first path).

### 6.3 Backend / AI architecture

| Component | Role |
|-----------|------|
| **Ingest** | Accept image (multipart), validate type/size |
| **OCR** | Extract text regions and approximate bounding boxes |
| **Vision model** | Interpret layout clarity, likely missing alt-text contexts, readability problems |
| **Contrast engine** | Sample colours / regions; score against WCAG contrast guidance |
| **Aggregator** | Merge signals into ranked issues with severity |
| **Explainer** | Plain-language descriptions + suggested corrections |
| **Report builder** | Produce score + issue array + recommendations JSON |

### 6.4 Report data contract (logical)

```json
{
  "id": "scan_…",
  "createdAt": "ISO-8601",
  "source": "camera | upload",
  "scores": {
    "contrast": 0-100,
    "readability": 0-100,
    "overall": 0-100
  },
  "wcagReference": "AA (guidance)",
  "issues": [
    {
      "id": "iss_…",
      "category": "contrast | textSize | layout | altText",
      "severity": "high | medium | low",
      "title": "string",
      "explanation": "plain language",
      "suggestion": "actionable fix",
      "region": { "x": 0, "y": 0, "w": 0, "h": 0 }
    }
  ]
}
```

---

## 7. Technology Decisions

| Concern | Decision | Rationale |
|---------|----------|-----------|
| Mobile + web | Expo + Expo Router | Single codebase; matches SMART Goal 1 |
| Styling | NativeWind | Fast UI iteration; team strength |
| Camera / media | Expo camera & image picker modules | First-class Expo support |
| Backend | Node.js REST API | Aligns with AI/backend ownership track |
| Analysis | Vision model + OCR + contrast heuristics | As specified in product vision |
| Persistence | Lightweight DB for reports/history | Supports revisit without re-upload always |
| Design QA | Figma mock-ups with WCAG AA notes | SMART Goal 2 gate before coding |

---

## 8. Security & Privacy Considerations

- Request only required permissions (camera, photo library).  
- Do not log raw image content in client crash reports.  
- Prefer short-lived storage of uploaded images on the server; store durable report JSON primarily.  
- Sanitize all API inputs; enforce max upload size.  
- On web, clearly state that uploaded screenshots are sent for analysis.

---

## 9. Accessibility Requirements (product UI)

Per SMART Goal 2 and prior rejection risk:

- WCAG AA contrast on all interactive and text elements  
- Minimum touch target 44×44 pt  
- Meaningful labels for icons and camera controls  
- Focus order and screen-reader labels on web  
- Error and loading states announced in accessible language  
- Per-screen documentation of contrast ratios and target sizes before Phase 4

---

## 10. Team Ownership (architecture alignment)

| Area | Primary track |
|------|---------------|
| Expo UI, camera, navigation | Mobile/Frontend |
| Vision/OCR, contrast logic, API | AI/Backend |
| Mock-ups, WCAG verification, testing | Design/QA |

Ownership rotates where useful; architecture boundaries above keep interfaces stable across rotations.

---

## 11. Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Web cannot use camera like mobile | Upload-first flow on web; shared report UI |
| Vision/OCR inaccurate on poor lighting | Guidance UI (“good lighting, fill frame”); allow retake |
| Scope creep beyond screenshot/camera | Stick to FR must-haves; simplify features to restore parity if a platform breaks |
| Inaccessible product UI | Hard gate: no Phase 4 until per-screen WCAG notes exist |

---

## 12. Delivery Phasing (architecture-relevant)

1. **Planning** — this requirements/architecture baseline  
2. **UI mock-ups** — screens + WCAG documentation (see companion UI flow doc)  
3. **Implementation** — scan → analyze → report on Android + web  
4. **Hardening** — parity testing, error paths, history/share polish  

---

## 13. Traceability

| Product statement (Phase 1) | Spec section |
|-----------------------------|--------------|
| Camera inspects real-world text/interfaces | FR-01, UC-1 |
| Vision model + OCR | §6.3 Analysis Pipeline |
| Contrast, text size, layout issues | FR-04–06 |
| Plain language + suggested fixes | FR-07–08 |
| Screenshot upload + structured WCAG-oriented report | FR-02, FR-09–10, §6.4 |
| Expo mobile + companion web | FR-11, §6.2, NFR-02 |
| Non-expert users | §5, NFR-07 |
