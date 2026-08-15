import type { TrainingCase } from '../types';
import type { CaseArchetype, CaseScenarioConfig, Competency, InteractionType, SceneConfig, SceneOption } from './types';

const competencies: Competency[] = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];

function option(id: string, label: string, description?: string, group?: string): SceneOption {
  return { id, label, description, group };
}

function makeScene(input: Pick<SceneConfig, 'id' | 'title' | 'type' | 'brief' | 'evidenceMapping'> & Partial<SceneConfig>): SceneConfig {
  return {
    content: {},
    options: [],
    validation: { requiredKeys: [], messages: {} },
    branches: [],
    consequences: [],
    hints: ['先处理会影响安全与后续路径的条件。'],
    completionCondition: '完成当前场景要求后继续。',
    ...input,
  };
}

function handoffScene(): SceneConfig {
  return makeScene({
    id: 'handoff',
    title: '最终交接',
    type: 'handoffBuilder',
    brief: '回放真实操作证据，整理五段结构化方案并完成交接。',
    validation: { requiredKeys: [], messages: {}, minCustomTextLength: 120 },
    evidenceMapping: competencies.map((competency) => ({ responseKey: 'handoffText', competency, prefix: '交接说明：' })),
    completionCondition: '保留可追溯证据并完成 120-300 字交接说明。',
  });
}

function evidenceScene(item: TrainingCase, safety = false): SceneConfig {
  const knowledge = item.knowledgePoints.slice(0, 3);
  const options = [
    option('clinical_request', '检查申请与临床问题'),
    option('patient_safety', '患者身份与安全信息'),
    ...knowledge.map((point, index) => option(`knowledge_${index}`, point)),
  ];
  return makeScene({
    id: 'intake',
    title: safety ? '急诊接诊台' : '接诊核验',
    type: 'evidenceDesk',
    brief: item.opening,
    content: { items: options, dossierFacts: [item.studentRole, item.opening], teacherNeeds: ['具体患者事实由教师配置补充'] },
    options,
    validation: { requiredKeys: ['clinical_request', 'patient_safety'], messages: { clinical_request: '请先分类检查申请与临床问题。', patient_safety: '请先核验患者与安全信息。' } },
    safetyGate: safety ? { requiredKeys: ['patient_safety'], blockingMessage: '关键安全信息尚未核验，不能进入急诊处置。' } : undefined,
    evidenceMapping: [
      { responseKey: 'clinical_request', competency: '临床依据', prefix: '将检查申请归为' },
      { responseKey: 'patient_safety', competency: '应急预案', prefix: '将患者安全信息归为' },
    ],
    consequences: [{ responseKey: 'patient_safety', invalidateSceneIds: ['procedure'], riskFlag: '前提信息发生变化' }],
    completionCondition: '完成申请和安全信息分类。',
  });
}

function sequenceScene(item: TrainingCase): SceneConfig {
  const actions = ['接诊沟通', '身份与部位核验', '检查准备', '体位与覆盖', '采集或检查', '后处理', '质量复核', '记录与上报']
    .map((label, index) => option(`action_${index}`, label));
  return makeScene({
    id: 'procedure',
    title: '检查室',
    type: 'actionSequencer',
    brief: `围绕“${item.title}”排列可执行流程。`,
    content: { actions, secondaryTypes: ['positioningCanvas'], teachingIllustration: '教学示意：体位、方向与覆盖范围' },
    options: actions,
    validation: { requiredKeys: ['sequence'], messages: { sequence: '请完成操作顺序。' } },
    evidenceMapping: [
      { responseKey: 'sequence', competency: '参数设定', prefix: '操作顺序为' },
      { responseKey: 'coverage', competency: '质量控制', prefix: '教学示意覆盖选择为' },
    ],
    completionCondition: '完成操作排序并选择体位或覆盖。',
  });
}

