import type { AttemptEvaluation, StepAnswer } from '@/lib/domain/types';

export type CaseArchetype = '标准采集型' | '检查路径型' | '扫描协议型' | '急诊处置型' | '图像质控型' | '沟通协作型';

export type InteractionType =
  | 'evidenceDesk'
  | 'roleDialogue'
  | 'pathBuilder'
  | 'actionSequencer'
  | 'positioningCanvas'
  | 'protocolConsole'
  | 'qualityLab'
  | 'eventTimeline'
  | 'planComparison'
  | 'handoffBuilder';

export type Competency = '临床依据' | '技术路线' | '参数设定' | '质量控制' | '应急预案';
export type ScenarioValue = string | string[] | number | boolean;
export type SceneStatus = 'available' | 'current' | 'completed' | 'locked' | 'affected' | 'needs_redo' | 'blocked';

export interface SceneOption {
  id: string;
  label: string;
  description?: string;
  group?: string;
  factResponse?: string;
}

export interface ProtocolParameter {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  lowTrend: string;
  highTrend: string;
}

export interface SceneContent {
  secondaryTypes?: InteractionType[];
  items?: SceneOption[];
  questions?: SceneOption[];
  actions?: SceneOption[];
  parameters?: ProtocolParameter[];
  comparisonPlans?: SceneOption[];
  dossierFacts?: string[];
  availableFacts?: Record<string, string>;
  teachingIllustration?: string;
  visibleTimer?: boolean;
  teacherAssetStatus?: 'available' | 'teaching_only' | 'missing_review';
  teacherNeeds?: string[];
}

export interface SceneValidation {
  requiredKeys: string[];
  messages: Record<string, string>;
  minReasonLength?: number;
  minCustomTextLength?: number;
}

export interface SceneBranch {
  id: string;
  responseKey: string;
  equals: ScenarioValue;
  revealFacts?: string[];
  riskFlag?: string;
}

export interface SceneConsequence {
  responseKey: string;
  invalidateSceneIds: string[];
  riskFlag?: string;
}

export interface EvidenceMapping {
  responseKey: string;
  competency: Competency;
  prefix: string;
}

export interface SceneConfig {
  id: string;
  title: string;
  type: InteractionType;
  brief: string;
  content: SceneContent;
  options: SceneOption[];
  validation: SceneValidation;
  branches: SceneBranch[];
  consequences: SceneConsequence[];
  safetyGate?: { requiredKeys: string[]; blockingMessage: string };
  evidenceMapping: EvidenceMapping[];
  hints: string[];
  completionCondition: string;
}

export interface CaseScenarioConfig {
  caseId: string;
  primaryArchetype: CaseArchetype;
  scenes: SceneConfig[];
  sceneOrder: string[];
  branchRules: SceneBranch[];
  rubricMapping: Record<string, Competency[]>;
  finalHandoffConfig: { minLength: number; maxLength: number; evidenceGroups: Competency[] };
}

export interface SceneResponse {
  values: Record<string, ScenarioValue>;
  reason?: string;
  customText?: string;
  order?: string[];
  removedEvidenceIds?: string[];
}

export interface SceneState {
  status: SceneStatus;
  response?: SceneResponse;
  errors?: string[];
  updatedAt?: string;
}

export interface ProcessEvidence {
  id: string;
  sceneId: string;
  sceneTitle: string;
  competency: Competency;
  summary: string;
  sourceAction: string;
  source: 'scene' | 'legacy';
}

export interface ScenarioDraft {
  caseId: string;
  currentStep: number;
  answers: StepAnswer[];
  savedAt: string;
  version: 2;
  currentSceneId: string;
  sceneStates: Record<string, SceneState>;
  branchHistory: string[];
  riskFlags: string[];
  evidence: ProcessEvidence[];
  saveState: 'saved' | 'offline_pending' | 'conflict';
  syncVersion: number;
}

export interface LegacyDraft {
  caseId: string;
  currentStep: number;
  answers: StepAnswer[];
  savedAt: string;
}

export interface ScenarioCompletionResult {
  ok: boolean;
  errors: string[];
  draft: ScenarioDraft;
}

export interface ScenarioEvaluation extends AttemptEvaluation {
  citedEvidenceIds: string[];
}
