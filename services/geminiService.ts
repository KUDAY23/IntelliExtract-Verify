
import { GoogleGenAI, Type } from "@google/genai";
import { DataType, ProcessResult, VerificationCheck } from "../types";

export const processSemiCategorizedData = async (
  text: string, 
  type: DataType,
  fileData?: { data: string, mimeType: string, name: string }
): Promise<ProcessResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const parts: any[] = [];
  
  if (fileData) {
    parts.push({
      inlineData: {
        data: fileData.data,
        mimeType: fileData.mimeType
      }
    });
    parts.push({
      text: `TASK: Extract structured information from the attached ${type} document. Identify all relevant entities and their values. Return clean JSON mapping.`
    });
  } else {
    parts.push({
      text: `TASK: Extract structured information from this ${type} text:\n\n${text}`
    });
  }
  
  const extractionResponse = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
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
          overallConfidence: { type: Type.NUMBER }
        },
        required: ["entities", "overallConfidence"]
      }
    }
  });

  const extractionData = JSON.parse(extractionResponse.text);

  // Advanced Verification Prompt using specified methodologies
  const verificationPrompt = `
    TASK: Perform a high-fidelity verification on extracted data from a ${type} source using three specific intelligent layers.
    
    VERIFICATION LAYERS & METHODS:
    
    1. SYNTACTIC VERIFICATION (Format Correctness) - [METHOD: Rule-based logic]
       - Check pattern matches: Emails (@domain), Phone (+X-XXX-XXX-XXXX), Dates (ISO 8601), and identifiers.
       - Logic: Use strict regex and length constraints.
       
    2. SEMANTIC VERIFICATION (Meaning Correctness) - [METHOD: NLP-based validation]
       - Validate entity meaning: Is the value semantically valid for its field? (e.g., Is "John Doe" a real-world name or just a label?)
       - NLP Inference: Detect hallucinated text, OCR noise, or nonsensical strings.
       
    3. CONTEXTUAL VERIFICATION (Logical Relations) - [METHOD: ML-assisted anomaly detection]
       - Cross-field dependency checks: 
         * For Invoices: Recalculate (Qty * Price = Total) and (Sum(Totals) + Tax = Grand Total).
         * For Resumes: Check if Job StartDate < EndDate and verify total tenure matches years of experience.
         * For Spreadsheets: Ensure data across columns follows a logical sequence.
       - Anomaly Detection: Flag values that are statistical outliers or contextually impossible (e.g., negative tax, 200 years of experience).
    
    EXTRACTED DATA:
    ${JSON.stringify(extractionData.entities)}
    
    OUTPUT: Return a JSON object with a "checks" array. 
    Each check MUST have:
    - "type": ["Syntactic", "Semantic", "Contextual", or "Completeness"]
    - "method": ["Rule-based", "NLP-based", or "ML-assisted"]
  `;

  const verificationResponse = await ai.models.generateContent({
    model,
    contents: verificationPrompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          checks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                method: { type: Type.STRING },
                status: { type: Type.STRING, description: "passed, failed, warning" },
                message: { type: Type.STRING },
                details: { type: Type.STRING, description: "Explanation of the rule, NLP finding, or ML anomaly detected" }
              },
              required: ["type", "method", "status", "message", "details"]
            }
          }
        },
        required: ["checks"]
      }
    }
  });

  const verificationData = JSON.parse(verificationResponse.text);

  // Authenticity Check
  let searchChecks: VerificationCheck[] = [];
  try {
    const searchResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Perform Authenticity verification (ML-assisted validation via grounding) for: ${JSON.stringify(extractionData.entities.slice(0, 3))}. Verify if these specific entities/companies exist in global knowledge or web records.`,
      config: { tools: [{ googleSearch: {} }] }
    });
    const sources = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((c: any) => c.web?.uri).filter(Boolean) || [];
    searchChecks.push({
      id: Math.random().toString(36).substr(2, 9),
      type: 'Authenticity',
      method: 'ML-assisted',
      status: sources.length > 0 ? 'passed' : 'warning',
      message: sources.length > 0 ? "Entity authenticity verified via web-grounded ML validation." : "External cross-verification resulted in zero direct matches.",
      details: searchResponse.text,
      sources: sources
    });
  } catch (e) {
    console.error("Authenticity search failed", e);
  }

  return {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    dataType: type,
    rawText: fileData ? `[Source: ${fileData.name}]` : text,
    entities: extractionData.entities,
    verificationResults: [
      ...verificationData.checks.map((c: any) => ({ ...c, id: Math.random().toString(36).substr(2, 9) })),
      ...searchChecks
    ],
    overallConfidence: extractionData.overallConfidence
  };
};
