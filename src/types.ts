export type Role = 'student' | 'teacher';
export type LevelState = 'unavailable' | 'locked' | 'available' | 'in_progress' | 'submitted' | 'passed' | 'retry_required' | 'closed';
export type SaveState = 'clean' | 'dirty' | 'saving' | 'saved' | 'offline_pending' | 'conflict' | 'error';

export interface Rubric {
  name: string;
  points: number;
  description: string;
}

export interface TrainingCase {
  id: string;
  title: string;
  requirement: string;
  knowledgeBase: string;
  knowledgePoints: string[];
  studentRole: string;
  agentRole: string;
  agentRules: string;
  opening: string;
  module: string;
  chapter: string;
  order: number;
  rubrics: Rubric[];
}

export interface DiagnosticInput {
  modalities: string[];
  weakCompetencies: string[];
  target: string;
  weeks: number;
}

export interface RouteRecommendation {
  caseIds: string[];
  modules: string[];
  reasons: string[];
  isFallback: boolean;
}

export interface StepAnswer {
  step: string;
  response: string;
  rationale: string;
}

export interface AttemptEvaluation {
  totalScore: number;
  passed: boolean;
  safetyPassed: boolean;
  status: 'passed' | 'retry_required';
  feedback: string[];
}

