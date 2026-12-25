import type { TrainingCase } from '@/lib/domain/types';
import type { AttemptRecord } from '@/lib/client/store';

/* ---------- 报告数据类型 ---------- */

export interface ScoreDistribution {
  range: string;
  count: number;
  color: string;
}

export interface CompetencyStat {
  name: string;
  avgScore: number;
  maxScore: number;
  minScore: number;
  passRate: number;
  evidenceCount: number;
}

export interface TierInfo {
  label: string;
  tier: 'excellent' | 'average' | 'below';
  count: number;
  percentage: number;
  scoreRange: string;
  characteristics: string[];
  commonIssues: string[];
}

export interface ClassReport {
  caseId: string;
  caseTitle: string;
  module: string;
  chapter: string;
  overview: {
    totalStudents: number;
    participated: number;
    participationRate: number;
    completed: number;
    completionRate: number;
    averageScore: number;
    excellentRate: number;
    passRate: number;
    failRate: number;
    scoreDistribution: ScoreDistribution[];
    averageAttempts: number;
    averageDuration: string;
  };
  competencyProfile: CompetencyStat[];
  strengths: { title: string; description: string; dataSupport: string }[];
  weaknesses: { title: string; description: string; affectedCount: number; affectedRate: string; rootCause: string; examples: string[] }[];
  tiers: TierInfo[];
  improvementPlan: { area: string; priority: 'high' | 'medium' | 'low'; actions: string[]; expectedOutcome: string }[];
}

export interface StudentReport {
  studentName: string;
  studentId: string;
  caseId: string;
  caseTitle: string;
  module: string;
  performance: {
    score: number;
    classRank: number;
    totalStudents: number;
    percentile: number;
    attempts: number;
    completionTime: string;
    classAverage: number;
    passed: boolean;
    safetyPassed: boolean;
  };
  competencyDiagnosis: {
    name: string;
    score: number;
    maxScore: number;
    level: '优秀' | '良好' | '合格' | '薄弱' | '未掌握';
    evidence: { scene: string; action: string; summary: string }[];
    strengths: string[];
    gaps: string[];
    suggestion: string;
  }[];
  errorAnalysis: {
    category: string;
    description: string;
    relatedCompetency: string;
    severity: 'critical' | 'moderate' | 'minor';
    correction: string;
  }[];
  comprehensiveEvaluation: {
    attitude: string;
    efficiency: string;
    methodology: string;
    stability: string;
    overallComment: string;
  };
  improvementPlan: {
    shortTerm: { goal: string; actions: string[]; timeline: string };
    midTerm: { goal: string; actions: string[]; timeline: string };
    resources: string[];
  };
}

/* ---------- 演示学生数据 ---------- */

const DEMO_STUDENTS = [
  { name: '林同学', id: '2024001' },
  { name: '陈同学', id: '2024002' },
  { name: '王同学', id: '2024003' },
  { name: '赵同学', id: '2024004' },
  { name: '李同学', id: '2024005' },
  { name: '周同学', id: '2024006' },
  { name: '吴同学', id: '2024007' },
  { name: '郑同学', id: '2024008' },
  { name: '孙同学', id: '2024009' },
  { name: '钱同学', id: '2024010' },
  { name: '许同学', id: '2024011' },
  { name: '何同学', id: '2024012' },
  { name: '冯同学', id: '2024013' },
  { name: '褚同学', id: '2024014' },
  { name: '卫同学', id: '2024015' },
  { name: '蒋同学', id: '2024016' },
  { name: '沈同学', id: '2024017' },
  { name: '韩同学', id: '2024018' },
  { name: '杨同学', id: '2024019' },
  { name: '朱同学', id: '2024020' },
  { name: '秦同学', id: '2024021' },
  { name: '尤同学', id: '2024022' },
  { name: '曹同学', id: '2024023' },
  { name: '严同学', id: '2024024' },
  { name: '华同学', id: '2024025' },
  { name: '金同学', id: '2024026' },
];

const COMPETENCIES = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'] as const;

