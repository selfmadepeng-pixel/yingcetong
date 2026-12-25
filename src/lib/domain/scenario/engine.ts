import type { AttemptEvaluation, StepAnswer } from '@/lib/domain/types';
import type {
  CaseScenarioConfig,
  Competency,
  LegacyDraft,
  ProcessEvidence,
  ScenarioCompletionResult,
  ScenarioDraft,
  ScenarioEvaluation,
  ScenarioValue,
  SceneConfig,
  SceneResponse,
} from '@/lib/domain/scenario/types';

const competencies: Competency[] = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];
const valueLabels: Record<string, string> = {
  must_verify: '必须先核验', later: '可以稍后补充', irrelevant: '当前无关',
  now: '立即执行', conditional: '条件满足后升级', skip: '当前不选',
  plan_a: '方案 A', plan_b: '方案 B', switch: '条件变化后切换',
  acceptable: '可接受', limited: '有限接受', redo: '需按授权流程重做',
  immediate: '立即处理', simultaneous: '同时处理', paused: '暂停处理',
  explain_then_pause: '解释后按需暂停', continue_without_check: '不核验直接继续',
};

function emptyAnswers(): StepAnswer[] {
  return competencies.map((step) => ({ step, response: '', rationale: '' }));
}

export function createScenarioDraft(config: CaseScenarioConfig): ScenarioDraft {
  const currentSceneId = config.sceneOrder[0];
  return {
    caseId: config.caseId,
    currentStep: 0,
    answers: emptyAnswers(),
    savedAt: new Date().toISOString(),
    version: 2,
    currentSceneId,
    sceneStates: Object.fromEntries(config.sceneOrder.map((id, index) => [id, { status: index === 0 ? 'current' : 'locked' }])),
    branchHistory: [],
    riskFlags: [],
    evidence: [],
    saveState: 'saved',
    syncVersion: 1,
  };
}

export function migrateLegacyDraft(draft: LegacyDraft | ScenarioDraft, config: CaseScenarioConfig): ScenarioDraft {
  if ('version' in draft && draft.version === 2) return draft;
  const migrated = createScenarioDraft(config);
  const legacyEvidence = draft.answers
    .filter((answer) => answer.response.trim() || answer.rationale.trim())
    .map<ProcessEvidence>((answer, index) => ({
      id: `legacy-${config.caseId}-${index}`,
      sceneId: 'legacy',
      sceneTitle: '旧版五步草稿',
      competency: competencies.includes(answer.step as Competency) ? answer.step as Competency : competencies[index],
      summary: [answer.response, answer.rationale].filter(Boolean).join('；'),
      sourceAction: answer.step,
      source: 'legacy',
    }));
  return { ...migrated, answers: draft.answers, savedAt: draft.savedAt, evidence: legacyEvidence };
}

function valuesEqual(left: ScenarioValue | undefined, right: ScenarioValue | undefined): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function findOptionLabel(scene: SceneConfig, key: string, value: string): string {
  const choices = [
    ...scene.options,
    ...(scene.content.items ?? []),
    ...(scene.content.questions ?? []),
    ...(scene.content.actions ?? []),
    ...(scene.content.comparisonPlans ?? []),
  ];
  return choices.find((entry) => entry.id === value)?.label
    ?? choices.find((entry) => entry.id === key)?.label
    ?? valueLabels[value]
    ?? value;
}

function formatValue(scene: SceneConfig, key: string, value: ScenarioValue): string {
  if (Array.isArray(value)) return value.map((entry) => findOptionLabel(scene, key, entry)).join('、');
  if (typeof value === 'boolean') return value ? '已选择' : '未选择';
  if (typeof value === 'number') return String(value);
  return findOptionLabel(scene, key, value);
}

