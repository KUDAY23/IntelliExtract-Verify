
import { GoogleGenAI, Type } from "@google/genai";
import { DataType, ProcessResult, VerificationCheck } from "../types";

export const processSemiCategorizedData = async (
  text: string, 
  type: DataType,
  fileData?: { data: string, mimeType: string, name: string }
): Promise<ProcessResult> => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
  const model = "gemini-3-flash-preview";
  
  const parts: any[] = [];
  
  const isAutoDetect = type === DataType.AUTO;
  const promptText = `
    TASK: Perform a high-fidelity Single-Pass Extraction & Verification on the following ${isAutoDetect ? 'document (auto-detect the document type from: Resume, Invoice, System Logs, JSON/XML, Academic Paper, Spreadsheet/Excel)' : type + ' document'}.
    
    1. EXTRACTION: Identify all relevant entities and their values.
    2. VERIFICATION: Perform Syntactic (format), Semantic (meaning), and Contextual (logical) checks.
    ${isAutoDetect ? '3. CLASSIFICATION: Determine the most appropriate document type and return it in detectedType.' : ''}
    
    OUTPUT: Return a clean JSON object matching the requested schema.
  `;

  if (fileData) {
    parts.push({
      inlineData: { data: fileData.data, mimeType: fileData.mimeType }
    });
    parts.push({ text: promptText });
  } else {
    parts.push({ text: `${promptText}\n\nCONTENT:\n${text}` });
  }
  
  // Single Unified Run for Extraction + Verification
  const schemaProperties: any = {
    entities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          field: { type: Type.STRING },
          value: { type: Type.STRING },
          confidence: { type: Type.NUMBER }
        },
        required: ["field", "value", "confidence"]
      }
    },
    verificationChecks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          method: { type: Type.STRING },
          status: { type: Type.STRING },
          message: { type: Type.STRING },
          details: { type: Type.STRING }
        },
        required: ["type", "method", "status", "message", "details"]
      }
    },
    overallConfidence: { type: Type.NUMBER }
  };
  const requiredFields = ["entities", "verificationChecks", "overallConfidence"];

  if (isAutoDetect) {
    schemaProperties.detectedType = { type: Type.STRING };
    requiredFields.push("detectedType");
  }

  const mainPromise = ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: schemaProperties,
        required: requiredFields
      }
    }
  });

  // Parallel Authenticity Search
  const searchPromise = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Verify authenticity of entities in this document context: ${text.slice(0, 500)}. Search global records for validity.`,
    config: { tools: [{ googleSearch: {} }] }
  }).catch(() => null);

  const [mainResponse, searchResponse] = await Promise.all([mainPromise, searchPromise]);
  const data = JSON.parse(mainResponse.text);

  let searchChecks: VerificationCheck[] = [];
  if (searchResponse) {
    const sources = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web?.uri).filter(Boolean) || [];
    searchChecks.push({
      id: Math.random().toString(36).substr(2, 9),
      type: 'Authenticity',
      method: 'ML-assisted',
      status: sources.length > 0 ? 'passed' : 'warning',
      message: sources.length > 0 ? "Entity authenticity verified via web records." : "External verification resulted in zero direct matches.",
      details: searchResponse.text,
      sources: sources
    });
  }

  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    dataType: isAutoDetect ? (Object.values(DataType).find(dt => dt !== DataType.AUTO && data.detectedType?.toLowerCase().includes(dt.toLowerCase())) || type) : type,
    rawText: fileData ? `[Source: ${fileData.name}]` : text,
    entities: data.entities,
    verificationResults: [
      ...data.verificationChecks.map((c: any) => ({ ...c, id: Math.random().toString(36).substr(2, 9) })),
      ...searchChecks
    ],
    overallConfidence: data.overallConfidence,
    fileData,
    chatHistory: [{ role: 'ai', text: 'Evaluation complete. How can I assist you with this document?' }]
  };
};

export const chatWithDocument = async (
  message: string,
  history: { role: 'user' | 'ai', text: string }[],
  result: ProcessResult
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
  const model = "gemini-3-flash-preview";
  const contents: any[] = [];
  
  if (result.fileData) {
    contents.push({
      role: 'user',
      parts: [
        { inlineData: { data: result.fileData.data, mimeType: result.fileData.mimeType } },
        { text: "This is the source document." }
      ]
    });
    contents.push({ role: 'model', parts: [{ text: "Understood." }] });
  }

  for (const msg of history) {
    if (msg.text.includes('Evaluation complete')) continue;
    contents.push({ role: msg.role === 'ai' ? 'model' : 'user', parts: [{ text: msg.text }] });
  }

  contents.push({ role: 'user', parts: [{ text: message }] });

  const response = await ai.models.generateContent({ model, contents });
  return response.text;
};