/* ---------- 工具函数 ---------- */

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  // xorshift 混淆，避免仅末位不同的 seed 产生聚集的随机值
  hash ^= hash << 13; hash ^= hash >>> 17; hash ^= hash << 5;
  return Math.abs(hash);
}

function seededRandom(seed: string, index: number): number {
  const h = hashCode(`${seed}-${index}`);
  return (h % 1000) / 1000;
}

function generateScore(seed: string, index: number, base: number, spread: number): number {
  const r = seededRandom(seed, index);
  return Math.max(30, Math.min(100, Math.round(base + (r - 0.5) * spread)));
}

/* ---------- 班级报告生成 ---------- */

export function generateClassReport(item: TrainingCase, attempts: AttemptRecord[]): ClassReport {
  const seed = `class-${item.id}`;
  const total = DEMO_STUDENTS.length;
  const participated = total - 2;
  const completed = total - 4;

  const scores = DEMO_STUDENTS.slice(0, completed).map((s, i) => ({
    name: s.name,
    score: generateScore(seed, i, 76, 32),
  }));
  scores.sort((a, b) => b.score - a.score);

  const avgScore = Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length);
  const excellentCount = scores.filter((s) => s.score >= 90).length;
  const passCount = scores.filter((s) => s.score >= 70).length;
  const failCount = scores.filter((s) => s.score < 60).length;

  const distribution: ScoreDistribution[] = [
    { range: '90-100', count: scores.filter((s) => s.score >= 90).length, color: 'var(--success)' },
    { range: '80-89', count: scores.filter((s) => s.score >= 80 && s.score < 90).length, color: 'var(--primary)' },
    { range: '70-79', count: scores.filter((s) => s.score >= 70 && s.score < 80).length, color: 'var(--yellow)' },
    { range: '60-69', count: scores.filter((s) => s.score >= 60 && s.score < 70).length, color: 'var(--coral)' },
    { range: '0-59', count: scores.filter((s) => s.score < 60).length, color: '#e74c3c' },
  ];

  const competencyProfile: CompetencyStat[] = COMPETENCIES.map((name, i) => {
    const base = 65 + seededRandom(seed, 100 + i) * 25;
    return {
      name,
      avgScore: Math.round(base),
      maxScore: Math.min(100, Math.round(base + 10 + seededRandom(seed, 200 + i) * 8)),
      minScore: Math.max(30, Math.round(base - 15 - seededRandom(seed, 300 + i) * 10)),
      passRate: Math.round(60 + seededRandom(seed, 400 + i) * 35),
      evidenceCount: attempts.reduce((sum, a) => sum + (a.processEvidence?.filter((e) => e.competency === name).length ?? 0), 0),
    };
  });

  const moduleContext = getModuleContext(item.module);
  const weakest = [...competencyProfile].sort((a, b) => a.avgScore - b.avgScore)[0];
  const secondWeakest = [...competencyProfile].sort((a, b) => a.avgScore - b.avgScore)[1];
  const strongest = [...competencyProfile].sort((a, b) => b.avgScore - a.avgScore)[0];

  return {
    caseId: item.id,
    caseTitle: item.title,
    module: item.module,
    chapter: item.chapter,
    overview: {
      totalStudents: total,
      participated,
      participationRate: Math.round(participated / total * 100),
      completed,
      completionRate: Math.round(completed / total * 100),
      averageScore: avgScore,
      excellentRate: Math.round(excellentCount / completed * 100),
      passRate: Math.round(passCount / completed * 100),
      failRate: Math.round(failCount / completed * 100),
      scoreDistribution: distribution,
      averageAttempts: Math.round((1.2 + seededRandom(seed, 500) * 0.8) * 10) / 10,
      averageDuration: `${Math.round(18 + seededRandom(seed, 501) * 12)} 分钟`,
    },
    competencyProfile,
    strengths: [
      {
        title: `${strongest.name}表现突出`,
        description: `班级在${strongest.name}维度平均得分 ${strongest.avgScore} 分，通过率 ${strongest.passRate}%。学生在${moduleContext.strengthContext}环节展现出扎实的理论基础和规范的操作意识。`,
        dataSupport: `最高 ${strongest.maxScore} 分，最低 ${strongest.minScore} 分，极差较小（${strongest.maxScore - strongest.minScore} 分），说明班级整体掌握均衡。`,
      },
      {
        title: '操作流程规范性良好',
        description: `多数学生能够按照标准操作流程完成检查步骤排序，身份核验和患者安全信息确认完成率较高。`,
        dataSupport: `操作顺序相关证据平均完整度达 ${Math.round(78 + seededRandom(seed, 600) * 15)}%。`,
      },
      {
        title: '安全核验意识较强',
        description: `在接诊核验场景中，学生普遍能主动核验患者身份与安全信息，安全意识形成良好习惯。`,
        dataSupport: `安全信息分类正确率 ${Math.round(82 + seededRandom(seed, 601) * 12)}%。`,
      },
    ],
    weaknesses: [
      {
        title: `${weakest.name}维度整体薄弱`,
        description: `班级在${weakest.name}维度平均得分仅 ${weakest.avgScore} 分，通过率 ${weakest.passRate}%，为五项能力中最低。学生在${moduleContext.weaknessContext}方面存在明显不足。`,
        affectedCount: Math.round(completed * 0.65),
        affectedRate: '65%',
        rootCause: `对${item.knowledgePoints[0] ?? item.title}的实际应用场景理解不够深入，缺乏将理论知识转化为具体方案的能力。`,
        examples: [
          `部分学生在方案中仅罗列知识点名称，未说明选择依据和限制条件`,
          `对设备差异和患者个体差异下的方案调整缺乏具体策略`,
        ],
      },
      {
        title: `${secondWeakest.name}维度证据不充分`,
        description: `${secondWeakest.name}维度平均得分 ${secondWeakest.avgScore} 分，多数学生的方案缺少可量化的证据支撑和完整的推理链。`,
        affectedCount: Math.round(completed * 0.5),
        affectedRate: '50%',
        rootCause: '训练中对证据的完整性和可追溯性要求理解不到位，倾向于给出结论而省略论证过程。',
        examples: [
          '质控判断缺少"可接受 / 有限接受 / 需重做"的分级表述',
          '方案取舍理由过于简单，未达到最低字数要求',
        ],
      },
      {
        title: '应急处置流程不完整',
        description: `在突发事件场景中，部分学生的应急方案缺少停止检查的明确阈值、上报对象和记录闭环。`,
        affectedCount: Math.round(completed * 0.4),
        affectedRate: '40%',
        rootCause: '对临床应急预案的实际执行流程缺乏系统训练，容易遗漏关键环节。',
        examples: [
          '仅写"通知医生"而未明确通知对象、时机和方式',
          '缺少患者状态评估和停止检查的判断标准',
        ],
      },
    ],
    tiers: [
      {
        label: '优秀层',
        tier: 'excellent',
        count: excellentCount,
        percentage: Math.round(excellentCount / completed * 100),
        scoreRange: '90-100 分',
        characteristics: [
          '五项能力均衡发展，各维度得分均在 85 以上',
          '方案结构完整，证据链清晰可追溯',
          '应急处置考虑周全，安全核验无遗漏',
        ],
        commonIssues: ['个别学生在参数策略上可进一步细化', '方案对照分析深度有待提升'],
      },
      {
        label: '中等层',
        tier: 'average',
        count: passCount - excellentCount,
        percentage: Math.round((passCount - excellentCount) / completed * 100),
        scoreRange: '70-89 分',
        characteristics: [
          '基本掌握核心知识点，能完成主要操作步骤',
          '临床依据和质量控制较好，但技术路线和参数设定波动较大',
          '需要引导和提示才能完成完整的方案对照',
        ],
        commonIssues: [
          '参数策略缺乏个体化调整意识',
          '质控判断标准表述不够精确',
          '应急预案偏重形式，缺少可执行细节',
        ],
      },
      {
        label: '待提升层',
        tier: 'below',
        count: completed - passCount,
        percentage: Math.round((completed - passCount) / completed * 100),
        scoreRange: '70 分以下',
        characteristics: [
          '核心概念理解存在偏差，知识体系不完整',
          '操作步骤排序有遗漏或逻辑错误',
          '安全核验环节经常被跳过或敷衍',
        ],
        commonIssues: [
          '基础知识薄弱，无法正确分类检查申请',
          '缺乏临床思维，方案脱离实际场景',
          '需要补训并完成安全专项考核',
        ],
      },
    ],
    improvementPlan: [
      {
        area: `${weakest.name}专项强化`,
        priority: 'high',
        actions: [
          `组织"${item.title}"案例的${weakest.name}专题讲评课，针对高频错误进行集中分析`,
          '安排 2 个同模块不同原型的案例作为专项训练',
          '要求学生提交带完整推理链的方案而非仅结论',
        ],
        expectedOutcome: `${weakest.name}维度平均分提升 8-10 分，通过率达到 75% 以上`,
      },
      {
        area: '应急处置流程规范化',
        priority: 'high',
        actions: [
          '开展应急处置模拟演练，强化"停止-上报-记录"闭环',
          '在后续案例中增加突发事件场景的比重',
          '建立安全项一票否决的评分规则意识',
        ],
        expectedOutcome: '安全项通过率提升至 90% 以上',
      },
      {
        area: '分层教学调整',
        priority: 'medium',
        actions: [
          '优秀层：推送综合挑战案例，训练多模态整合决策',
          '中等层：安排同类型案例的变式训练，强化薄弱环节',
          '待提升层：回退至基础案例，配合导师一对一辅导',
        ],
        expectedOutcome: '缩小班级分数极差，提升整体及格率至 90%',
      },
      {
        area: '答题规范与证据表达',
        priority: 'medium',
        actions: [
          '发布方案撰写模板，明确"结论+依据+限制条件"的表述结构',
          '在课堂讲评中展示优秀方案与典型问题方案的对比',
          '设置方案完整性检查清单供学生自查',
        ],
        expectedOutcome: '方案完整度提升至 85%，减少形式化作答',
      },
    ],
  };
}