function evidenceFromResponse(scene: SceneConfig, response: SceneResponse): ProcessEvidence[] {
  return scene.evidenceMapping.flatMap((mapping, index) => {
    const raw = mapping.responseKey === 'handoffText' ? response.customText : response.values[mapping.responseKey];
    if (raw === undefined || raw === '' || (Array.isArray(raw) && raw.length === 0)) return [];
    return [{
      id: `${scene.id}-${mapping.responseKey}-${index}`,
      sceneId: scene.id,
      sceneTitle: scene.title,
      competency: mapping.competency,
      summary: `${mapping.prefix}${formatValue(scene, mapping.responseKey, raw)}`,
      sourceAction: mapping.responseKey,
      source: 'scene' as const,
    }];
  });
}

export function applySceneResponse(draft: ScenarioDraft, config: CaseScenarioConfig, sceneId: string, response: SceneResponse): ScenarioDraft {
  const scene = config.scenes.find((entry) => entry.id === sceneId);
  if (!scene) return draft;
  const previous = draft.sceneStates[sceneId]?.response;
  const allKeys = [...new Set([...Object.keys(previous?.values ?? {}), ...Object.keys(response.values)])];
  const changedKeys = new Set(allKeys.filter((key) => !valuesEqual(previous?.values[key], response.values[key])));
  if ((previous?.reason ?? '') !== (response.reason ?? '')) changedKeys.add('reason');
  if ((previous?.customText ?? '') !== (response.customText ?? '')) changedKeys.add('handoffText');

  const sceneStates = { ...draft.sceneStates, [sceneId]: { status: 'current' as const, response, updatedAt: new Date().toISOString() } };
  const riskFlags = new Set(draft.riskFlags);
  scene.consequences.filter((rule) => changedKeys.has(rule.responseKey)).forEach((rule) => {
    rule.invalidateSceneIds.forEach((id) => {
      const target = sceneStates[id];
      if (target && ['completed', 'affected'].includes(target.status)) sceneStates[id] = { ...target, status: 'needs_redo' };
    });
    if (rule.riskFlag) riskFlags.add(rule.riskFlag);
  });

  const branches = new Set(draft.branchHistory);
  scene.branches.forEach((branch) => {
    if (valuesEqual(response.values[branch.responseKey], branch.equals)) {
      branches.add(branch.id);
      if (branch.riskFlag) riskFlags.add(branch.riskFlag);
    } else {
      branches.delete(branch.id);
    }
  });
  const evidence = [...draft.evidence.filter((entry) => entry.sceneId !== sceneId), ...evidenceFromResponse(scene, response)];
  return {
    ...draft,
    currentSceneId: sceneId,
    sceneStates,
    branchHistory: [...branches],
    riskFlags: [...riskFlags],
    evidence,
    savedAt: new Date().toISOString(),
    saveState: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline_pending' : 'saved',
    syncVersion: draft.syncVersion + 1,
  };
}

function isMissing(value: ScenarioValue | undefined): boolean {
  return value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
}