function pathScene(item: TrainingCase): SceneConfig {
  const methods = item.knowledgePoints.slice(0, 4).map((point, index) => option(`method_${index}`, point));
  return makeScene({
    id: 'path',
    title: '方案决策室',
    type: 'pathBuilder',
    brief: '把可用检查方式放入立即执行、条件满足后升级或当前不选。',
    content: {
      items: methods,
      secondaryTypes: ['planComparison'],
      comparisonPlans: [option('plan_a', '方案 A：先回答当前临床问题'), option('plan_b', '方案 B：条件满足后补充检查')],
    },
    options: methods,
    validation: { requiredKeys: methods.slice(0, 2).map((entry) => entry.id), messages: Object.fromEntries(methods.slice(0, 2).map((entry) => [entry.id, `请为“${entry.label}”选择路径位置。`])), minReasonLength: 8 },
    evidenceMapping: [
      ...methods.slice(0, 2).map((entry) => ({ responseKey: entry.id, competency: '技术路线' as Competency, prefix: `将${entry.label}放入` })),
      { responseKey: 'comparison', competency: '临床依据', prefix: '方案取舍为' },
    ],
    completionCondition: '完成关键检查路径并说明一个升级依据。',
  });
}

function protocolScene(item: TrainingCase): SceneConfig {
  return makeScene({
    id: 'protocol',
    title: '扫描控制台',
    type: 'protocolConsole',
    brief: `依据教师审定知识点配置“${item.title}”的定性协议。`,
    content: {
      parameters: [
        { id: 'coverageLevel', label: '覆盖完整度', min: 1, max: 3, step: 1, defaultValue: 2, lowTrend: '覆盖不足风险上升', highTrend: '检查时间与资源占用上升' },
        { id: 'timePriority', label: '时间优先级', min: 1, max: 3, step: 1, defaultValue: 2, lowTrend: '时间更充裕', highTrend: '运动风险可能下降' },
        { id: 'qualityPriority', label: '质量优先级', min: 1, max: 3, step: 1, defaultValue: 2, lowTrend: '噪声或信息不足趋势', highTrend: '时间或剂量趋势可能上升' },
      ],
      teacherNeeds: ['精确设备参数需由教师按机型配置'],
    },
    validation: { requiredKeys: ['coverageLevel', 'timePriority', 'qualityPriority'], messages: { coverageLevel: '请选择覆盖策略。', timePriority: '请选择时间优先级。', qualityPriority: '请选择质量优先级。' } },
    evidenceMapping: [
      { responseKey: 'coverageLevel', competency: '参数设定', prefix: '覆盖完整度设为等级' },
      { responseKey: 'timePriority', competency: '技术路线', prefix: '时间优先级设为等级' },
      { responseKey: 'qualityPriority', competency: '质量控制', prefix: '质量优先级设为等级' },
    ],
    completionCondition: '完成三个教师限定范围内的定性参数。',
  });
}

function qualityScene(): SceneConfig {
  return makeScene({
    id: 'quality',
    title: '质控台',
    type: 'qualityLab',
    brief: '比较教学示意，标记缺陷、匹配原因并判断可接受性。',
    content: { teachingIllustration: '教学示意：图像 A / 图像 B', teacherAssetStatus: 'teaching_only' },
    options: [option('coverage', '覆盖不足'), option('position', '体位问题'), option('motion', '运动影响'), option('display', '显示问题')],
    validation: { requiredKeys: ['defect', 'decision'], messages: { defect: '请标记至少一个观察点。', decision: '请选择可接受性结论。' } },
    evidenceMapping: [
      { responseKey: 'defect', competency: '质量控制', prefix: '标记的质控问题为' },
      { responseKey: 'decision', competency: '质量控制', prefix: '可接受性判断为' },
    ],
    completionCondition: '完成缺陷标记和可接受性判断。',
  });
}

function eventScene(emergency: boolean): SceneConfig {
  const actions = [option('pause', '暂停当前操作'), option('support', '同步保障患者安全'), option('report', '上报有资质医师'), option('record', '记录事件与处置')];
  return makeScene({
    id: 'event',
    title: emergency ? '突发事件' : '条件变化',
    type: 'eventTimeline',
    brief: emergency ? '病情或检查条件发生变化，请安排立即、同时和后续动作。' : '教师补充了一个条件，请只调整受影响的行动。',
    content: { actions, visibleTimer: emergency },
    options: actions,
    validation: { requiredKeys: ['pause', 'report'], messages: { pause: '请安排是否暂停当前操作。', report: '请选择上报对象与时机。' } },
    safetyGate: emergency ? { requiredKeys: ['pause', 'report'], blockingMessage: '急诊安全动作未完成，不能继续交接。' } : undefined,
    evidenceMapping: [
      { responseKey: 'pause', competency: '应急预案', prefix: '暂停策略为' },
      { responseKey: 'report', competency: '应急预案', prefix: '上报安排为' },
    ],
    completionCondition: '完成事件处置顺序和上报安排。',
  });
}