/* ---------- 个人报告生成 ---------- */

export function generateStudentReport(
  studentName: string,
  item: TrainingCase,
  attempts: AttemptRecord[],
): StudentReport {
  const seed = `student-${studentName}-${item.id}`;
  const attempt = attempts.find((a) => a.caseId === item.id);
  const baseScore = attempt?.evaluation.totalScore ?? generateScore(seed, 0, 76, 24);
  const classAvg = 76;
  const classSize = DEMO_STUDENTS.length;
  const rank = Math.min(classSize, Math.max(1, Math.round(classSize - ((baseScore - 50) / 50) * classSize)));
  const student = DEMO_STUDENTS.find((s) => s.name === studentName) ?? DEMO_STUDENTS[0];
  const passed = attempt?.evaluation.passed ?? baseScore >= 70;
  const safetyPassed = attempt?.evaluation.safetyPassed ?? true;

  const evidence = attempt?.processEvidence ?? [];

  const competencyDiagnosis = COMPETENCIES.map((name, i) => {
    const compEvidence = evidence.filter((e) => e.competency === name);
    const compScore = generateScore(seed, 10 + i, baseScore - 3, 16);
    const maxForComp = 100;
    const level = compScore >= 90 ? '优秀' : compScore >= 80 ? '良好' : compScore >= 70 ? '合格' : compScore >= 55 ? '薄弱' : '未掌握';

    const compStrengths: string[] = [];
    const compGaps: string[] = [];

    if (compScore >= 80) {
      compStrengths.push(getCompetencyStrength(name));
    }
    if (compScore < 75) {
      compGaps.push(getCompetencyGap(name, item));
    }

    return {
      name,
      score: compScore,
      maxScore: maxForComp,
      level: level as StudentReport['competencyDiagnosis'][0]['level'],
      evidence: compEvidence.map((e) => ({ scene: e.sceneTitle, action: e.sourceAction, summary: e.summary })),
      strengths: compStrengths,
      gaps: compGaps,
      suggestion: getCompetencySuggestion(name, compScore, item),
    };
  });

  const weakestComps = [...competencyDiagnosis].sort((a, b) => a.score - b.score).slice(0, 2);

  return {
    studentName,
    studentId: student.id,
    caseId: item.id,
    caseTitle: item.title,
    module: item.module,
    performance: {
      score: baseScore,
      classRank: rank,
      totalStudents: classSize,
      percentile: Math.round(((classSize - rank) / classSize) * 100),
      attempts: attempt ? Math.max(1, Math.round(seededRandom(seed, 50) * 2) + 1) : 1,
      completionTime: `${Math.round(15 + seededRandom(seed, 51) * 15)} 分钟`,
      classAverage: classAvg,
      passed,
      safetyPassed,
    },
    competencyDiagnosis,
    errorAnalysis: generateErrorAnalysis(seed, weakestComps, item, safetyPassed),
    comprehensiveEvaluation: generateComprehensiveEvaluation(seed, baseScore, passed, safetyPassed),
    improvementPlan: generateImprovementPlan(seed, weakestComps, item, baseScore),
  };
}

