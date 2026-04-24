# IntelliExtract-Verify: An AI-Powered Platform for Document Data Extraction and Verification Using Google Gemini

---

## Abstract

IntelliExtract-Verify is a web-based AI-powered application that automates the extraction of structured data from semi-categorized documents such as resumes, invoices, system logs, and academic papers. It simultaneously verifies the accuracy and authenticity of extracted data using the Google Gemini 3 API. The platform performs single-pass extraction and multi-layered verification (Syntactic, Semantic, Contextual, and Authenticity checks), supports Human-in-the-Loop corrections, near-duplicate detection, and cross-document analytics. Built with React 19, TypeScript, and Vite, it provides a modern, interactive interface for intelligent document processing.

---

## Introduction

Organizations across industries routinely process large volumes of semi-structured documents — resumes, invoices, logs, and reports — to extract meaningful information. Traditional manual processing is labor-intensive and error-prone, while rule-based parsers struggle with format variability.

The emergence of Large Language Models (LLMs) like Google Gemini has enabled intelligent document understanding with natural language comprehension and multimodal input support. IntelliExtract-Verify leverages Google Gemini 3 to build an end-to-end document intelligence platform that performs extraction and verification in a **single unified API call**, reducing latency and cost compared to multi-phase approaches.

---

## Problem Statement

1. **Manual Processing Errors**: Human data entry is slow and error-prone, with error rates of 1–5%.
2. **No Automated Verification**: Existing tools extract data but don't verify its consistency or authenticity.
3. **Format Variability**: Documents come in countless formats that break rule-based parsers.
4. **Duplicate Processing**: Organizations unknowingly reprocess identical documents, wasting resources.
5. **No Interactive Querying**: Users cannot ask follow-up questions about extracted data.

A reliable automated system is needed that extracts, verifies, detects duplicates, and enables document exploration in a unified workflow.

---

## Objectives

1. Develop automated extraction for six document types (Resume, Invoice, Logs, JSON/XML, Academic Paper, Spreadsheet) with auto-detection.
2. Implement single-pass extraction and verification using Google Gemini 3 in one API call.
3. Integrate web search grounding for authenticity verification of extracted entities.
4. Provide Human-in-the-Loop (HITL) correction with edit history tracking.
5. Implement near-duplicate detection using Jaccard similarity.
6. Build an interactive analytics dashboard with Chart.js visualizations.
7. Enable conversational document querying via AI chat.

---

## Proposed Solution

The application uses a **Single Page Application** architecture with React 19 and TypeScript. All AI processing is done client-side via the Google Gemini 3 Flash Preview API.

**Core Pipeline:**
- **Input**: Text paste, file upload (PDF/Image/Excel), or camera capture with batch queue support.
- **Duplicate Check**: Jaccard similarity (threshold > 85%) against processing history.
- **AI Processing**: Single-pass Gemini call for extraction + verification, with a parallel authenticity call using Google Search grounding.
- **Output**: Structured results with HITL editing, analytics dashboard, comparison view, and export.

### Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 19 + TypeScript |
| Build Tool | Vite 6 |
| AI Model | Google Gemini 3 Flash Preview |
| 3D Visuals | Three.js + React Three Fiber |
| Animations | Framer Motion |
| Charts | Chart.js |
| File Parsing | xlsx (SheetJS) |

---

## Methodology

### Block Diagram

```
┌──────────────────────────────────────────────┐
│              USER INPUT LAYER                │
│  Text Paste | File Upload | Camera | Batch   │
└─────────────────────┬────────────────────────┘
                      ▼
         ┌────────────────────────┐
         │  DUPLICATE DETECTION   │
         │  (Jaccard Sim > 0.85)  │
         └────────────┬───────────┘
                      ▼
  ┌───────────────────────────────────────┐
  │     AI PROCESSING (Parallel)          │
  │                                       │
  │  ┌─────────────────┐ ┌─────────────┐  │
  │  │ Gemini 3 Flash  │ │ Gemini 3 +  │  │
  │  │ Extraction +    │ │ Google      │  │
  │  │ Verification    │ │ Search      │  │
  │  └────────┬────────┘ └──────┬──────┘  │
  │           └──── merge ──────┘         │
  └───────────────────┬───────────────────┘
                      ▼
  ┌───────────────────────────────────────┐
  │           OUTPUT LAYER                │
  │  Result View | Dashboard | Comparison │
  │  HITL Edit | Chat | Export            │
  └───────────────────────────────────────┘
```