export function completeScene(draft: ScenarioDraft, config: CaseScenarioConfig, sceneId: string): ScenarioCompletionResult {
  const scene = config.scenes.find((entry) => entry.id === sceneId);
  if (!scene) return { ok: false, errors: ['场景配置不存在。'], draft };
  const response = draft.sceneStates[sceneId]?.response ?? { values: {} };
  const errors = scene.validation.requiredKeys
    .filter((key) => isMissing(response.values[key]))
    .map((key) => scene.validation.messages[key] ?? `请完成${key}。`);
  if (scene.validation.minReasonLength && (response.reason?.trim().length ?? 0) < scene.validation.minReasonLength) {
    errors.push(`关键取舍理由至少 ${scene.validation.minReasonLength} 个字。`);
  }
  if (scene.validation.minCustomTextLength && (response.customText?.trim().length ?? 0) < scene.validation.minCustomTextLength) {
    errors.push(`交接说明至少 ${scene.validation.minCustomTextLength} 个字。`);
  }
  const missingSafety = scene.safetyGate?.requiredKeys.some((key) => isMissing(response.values[key])) ?? false;
  if (missingSafety && scene.safetyGate && !errors.includes(scene.safetyGate.blockingMessage)) errors.push(scene.safetyGate.blockingMessage);

  if (errors.length) {
    return {
      ok: false,
      errors,
      draft: { ...draft, sceneStates: { ...draft.sceneStates, [sceneId]: { ...draft.sceneStates[sceneId], status: missingSafety ? 'blocked' : 'current', errors } } },
    };
  }

  const index = config.sceneOrder.indexOf(sceneId);
  const nextId = config.sceneOrder[index + 1];
  const sceneStates = { ...draft.sceneStates, [sceneId]: { ...draft.sceneStates[sceneId], status: 'completed' as const, errors: [] } };
  if (nextId && ['locked', 'affected'].includes(sceneStates[nextId]?.status)) sceneStates[nextId] = { ...sceneStates[nextId], status: 'current' };
  const completedDraft = {
    ...draft,
    currentStep: Math.min(index + 1, config.sceneOrder.length - 1),
    currentSceneId: nextId ?? sceneId,
    sceneStates,
    answers: buildHandoffAnswers({ ...draft, sceneStates }),
    savedAt: new Date().toISOString(),
    saveState: 'saved' as const,
  };
  return { ok: true, errors: [], draft: completedDraft };
}

export function buildHandoffAnswers(draft: Pick<ScenarioDraft, 'evidence' | 'sceneStates'>): StepAnswer[] {
  const removed = new Set(Object.values(draft.sceneStates).flatMap((state) => state.response?.removedEvidenceIds ?? []));
  return competencies.map((step) => {
    const evidence = draft.evidence.filter((entry) => entry.competency === step && !removed.has(entry.id));
    return {
      step,
      response: evidence.map((entry) => entry.summary).join('；'),
      rationale: evidence.map((entry) => `来源：${entry.sceneTitle} / ${entry.sourceAction}`).join('；'),
    };
  });
}

export function evaluateScenarioDraft(config: CaseScenarioConfig, draft: ScenarioDraft, safetyPassed: boolean): ScenarioEvaluation {
  const assessable = config.scenes.filter((scene) => scene.type !== 'handoffBuilder');
  const completed = assessable.filter((scene) => draft.sceneStates[scene.id]?.status === 'completed').length;
  const completionScore = assessable.length ? Math.round(completed / assessable.length * 30) : 0;
  const evidenceScore = Math.min(20, draft.evidence.filter((entry) => entry.source === 'scene').length * 3);
  const totalScore = Math.min(100, 50 + completionScore + evidenceScore);
  const passed = safetyPassed && totalScore >= 70;
  const cited = draft.evidence.filter((entry) => entry.source === 'scene').slice(0, 3);
  const feedback = cited.length
    ? cited.map((entry) => `你在${entry.sceneTitle}中${entry.summary}。`)
    : ['当前没有可引用的场景操作证据，请完成场景后再提交。'];
  if (!safetyPassed) feedback.unshift('关键安全项未通过，总分不能抵消安全遗漏。');
  return {
    totalScore,
    passed,
    safetyPassed,
    status: passed ? 'passed' : 'retry_required',
    feedback,
    citedEvidenceIds: cited.map((entry) => entry.id),
  };
}

export function toAttemptEvaluation(evaluation: ScenarioEvaluation): AttemptEvaluation {
  return evaluation;
}

export function markAssetForTeacherReview(draft: ScenarioDraft, sceneId: string): ScenarioDraft {
  return {
    ...draft,
    riskFlags: [...new Set([...draft.riskFlags, '图像资源加载失败，待教师复核'])],
    sceneStates: { ...draft.sceneStates, [sceneId]: { ...draft.sceneStates[sceneId], status: 'affected' } },
    savedAt: new Date().toISOString(),
  };
}