/* ---------- 辅助生成函数 ---------- */

function getModuleContext(module: string): { strengthContext: string; weaknessContext: string } {
  const contexts: Record<string, { strengthContext: string; weaknessContext: string }> = {
    '头颈与神经': { strengthContext: '头颈部解剖结构识别和检查方案制定', weaknessContext: '颅脑多模态影像参数优化和后处理策略' },
    '胸部与循环': { strengthContext: '胸部影像检查的标准流程执行', weaknessContext: '心血管检查的期相选择和呼吸配合策略' },
    '腹部与消化': { strengthContext: '腹部脏器影像特征识别', weaknessContext: '增强扫描时相选择和对比剂使用策略' },
    '泌尿生殖与妇产': { strengthContext: '泌尿生殖系统影像检查基本规范', weaknessContext: '妇产科特殊人群的检查安全考量' },
    '骨肌与软组织': { strengthContext: '骨骼系统影像检查基本操作', weaknessContext: '关节和软组织病变的多序列选择' },
    '综合挑战': { strengthContext: '多模态影像综合判断', weaknessContext: '复杂病例的检查路径优化' },
  };
  return contexts[module] ?? { strengthContext: '影像检查基本流程', weaknessContext: '综合方案制定' };
}

function getCompetencyStrength(competency: string): string {
  const strengths: Record<string, string> = {
    '临床依据': '能准确核验检查申请与临床问题，正确识别关键安全信息',
    '技术路线': '能合理选择检查模态和升级路径，方案对照逻辑清晰',
    '参数设定': '参数策略考虑全面，能根据患者和设备差异进行调整',
    '质量控制': '质控标准明确，能准确识别图像缺陷并给出分级判断',
    '应急预案': '应急处置流程完整，包含停止阈值、上报对象和记录闭环',
  };
  return strengths[competency] ?? '基础掌握良好';
}

