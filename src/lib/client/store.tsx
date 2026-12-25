'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AttemptEvaluation, DiagnosticInput, Role, RouteRecommendation, StepAnswer } from '@/lib/domain/types';
import casesData from '@/data/cases.generated.json';
import type { TrainingCase } from '@/lib/domain/types';
import { getScenarioConfig } from '@/lib/domain/scenario/config';
import {
  applySceneResponse,
  buildHandoffAnswers,
  completeScene,
  createScenarioDraft,
  evaluateScenarioDraft,
  migrateLegacyDraft,
  toAttemptEvaluation,
} from '@/lib/domain/scenario/engine';
import type {
  LegacyDraft,
  ProcessEvidence,
  ScenarioCompletionResult,
  ScenarioDraft,
  SceneResponse,
  SceneConfig,
  CaseScenarioConfig,
} from '@/lib/domain/scenario/types';
import { createRecommendedRoute, evaluateAttempt } from '@/lib/domain/logic';

const cases = casesData as TrainingCase[];
const steps = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];

export interface AttemptRecord {
  id: string;
  caseId: string;
  submittedAt: string;
  answers: StepAnswer[];
  evaluation: AttemptEvaluation;
  processEvidence?: ProcessEvidence[];
  sceneTrace?: ScenarioDraft['sceneStates'];
  reviewed?: { score: number; reason: string; at: string };
}

export type DraftRecord = LegacyDraft | ScenarioDraft;

interface AppState {
  user: { role: Role; account: string; name: string } | null;
  diagnosticComplete: boolean;
  recommendation: RouteRecommendation | null;
  draft: DraftRecord | null;
  attempts: AttemptRecord[];
  passedCaseIds: string[];
  notificationsRead: boolean;
}

interface AppContextValue extends AppState {
  hydrated: boolean;
  login: (role: Role, account: string) => void;
  logout: () => void;
  completeDiagnostic: (input: DiagnosticInput) => RouteRecommendation;
  saveAnswer: (caseId: string, step: number, response: string, rationale: string) => void;
  initializeScenario: (caseId: string) => ScenarioDraft;
  saveSceneResponse: (caseId: string, sceneId: string, response: SceneResponse) => ScenarioDraft;
  completeScenarioScene: (caseId: string, sceneId: string, response: SceneResponse) => ScenarioCompletionResult;
  selectScenarioScene: (caseId: string, sceneId: string) => void;
  resetScenario: (caseId: string) => void;
  demoCompleteScenario: (caseId: string) => AttemptRecord;
  submitAttempt: (caseId: string, safetyPassed: boolean) => AttemptRecord;
  reviewAttempt: (id: string, score: number, reason: string) => void;
  markNotificationsRead: () => void;
}

const initialState: AppState = {
  user: null,
  diagnosticComplete: false,
  recommendation: null,
  draft: null,
  attempts: [],
  passedCaseIds: ['06', '02', '04'],
  notificationsRead: false,
};

const AppContext = createContext<AppContextValue | null>(null);
const storageKey = 'yingcetong-v1';

export function isScenarioDraft(draft: DraftRecord | null | undefined): draft is ScenarioDraft {
  return Boolean(draft && 'version' in draft && draft.version === 2);
}

function findCase(caseId: string): TrainingCase {
  const item = cases.find((entry) => entry.id === caseId);
  if (!item) throw new Error(`Case ${caseId} does not exist`);
  return item;
}

function emptyLegacyAnswers(): StepAnswer[] {
  return steps.map((name) => ({ step: name, response: '', rationale: '' }));
}

function buildDemoResponse(scene: SceneConfig, config: CaseScenarioConfig, item: TrainingCase): SceneResponse {
  const values: Record<string, string | string[] | number | boolean> = {};
  for (const key of scene.validation.requiredKeys) {
    const option = scene.options.find((o) => o.id === key);
    if (option) { values[key] = option.label; continue; }
    const contentItem = scene.content.items?.find((o) => o.id === key)
      ?? scene.content.actions?.find((o) => o.id === key)
      ?? scene.content.questions?.find((o) => o.id === key);
    if (contentItem) { values[key] = contentItem.label; continue; }
    const param = scene.content.parameters?.find((p) => p.id === key);
    if (param) { values[key] = String(param.defaultValue ?? param.min + (param.max - param.min) * 0.7); continue; }
    values[key] = scene.content.availableFacts?.[key] ?? `${key} 已确认`;
  }
  if (scene.type === 'actionSequencer') {
    const order = (scene.content.actions ?? scene.options).map((o) => o.id);
    values['sequence'] = order;
  }
  const reason = `${item.title}：已完成${scene.title}环节，操作符合${item.module}模块实训要求。`;
  if (scene.type === 'handoffBuilder') {
    return {
      values,
      reason,
      customText: `${item.title}实训交接：已完成${item.module}模块全部实训环节。核验了病例资料与患者安全信息，确定了${item.knowledgePoints[0] ?? '核心'}技术路线，设定了扫描参数并进行了质量控制评估。遇到突发状况时已按应急流程处理。整体操作符合规范要求，请带教导师审核。`,
    };
  }
  return { values, reason };
}

function hasBlockedScene(draft: ScenarioDraft): boolean {
  return Object.values(draft.sceneStates).some((state) => state.status === 'blocked');
}

function readState(): AppState {
  if (typeof window === 'undefined') return initialState;
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved ? { ...initialState, ...JSON.parse(saved) as AppState } : initialState;
  } catch {
    return initialState;
  }
}

