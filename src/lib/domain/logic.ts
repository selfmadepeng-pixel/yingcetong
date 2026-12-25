import type { AttemptEvaluation, DiagnosticInput, LevelState, RouteRecommendation, StepAnswer, TrainingCase } from '@/lib/domain/types';

export function createRecommendedRoute(cases: TrainingCase[], input: DiagnosticInput): RouteRecommendation {
  const catalog = cases.filter((item) => item.id !== '01' && !['62', '63'].includes(item.id));
  const terms = [...input.modalities, input.target].filter(Boolean);
  const matched = catalog.filter((item) => terms.some((term) => `${item.title}${item.requirement}`.includes(term)));
  const safetyFoundation = cases.find((item) => item.id === '04');
  const desiredCount = Math.max(6, Math.min(14, input.weeks + 2));
  const ordered = [safetyFoundation, ...matched, ...catalog]
    .filter((item): item is TrainingCase => Boolean(item))
    .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, desiredCount);

  return {
    caseIds: ordered.map((item) => item.id),
    modules: [...new Set(ordered.map((item) => item.module))],
    reasons: [
      `先从低风险基础案例建立安全核验习惯，再进入${input.target || '综合影像技术'}任务。`,
      input.weakCompetencies.length ? `重点补强：${input.weakCompetencies.join('、')}。` : '按五项能力均衡推进。',
      `结合 ${input.weeks} 周周期安排 ${ordered.length} 个案例。`,
    ],
    isFallback: true,
  };
}

interface LevelStateInput {
  index: number;
  passedCaseIds: string[];
  caseId?: string;
  draftCaseId: string | null;
  prerequisiteCaseIds?: string[];
  isPublished?: boolean;
  isClosed?: boolean;
}

export function getLevelState(input: LevelStateInput): LevelState {
  if (input.isPublished === false) return 'unavailable';
  if (input.isClosed) return 'closed';
  if (input.caseId && input.passedCaseIds.includes(input.caseId)) return 'passed';
  if (input.caseId && input.draftCaseId === input.caseId) return 'in_progress';
  if (input.index === 0) return 'available';
  // 关卡解锁只看本章节内的前置关卡，不能用全课程已过关数量代替
  const prerequisites = input.prerequisiteCaseIds ?? [];
  if (prerequisites.length === 0) return 'locked';
  return prerequisites.every((id) => input.passedCaseIds.includes(id)) ? 'available' : 'locked';
}

export function evaluateAttempt(answers: StepAnswer[], safetyPassed: boolean): AttemptEvaluation {
  const completed = answers.filter((answer) => answer.response.trim().length >= 12 && answer.rationale.trim().length >= 12).length;
  const totalScore = Math.min(100, 44 + completed * 8);
  const passed = totalScore >= 70 && safetyPassed;
  return {
    totalScore,
    passed,
    safetyPassed,
    status: passed ? 'passed' : 'retry_required',
    feedback: safetyPassed
      ? ['五步决策链结构完整。', '继续在参数依据和质量证据中使用可复核表述。']
      : ['关键安全项未通过，总分不能抵消安全遗漏。', '请补充停止检查、上报和记录流程后重新挑战。'],
  };
}

export function isReviewPublishable(input: { aiScore: number; teacherScore: number; reason: string }): boolean {
  return input.aiScore === input.teacherScore || input.reason.trim().length >= 6;
}