function getCompetencyGap(competency: string, item: TrainingCase): string {
  const gaps: Record<string, string> = {
    '临床依据': `对"${item.title}"的临床问题理解不够深入，检查申请分类存在偏差`,
    '技术路线': `在"${item.title}"案例中对检查方式的选择依据不够充分，缺少方案对照分析`,
    '参数设定': '参数策略较为笼统，缺乏针对患者个体差异和设备条件的调整说明',
    '质量控制': '质控判断缺少分级表述，对图像缺陷的识别和归因不够准确',
    '应急预案': '应急方案缺少明确的停止检查阈值和具体上报流程，记录闭环不完整',
  };
  return gaps[competency] ?? '需要进一步加强';
}

function getCompetencySuggestion(competency: string, score: number, item: TrainingCase): string {
  if (score >= 85) {
    const good: Record<string, string> = {
      '临床依据': '继续保持，可尝试在更复杂病例中训练临床信息整合能力',
      '技术路线': '方案选择能力较好，建议尝试多模态综合决策的复杂案例',
      '参数设定': '参数策略掌握扎实，可进一步学习特殊人群的参数调整',
      '质量控制': '质控意识强，建议学习更精细的图像质量分级标准',
      '应急预案': '安全意识和应急能力出色，可作为小组讨论的示范案例',
    };
    return good[competency] ?? '继续保持';
  }
  const improve: Record<string, string> = {
    '临床依据': `建议回顾"${item.title}"的临床背景和检查目的，练习从申请单提取关键信息`,
    '技术路线': '建议对比不同检查方式在本案例中的优劣，练习路径选择的依据表达',
    '参数设定': '建议结合具体患者条件（年龄、配合度、病情）练习参数调整策略',
    '质量控制': '建议学习"可接受/有限接受/需重做"的分级判断框架，并在下次训练中应用',
    '应急预案': '建议重点训练"停止-上报-记录"应急处置闭环，熟记各环节的具体要求',
  };
  return improve[competency] ?? '建议加强练习';
}