function persist(next: AppState) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    /* 隐私模式或配额耗尽时降级为仅内存状态，不影响本次会话使用 */
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readState());
    setHydrated(true);
  }, []);

  function update(next: AppState) {
    setState(next);
    persist(next);
  }

  function scenarioFor(caseId: string): { config: ReturnType<typeof getScenarioConfig>; draft: ScenarioDraft } {
    const config = getScenarioConfig(findCase(caseId));
    if (state.draft?.caseId === caseId) return { config, draft: migrateLegacyDraft(state.draft, config) };
    return { config, draft: createScenarioDraft(config) };
  }

  const value = useMemo<AppContextValue>(() => ({
    ...state,
    hydrated,
    login(role, account) {
      update({ ...state, user: { role, account, name: role === 'student' ? '林同学' : '刘老师' } });
    },
    logout() {
      update({ ...state, user: null });
    },
    completeDiagnostic(input) {
      const recommendation = createRecommendedRoute(cases, input);
      update({ ...state, diagnosticComplete: true, recommendation });
      return recommendation;
    },
    saveAnswer(caseId, step, response, rationale) {
      const previous = state.draft?.caseId === caseId
        ? state.draft.answers
        : emptyLegacyAnswers();
      const answers = previous.map((answer, index) => index === step ? { ...answer, response, rationale } : answer);
      if (isScenarioDraft(state.draft) && state.draft.caseId === caseId) {
        update({ ...state, draft: { ...state.draft, currentStep: step, answers, savedAt: new Date().toISOString() } });
        return;
      }
      update({ ...state, draft: { caseId, currentStep: step, answers, savedAt: new Date().toISOString() } });
    },
    initializeScenario(caseId) {
      const { draft } = scenarioFor(caseId);
      if (state.draft !== draft) update({ ...state, draft });
      return draft;
    },
    saveSceneResponse(caseId, sceneId, response) {
      const { config, draft } = scenarioFor(caseId);
      const nextDraft = applySceneResponse(draft, config, sceneId, response);
      update({ ...state, draft: nextDraft });
      return nextDraft;
    },
    completeScenarioScene(caseId, sceneId, response) {
      const { config, draft } = scenarioFor(caseId);
      const responded = applySceneResponse(draft, config, sceneId, response);
      const result = completeScene(responded, config, sceneId);
      update({ ...state, draft: result.draft });
      return result;
    },
    selectScenarioScene(caseId, sceneId) {
      const { config, draft } = scenarioFor(caseId);
      if (!config.sceneOrder.includes(sceneId) || draft.sceneStates[sceneId]?.status === 'locked') return;
      update({ ...state, draft: { ...draft, currentSceneId: sceneId, currentStep: config.sceneOrder.indexOf(sceneId) } });
    },
    resetScenario(caseId) {
      const config = getScenarioConfig(findCase(caseId));
      update({ ...state, draft: createScenarioDraft(config) });
    },
    demoCompleteScenario(caseId) {
      const item = findCase(caseId);
      const config = getScenarioConfig(item);
      let draft = createScenarioDraft(config);
      for (const scene of config.scenes) {
        const response = buildDemoResponse(scene, config, item);
        draft = applySceneResponse(draft, config, scene.id, response);
        const result = completeScene(draft, config, scene.id);
        draft = result.draft;
      }
      const safetyPassed = !hasBlockedScene(draft);
      const evaluation = toAttemptEvaluation(evaluateScenarioDraft(config, draft, safetyPassed));
      const answers = buildHandoffAnswers(draft);
      const attempt: AttemptRecord = {
        id: `${caseId}-demo-${Date.now()}`,
        caseId,
        submittedAt: new Date().toISOString(),
        answers,
        evaluation,
        processEvidence: draft.evidence,
        sceneTrace: draft.sceneStates,
      };
      update({
        ...state,
        attempts: [attempt, ...state.attempts],
        draft: null,
        passedCaseIds: evaluation.passed ? [...new Set([...state.passedCaseIds, caseId])] : state.passedCaseIds,
      });
      return attempt;
    },
    submitAttempt(caseId, safetyPassed) {
      let answers: StepAnswer[];
      let evaluation: AttemptEvaluation;
      let processEvidence: ProcessEvidence[] | undefined;
      let sceneTrace: ScenarioDraft['sceneStates'] | undefined;

      if (isScenarioDraft(state.draft) && state.draft.caseId === caseId) {
        const config = getScenarioConfig(findCase(caseId));
        answers = buildHandoffAnswers(state.draft);
        const effectiveSafety = safetyPassed && !hasBlockedScene(state.draft);
        evaluation = toAttemptEvaluation(evaluateScenarioDraft(config, state.draft, effectiveSafety));
        processEvidence = state.draft.evidence;
        sceneTrace = state.draft.sceneStates;
      } else {
        answers = state.draft?.caseId === caseId ? state.draft.answers : emptyLegacyAnswers();
        evaluation = evaluateAttempt(answers, safetyPassed);
      }

      const attempt: AttemptRecord = {
        id: `A-${Date.now()}`,
        caseId,
        submittedAt: new Date().toISOString(),
        answers,
        evaluation,
        processEvidence,
        sceneTrace,
      };
      update({
        ...state,
        attempts: [attempt, ...state.attempts],
        draft: null,
        passedCaseIds: evaluation.passed ? [...new Set([...state.passedCaseIds, caseId])] : state.passedCaseIds,
      });
      return attempt;
    },
    reviewAttempt(id, score, reason) {
      update({
        ...state,
        attempts: state.attempts.map((attempt) => attempt.id === id
          ? { ...attempt, reviewed: { score, reason, at: new Date().toISOString() } }
          : attempt),
      });
    },
    markNotificationsRead() {
      update({ ...state, notificationsRead: true });
    },
  }), [state, hydrated]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
