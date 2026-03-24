<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# IntelliExtract-Verify

**IntelliExtract-Verify** (also known as IntelliAudit) is an advanced AI-powered document extraction, verification, and analytics application. Built with React, TypeScript, Vite, and the Google Gemini API, it streamlines the process of extracting structured data from documents, verifying their contents, and providing intelligent insights.

## Features

- **Automated Data Extraction & Verification:** Utilize the Gemini API for highly accurate, single-pass document data extraction and validation.
- **Human-in-the-loop (HITL) Corrections:** Intuitive UI for users to manually review and correct extracted fields before finalization.
- **Cross-Document Analytics:** Interactive analytics dashboard built with Chart.js to visualize extracted data trends across multiple documents.
- **Near-Duplicate Detection:** Pipeline and UI stage to automatically detect and flag near-duplicate documents.
- **Custom Schema Builder:** Dynamic prompt and schema builder allowing users to define custom document types and extraction fields.
- **One-Click Export:** Easily export audit results and extracted data.

## Tech Stack

- **Frontend Framework:** React 19, TypeScript
- **Build Tool:** Vite
- **AI Integration:** Google Gemini API (`@google/genai`)
- **Data Visualization:** Chart.js, `react-chartjs-2`

## Prerequisites

- Node.js (v18 or higher recommended)
- A valid [Google Gemini API Key](https://aistudio.google.com/app/apikey)

## Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/KUDAY23/IntelliExtract-Verify.git
cd IntelliExtract-Verify
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file in the root directory and add your Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser to view the application.

## Building for Production

To create a production-ready build:
```bash
npm run build
```
You can then preview the build using:
```bash
npm run preview
```