### Process Flow

```
START → Login → Select Input Method → Choose Document Type
  → Add to Batch Queue → Duplicate Check?
     → YES → Skip / Proceed
     → NO  → Send to Gemini 3 API
  → Extraction + Verification (parallel with Authenticity Search)
  → Merge Results → Store in History
  → Display on Dashboard → HITL Review / Chat / Export → END
```

---

## Results

The application successfully demonstrates:

1. **Dashboard**: Document history cards with confidence indicators, type badges, and Chart.js visualizations (bar, pie, doughnut charts).
2. **Processing**: Supports text, file upload, camera capture, and batch queue with progress tracking.
3. **Extraction Results**: Structured entity table with confidence bars, color-coded verification checks, web grounding sources, and HITL editing.
4. **Duplicate Detection**: Identifies exact and near-duplicate documents (>85% similarity) with user confirmation dialog.
5. **Comparison**: Side-by-side field comparison between two documents.

| Metric | Value |
|---|---|
| Avg. processing time | ~3–6 seconds |
| Document types supported | 6 + Auto-Detect |
| Verification types | 5 |
| Duplicate threshold | 85% Jaccard |
| Batch concurrency | 3 parallel |

---

## Conclusion

IntelliExtract-Verify successfully demonstrates AI-powered document intelligence using Google Gemini 3. Key achievements:

1. **Single-pass pipeline** reduces API calls by 50% vs. two-phase approaches.
2. **Five verification layers** (Syntactic, Semantic, Contextual, Authenticity, Completeness) ensure data quality.
3. **HITL corrections** create a collaborative human-AI workflow.
4. **Practical utility** across real-world document types with batch processing, duplicate detection, and export.
5. **Modern UX** with 3D backgrounds, glassmorphism, and Framer Motion animations.

---

## Future Scope

1. **Embedding-based duplicate detection** using semantic similarity instead of Jaccard.
2. **Multi-language support** leveraging Gemini's multilingual capabilities.
3. **Backend migration** to Node.js + database for multi-user and enterprise scale.
4. **OCR pre-processing** for low-quality scanned documents.
5. **Automated PDF report generation** for extraction summaries.
6. **Mobile application** using React Native.

---

## References

[1] Google DeepMind, "Gemini: A Family of Highly Capable Multimodal Models," Google AI Research, 2024.

[2] Vaswani, A., et al., "Attention Is All You Need," NeurIPS, vol. 30, 2017.

[3] Brown, T., et al., "Language Models are Few-Shot Learners," NeurIPS, vol. 33, pp. 1877–1901, 2020.

[4] Devlin, J., et al., "BERT: Pre-training of Deep Bidirectional Transformers," NAACL-HLT, pp. 4171–4186, 2019.

[5] Xu, Y., et al., "LayoutLM: Pre-training of Text and Layout for Document AI," ACM SIGKDD, pp. 1192–1200, 2020.

[6] Hamdi, A., et al., "A Comprehensive Survey on Document Information Extraction," ACM Computing Surveys, vol. 56, no. 3, 2024.

[7] React Documentation, Meta Platforms, Inc., 2024. https://react.dev/

[8] Vite Documentation, 2024. https://vitejs.dev/

[9] Chart.js Documentation, 2024. https://www.chartjs.org/

[10] Google AI Studio, Google LLC, 2024. https://aistudio.google.com/

---