function dialogueScene(item: TrainingCase): SceneConfig {
  const questions = [
    option('goal', '当前最需要检查回答什么问题？'),
    option('safety', '是否有需要先核验的安全信息？'),
    option('cooperation', '对检查配合有哪些顾虑？'),
  ];
  return makeScene({
    id: 'dialogue',
    title: '沟通室',
    type: 'roleDialogue',
    brief: `与${item.agentRole.replace('导师', '') || '团队'}确认当前病例事实。`,
    content: { questions, availableFacts: { goal: item.opening, safety: item.agentRules, cooperation: '病例未配置更多事实，请向教师或有资质人员核验。' } },
    options: questions,
    validation: { requiredKeys: ['question'], messages: { question: '请选择一个优先问题。' } },
    evidenceMapping: [{ responseKey: 'question', competency: '临床依据', prefix: '优先追问' }],
    completionCondition: '完成一个优先追问。',
  });
}

function classifyArchetype(item: TrainingCase): CaseArchetype {
  const source = `${item.title} ${item.knowledgePoints.join(' ')}`;
  if (/急诊|急救|创伤|异物|危重|卒中/.test(source)) return '急诊处置型';
  if (/质控|图像质量|伪影|显示|后处理/.test(source)) return '图像质控型';
  if (/CT|MRI|磁共振|增强|扫描|序列|期相|重建/.test(source)) return '扫描协议型';
  if (/儿童|老年|妊娠|沟通|特殊人群|配合/.test(source)) return '沟通协作型';
  if (/筛查|评估|路径|多模态|鉴别/.test(source)) return '检查路径型';
  return '标准采集型';
}

function scenesForArchetype(item: TrainingCase, archetype: CaseArchetype): SceneConfig[] {
  if (archetype === '急诊处置型') return [evidenceScene(item, true), sequenceScene(item), eventScene(true), handoffScene()];
  if (archetype === '扫描协议型') return [evidenceScene(item), pathScene(item), protocolScene(item), qualityScene(), handoffScene()];
  if (archetype === '图像质控型') return [evidenceScene(item), sequenceScene(item), qualityScene(), handoffScene()];
  if (archetype === '沟通协作型') return [evidenceScene(item), dialogueScene(item), sequenceScene(item), eventScene(false), handoffScene()];
  if (archetype === '检查路径型') return [evidenceScene(item), dialogueScene(item), pathScene(item), handoffScene()];
  return [evidenceScene(item), sequenceScene(item), qualityScene(), handoffScene()];
}