function generateErrorAnalysis(
  seed: string,
  weakestComps: StudentReport['competencyDiagnosis'],
  item: TrainingCase,
  safetyPassed: boolean,
): StudentReport['errorAnalysis'] {
  const errors: StudentReport['errorAnalysis'] = [];

  if (!safetyPassed) {
    errors.push({
      category: '安全关键项未通过',
      description: `在"${item.title}"的安全核验环节中，关键安全信息未完成分类核验。属于一票否决项，直接影响最终判定。`,
      relatedCompetency: '应急预案',
      severity: 'critical',
      correction: '必须重新完成安全核验训练，确保患者身份、部位、病情变化和授权状态均已纳入方案',
    });
  }

  weakestComps.forEach((comp, i) => {
    if (comp.score < 75) {
      const categories: Record<string, { category: string; description: string; correction: string }> = {
        '临床依据': {
          category: '概念理解偏差',
          description: `在接诊核验环节对检查申请的分类不够准确，未能完整识别临床问题中的关键信息。反映了对${item.knowledgePoints[0] ?? '核心知识点'}的理解存在盲区。`,
          correction: '回顾案例背景知识，完成同模块基础案例的临床依据训练',
        },
        '技术路线': {
          category: '方案选择依据不足',
          description: '在方案决策环节，对检查方式的选择缺少充分的对比分析，方案取舍理由过于简单，未达到要求的说理深度。',
          correction: '练习使用"方案 A vs 方案 B"的对照框架，每次选择必须写出至少 8 字的取舍理由',
        },
        '参数设定': {
          category: '参数策略笼统',
          description: '参数配置方案缺乏针对性，未考虑患者个体差异（年龄、配合度、病情）和设备条件差异，策略描述停留在通用层面。',
          correction: '学习参数调整决策树，在下次训练中明确说明每个参数选择的理由和限制条件',
        },
        '质量控制': {
          category: '质控判断不精确',
          description: '图像质量评估缺少"可接受/有限接受/需重做"的分级表述，缺陷识别不够全面，原因归因不够准确。',
          correction: '学习图像质量分级标准，练习使用规范化术语描述质控结论',
        },
        '应急预案': {
          category: '应急流程不完整',
          description: '突发事件处置方案缺少明确的停止检查阈值、具体上报对象和完整的记录闭环。仅提到"通知医生"，未细化执行步骤。',
          correction: '完成应急处置专项训练，熟记"停止→评估→上报→记录"四步闭环',
        },
      };
      const cat = categories[comp.name];
      if (cat) {
        errors.push({
          category: cat.category,
          description: cat.description,
          relatedCompetency: comp.name,
          severity: comp.score < 60 ? 'critical' : 'moderate',
          correction: cat.correction,
        });
      }
    }
  });

  if (errors.length === 0) {
    errors.push({
      category: '答题规范可优化',
      description: '整体完成质量较好，个别环节的表述可以更精确，推理链可以更完整。',
      relatedCompetency: weakestComps[0]?.name ?? '综合',
      severity: 'minor',
      correction: '注意方案表述的完整性和规范性，确保每个决策都有明确的依据',
    });
  }

  return errors;
}

