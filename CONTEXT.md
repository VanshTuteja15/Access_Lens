# Design Lens

Cross-platform AI accessibility inspector for non-experts. Users capture or upload visual content and receive plain-language accessibility issues with actionable fixes.

## Language

**Design Lens**:
The product — an accessibility inspector that analyzes images of real-world materials or UI screenshots.
_Avoid_: AccessLens (former name), Auditor, scanner app (as the product name)

**Scan**:
One analysis session produced from a single captured or uploaded image, ending in a Report.
_Avoid_: Audit, inspection job, check

**Report**:
The structured result of a Scan: scores, ranked issues, and suggestions.
_Avoid_: Results page, analysis output (as the domain noun)

**Issue**:
A single accessibility problem found in a Scan (contrast, text size, layout, or alt-text), with severity, explanation, and suggestion.
_Avoid_: Finding, violation, error

**Analysis Pipeline**:
Server-side processing of a Scan image: Llama vision text extraction → local contrast and text-size signals → Llama plain-language explanation into a Report.
_Avoid_: AI call (as the whole process)

**Evidence**:
Structured measurements from a Scan (OCR text and boxes, contrast ratios, relative text-size signals) passed to the explainer with the image.
_Avoid_: Context, prompt data, AI input

**Contrast Score**:
A 0–100 score derived from local WCAG contrast ratios on OCR crops — not from the language model.
_Avoid_: Contrast judgment, AI contrast rating

**Readability Score**:
A 0–100 score derived mainly from local relative text-size signals on OCR boxes, treated as guidance for photos (not true point sizes).
_Avoid_: Font size audit

**Partial Report**:
A Report that includes local scores and measured issues when the explainer step failed or was skipped; suggestions may be missing with a retry note.
_Avoid_: Incomplete scan, error report
