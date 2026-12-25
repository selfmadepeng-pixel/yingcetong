import { describe, expect, it } from 'vitest';
import { evaluateAttempt, getLevelState } from '@/lib/domain/logic';
import type { StepAnswer } from '@/lib/domain/types';

function answers(filled: number): StepAnswer[] {
  return ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'].map((step, index) => ({
    step,
    response: index < filled ? '这是完整的方案描述内容，用于满足字数要求。' : '',
    rationale: index < filled ? '这是完整的理由与证据说明，用于满足字数要求。' : '',
  }));
}

describe('getLevelState', () => {
  it('首关默认可用', () => {
    expect(getLevelState({ index: 0, passedCaseIds: [], draftCaseId: null, caseId: '01' })).toBe('available');
  });

  it('前置关卡未通过时锁定，不受其他章节已过关数量影响', () => {
    const state = getLevelState({
      index: 1,
      caseId: '03',
      passedCaseIds: ['06', '04', '05'],
      draftCaseId: null,
      prerequisiteCaseIds: ['02'],
    });
    expect(state).toBe('locked');
  });

  it('本章节前置关卡全部通过后解锁', () => {
    const state = getLevelState({
      index: 2,
      caseId: '05',
      passedCaseIds: ['02', '03'],
      draftCaseId: null,
      prerequisiteCaseIds: ['02', '03'],
    });
    expect(state).toBe('available');
  });

  it('已通过与本关草稿优先于解锁判断', () => {
    expect(getLevelState({ index: 1, caseId: '03', passedCaseIds: ['03'], draftCaseId: null, prerequisiteCaseIds: ['02'] })).toBe('passed');
    expect(getLevelState({ index: 1, caseId: '03', passedCaseIds: [], draftCaseId: '03', prerequisiteCaseIds: ['02'] })).toBe('in_progress');
  });
});

describe('evaluateAttempt', () => {
  it('安全项未通过时即使步骤写满也不算过关', () => {
    const result = evaluateAttempt(answers(5), false);
    expect(result.totalScore).toBeGreaterThanOrEqual(70);
    expect(result.passed).toBe(false);
    expect(result.status).toBe('retry_required');
  });

  it('步骤写满且安全项通过时过关', () => {
    const result = evaluateAttempt(answers(5), true);
    expect(result.passed).toBe(true);
    expect(result.status).toBe('passed');
  });
});
