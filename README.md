# NivaranAI — Grievance Root-Cause Intelligence & Repeat-Complaint Prevention

Built for **PromptWars × DevLinkHub** (BGI, Bhopal).

## Problem Statement Alignment
High-volume grievance portals suffer from superficial ticket closures, duplicate complaints in mixed languages (English & Hinglish), and recurring service failures. **NivaranAI** uses LLM reasoning to cluster complaints, uncover systemic root causes, and enforce auto-close guardrails to prevent repeat complaints.

## Key Features
- **Bilingual/Hinglish Normalization:** Translates and structures informal civic/enterprise complaints using Google Gemini 2.5 Flash.
- **Repeat-Complaint Detection:** Cross-references incoming tickets against a 30-day closed-ticket memory to flag premature closures.
- **Root-Cause Clustering:** Groups bulk grievances (CSV/TXT batch upload) into actionable systemic infrastructure or software root causes.
- **Prevention Guardrails:** Locks premature ticket closure until verification criteria (e.g., geo-tagged proof, reconciliation ID) are met.
- **Security & Testing:** Client-side API key storage (zero hardcoded secrets), XSS input sanitization, ARIA accessibility labels, and built-in unit test suite.