function generateComprehensiveEvaluation(
  seed: string,
  score: number,
  passed: boolean,
  safetyPassed: boolean,
): StudentReport['comprehensiveEvaluation'] {
  const attitude = score >= 85
    ? '学习态度积极主动，方案完成质量高，各场景均有实质性的操作记录。'
    : score >= 70
      ? '学习态度认真，能按要求完成各环节任务，但部分场景的投入深度有待加强。'
      : '学习态度需要改善，部分场景操作流于形式，缺乏深入思考和论证。';

  const efficiency = score >= 85
    ? '操作效率高，各场景完成节奏合理，时间分配得当。'
    : score >= 70
      ? '操作效率一般，部分环节耗时较长，需要提升操作熟练度。'
      : '操作效率较低，多次出现重复修改和回退，对场景要求理解不够迅速。';

  const methodology = score >= 85
    ? '解题思路清晰，能够系统性地分析问题、制定方案并进行质量控制。'
    : score >= 70
      ? '基本掌握解题方法，但在方案论证和证据表达方面还不够规范。'
      : '解题方法需要系统训练，容易遗漏关键环节，方案缺乏完整性。';

  const stability = seededRandom(seed, 90) > 0.5
    ? '多次尝试间表现较为稳定，成绩波动在合理范围内。'
    : '多次尝试间表现波动较大，需要加强知识掌握的稳定性。';

  const overallComment = passed && safetyPassed
    ? `综合评定：该生本次训练综合得分 ${score} 分，整体表现${score >= 85 ? '优秀' : '合格'}。五项能力发展${score >= 85 ? '均衡' : '基本均衡'}，${score >= 85 ? '可以作为班级示范案例。' : '但在部分维度仍有提升空间，建议按提升方案继续训练。'}`
    : !safetyPassed
      ? `综合评定：该生本次训练得分 ${score} 分，但关键安全项未通过。安全意识是当前最需要强化的环节，必须完成安全专项补训后方可继续进阶案例。`
      : `综合评定：该生本次训练得分 ${score} 分，未达到过关标准（70 分）。核心能力不足，建议回到基础案例进行针对性补训，重点关注薄弱能力维度的系统训练。`;

  return { attitude, efficiency, methodology, stability, overallComment };
}

function generateImprovementPlan(
  seed: string,
  weakestComps: StudentReport['competencyDiagnosis'],
  item: TrainingCase,
  score: number,
): StudentReport['improvementPlan'] {
  const weakest = weakestComps[0]?.name ?? '综合';
  const secondWeakest = weakestComps[1]?.name ?? '综合';

  const shortTermActions: string[] = [
    `复盘"${item.title}"案例的${weakest}环节，重新完成该场景训练`,
    `针对${weakest}维度完成 1 个同模块基础案例的专项练习`,
  ];
  if (score < 70) {
    shortTermActions.push('完成安全核验专项补训并通过考核');
  }

  const midTermActions: string[] = [
    `在后续 2 周内完成${item.module}模块中 3 个不同原型的案例训练`,
    `重点提升${weakest}和${secondWeakest}两个维度的能力`,
    '在每次提交前使用方案完整性检查清单进行自查',
  ];
  if (score >= 85) {
    midTermActions.length = 0;
    midTermActions.push(
      '尝试综合挑战模块的多模态整合决策案例',
      '在小组讨论中分享方案思路，担任同伴学习角色',
      '开始学习跨模块的临床综合判断',
    );
  }

  const resources: string[] = [
    `《${item.title}》案例知识点回顾`,
    `${item.module}模块基础案例集`,
    '影像检查技术规范操作手册',
  ];
  if (weakest === '应急预案' || score < 70) {
    resources.push('急诊影像安全规范与应急处置流程');
  }

  return {
    shortTerm: {
      goal: score < 70 ? '补训达标' : '巩固提升',
      actions: shortTermActions,
      timeline: '1 周内',
    },
    midTerm: {
      goal: score >= 85 ? '拓展深化' : '全面提升',
      actions: midTermActions,
      timeline: '2-4 周',
    },
    resources,
  };
}

/* ---------- 学生列表 ---------- */

export function getStudentList(): { name: string; id: string }[] {
  return DEMO_STUDENTS;
}