function case14Config(item: TrainingCase): CaseScenarioConfig {
  const intake = makeScene({
    id: 'intake', title: '接诊台', type: 'evidenceDesk', brief: item.opening,
    content: {
      secondaryTypes: ['roleDialogue'],
      items: [option('request', '左乳占位检查申请'), option('pregnancy', '妊娠可能与授权核验'), option('prior', '既往筛查间隔与图像'), option('density', '乳腺密度信息')],
      questions: [option('symptom_change', '症状近期是否变化？'), option('pain_concern', '对压迫疼痛最担心什么？'), option('prior_exam', '既往检查在哪里完成？')],
      availableFacts: { symptom_change: '当前配置仅确认触及肿块，更多变化需向申请医师核验。', pain_concern: '患者担心压迫疼痛影响配合。', prior_exam: '既往筛查间隔较长，图像可比性需现场确认。' },
      dossierFacts: [item.opening, '既往筛查间隔较长'],
    },
    options: [],
    validation: { requiredKeys: ['pregnancy', 'priorityQuestion'], messages: { pregnancy: '必须先处理妊娠可能与授权核验。', priorityQuestion: '请向患者提出一个优先问题。' } },
    safetyGate: { requiredKeys: ['pregnancy'], blockingMessage: '妊娠可能尚未按制度核验，不能确认后续方案可用。' },
    consequences: [
      { responseKey: 'pregnancy', invalidateSceneIds: ['consultation', 'examination'], riskFlag: '安全前提已变化' },
      { responseKey: 'priorityQuestion', invalidateSceneIds: ['examination'], riskFlag: '患者配合信息已变化' },
    ],
    evidenceMapping: [
      { responseKey: 'pregnancy', competency: '临床依据', prefix: '妊娠可能与授权信息归为' },
      { responseKey: 'priorityQuestion', competency: '临床依据', prefix: '向患者优先追问' },
    ],
    completionCondition: '完成关键资料分类并提出一个优先问题。',
  });
  const consultation = makeScene({
    id: 'consultation', title: '联合会诊', type: 'pathBuilder', brief: '安排乳腺 X 线、超声和补充方式，并说明关键升级依据。',
    content: {
      secondaryTypes: ['planComparison'],
      items: [option('mammography', '乳腺 X 线'), option('ultrasound', '乳腺超声'), option('supplemental', '教师配置的补充方式')],
      comparisonPlans: [option('plan_a', '方案 A：组合回答当前占位问题'), option('plan_b', '方案 B：条件变化后调整顺序'), option('switch', '条件变化后切换')],
    },
    options: [],
    validation: { requiredKeys: ['mammography', 'ultrasound', 'comparison'], messages: { mammography: '请放置乳腺 X 线卡。', ultrasound: '请放置乳腺超声卡。', comparison: '请选择方案取舍。' }, minReasonLength: 8 },
    evidenceMapping: [
      { responseKey: 'mammography', competency: '技术路线', prefix: '将乳腺 X 线放入' },
      { responseKey: 'ultrasound', competency: '技术路线', prefix: '将乳腺超声放入' },
      { responseKey: 'comparison', competency: '临床依据', prefix: '方案对照选择' },
    ],
    consequences: [{ responseKey: 'comparison', invalidateSceneIds: ['examination'], riskFlag: '检查路线发生变化' }],
    completionCondition: '放置关键检查并说明一个升级依据。',
  });
  const examination = sequenceScene(item);
  examination.id = 'examination';
  examination.title = '检查室';
  examination.brief = '排列准备、沟通、CC/MLO 视图、标记和补充扫查，并处理压迫疼痛顾虑。';
  examination.validation = { requiredKeys: ['sequence', 'communication', 'coverage'], messages: { sequence: '请排列检查操作。', communication: '请选择疼痛沟通方式。', coverage: '请在教学示意中选择覆盖。' } };
  examination.evidenceMapping.push({ responseKey: 'communication', competency: '应急预案', prefix: '压迫疼痛沟通方式为' });
  examination.consequences = [{ responseKey: 'communication', invalidateSceneIds: ['quality'], riskFlag: '预计配合和运动风险变化' }];
  const quality = qualityScene();
  const event = eventScene(false);
  event.consequences = [{ responseKey: 'report', invalidateSceneIds: ['quality'], riskFlag: '既往图像可比性变化' }];
  const scenes = [intake, consultation, examination, quality, event, handoffScene()];
  return finalizeConfig(item, '检查路径型', scenes);
}

function finalizeConfig(item: TrainingCase, primaryArchetype: CaseArchetype, scenes: SceneConfig[]): CaseScenarioConfig {
  return {
    caseId: item.id,
    primaryArchetype,
    scenes,
    sceneOrder: scenes.map((scene) => scene.id),
    branchRules: scenes.flatMap((scene) => scene.branches),
    rubricMapping: Object.fromEntries(item.rubrics.map((rubric, index) => [rubric.name, [competencies[index % competencies.length]]])),
    finalHandoffConfig: { minLength: 120, maxLength: 300, evidenceGroups: competencies },
  };
}

export function getScenarioConfig(item: TrainingCase): CaseScenarioConfig {
  if (item.id === '14') return case14Config(item);
  const primaryArchetype = classifyArchetype(item);
  return finalizeConfig(item, primaryArchetype, scenesForArchetype(item, primaryArchetype));
}

export function buildScenarioConfigs(cases: TrainingCase[]): CaseScenarioConfig[] {
  return cases.map(getScenarioConfig);
}

export const interactionLabels: Record<InteractionType, string> = {
  evidenceDesk: '病例证据桌', roleDialogue: '问诊与团队对话', pathBuilder: '检查路径拼图', actionSequencer: '操作顺序台',
  positioningCanvas: '体位与覆盖画布', protocolConsole: '扫描协议控制台', qualityLab: '图像质控台', eventTimeline: '突发事件时间轴',
  planComparison: '方案对照', handoffBuilder: '交接方案拼装',
};
