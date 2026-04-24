
export enum DataType {
  AUTO = 'Auto-Detect',
  RESUME = 'Resume',
  INVOICE = 'Invoice',
  LOGS = 'System Logs',
  JSON = 'JSON/XML',
  ACADEMIC = 'Academic Paper',
  SPREADSHEET = 'Spreadsheet/Excel'
}

export interface ExtractedEntity {
  field: string;
  value: string | number | string[];
  confidence: number;
}

export interface VerificationCheck {
  id: string;
  type: 'Syntactic' | 'Semantic' | 'Contextual' | 'Authenticity' | 'Completeness';
  method: 'Rule-based' | 'NLP-based' | 'ML-assisted';
  status: 'passed' | 'failed' | 'warning';
  message: string;
  details?: string;
  sources?: string[];
}

export interface EditHistoryEntry {
  field: string;
  oldValue: string | number | string[];
  newValue: string | number | string[];
  timestamp: string;
}

export interface ProcessResult {
  id: string;
  timestamp: string;
  dataType: DataType;
  rawText: string;
  entities: ExtractedEntity[];
  verificationResults: VerificationCheck[];
  overallConfidence: number;
  editHistory?: EditHistoryEntry[];
  fileData?: {
    data: string;
    mimeType: string;
    name: string;
  };
  chatHistory?: { role: 'user' | 'ai'; text: string }[];
}
