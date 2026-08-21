/* 模拟学生训练数据，供教师端各页面展示使用 */

export interface MockStudent {
  name: string;
  id: string;
  group: string;
  gender: '男' | '女';
  totalScore: number;
  completedCases: number;
  totalAttempts: number;
  avgScore: number;
  passRate: number;
  lastActive: string;
  trend: 'up' | 'down' | 'stable';
  competencyScores: { name: string; score: number }[];
  weakAreas: string[];
  strongAreas: string[];
}

export interface MockSubmission {
  id: string;
  student: string;
  studentId: string;
  caseId: string;
  caseTitle: string;
  module: string;
  score: number;
  safetyPassed: boolean;
  passed: boolean;
  state: '已复核' | 'AI 初评完成' | '待复核' | '需退回重做';
  risk: boolean;
  submittedAt: string;
  attempts: number;
  duration: string;
  feedback: string;
}

export interface MockCaseStat {
  caseId: string;
  caseTitle: string;
  module: string;
  chapter: string;
  archetype: string;
  totalAttempts: number;
  uniqueStudents: number;
  avgScore: number;
  passRate: number;
  avgDuration: string;
  completionRate: number;
  weakestCompetency: string;
  strongestCompetency: string;
}

const COMPETENCIES = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function rand(seed: string, idx: number): number {
  return (hash(`${seed}-${idx}`) % 1000) / 1000;
}

function genScore(seed: string, idx: number, base: number, spread: number): number {
  return Math.max(35, Math.min(100, Math.round(base + (rand(seed, idx) - 0.5) * spread)));
}

/* ---------- 26 名学生 ---------- */

const STUDENT_DEFS: { name: string; id: string; gender: '男' | '女'; base: number }[] = [
  { name: '林晓雯', id: '2024001', gender: '女', base: 88 },
  { name: '陈浩然', id: '2024002', gender: '男', base: 76 },
  { name: '王子涵', id: '2024003', gender: '女', base: 91 },
  { name: '赵天宇', id: '2024004', gender: '男', base: 62 },
  { name: '李思颖', id: '2024005', gender: '女', base: 83 },
  { name: '周子墨', id: '2024006', gender: '男', base: 71 },
  { name: '吴雨桐', id: '2024007', gender: '女', base: 85 },
  { name: '郑凯文', id: '2024008', gender: '男', base: 58 },
  { name: '孙佳怡', id: '2024009', gender: '女', base: 79 },
  { name: '钱志远', id: '2024010', gender: '男', base: 74 },
  { name: '许文静', id: '2024011', gender: '女', base: 87 },
  { name: '何俊杰', id: '2024012', gender: '男', base: 66 },
  { name: '冯浩宇', id: '2024013', gender: '男', base: 80 },
  { name: '褚欣怡', id: '2024014', gender: '女', base: 72 },
  { name: '卫子轩', id: '2024015', gender: '男', base: 65 },
  { name: '蒋雨泽', id: '2024016', gender: '男', base: 84 },
  { name: '沈诗涵', id: '2024017', gender: '女', base: 90 },
  { name: '韩明轩', id: '2024018', gender: '男', base: 69 },
  { name: '杨若曦', id: '2024019', gender: '女', base: 77 },
  { name: '朱天佑', id: '2024020', gender: '男', base: 81 },
  { name: '秦语嫣', id: '2024021', gender: '女', base: 86 },
  { name: '尤浩然', id: '2024022', gender: '男', base: 61 },
  { name: '曹雅静', id: '2024023', gender: '女', base: 74 },
  { name: '严子豪', id: '2024024', gender: '男', base: 68 },
  { name: '华梦琪', id: '2024025', gender: '女', base: 82 },
  { name: '金志强', id: '2024026', gender: '男', base: 70 },
];

const CASE_POOL = [
  { id: '01', title: '儿童腺样体肥大的影像学评估', module: '头颈与神经', archetype: '检查路径型' },
  { id: '03', title: '支气管金属异物急诊处理', module: '胸部与循环', archetype: '急诊处置型' },
  { id: '04', title: '骨龄检测标准化流程', module: '骨肌与软组织', archetype: '标准采集型' },
  { id: '12', title: '颅脑 CT 灌注扫描方案', module: '头颈与神经', archetype: '扫描协议型' },
  { id: '18', title: '肺结节随访 CT 方案', module: '胸部与循环', archetype: '检查路径型' },
  { id: '25', title: '肝脏多期增强扫描', module: '腹部与消化', archetype: '扫描协议型' },
  { id: '31', title: '泌尿系结石 CT 检查', module: '泌尿生殖与妇产', archetype: '标准采集型' },
  { id: '38', title: '膝关节 MRI 多序列选择', module: '骨肌与软组织', archetype: '图像质控型' },
  { id: '44', title: '冠状动脉 CTA 检查', module: '胸部与循环', archetype: '扫描协议型' },
  { id: '51', title: '肺部感染 CT 检查方案优化', module: '胸部与循环', archetype: '扫描协议型' },
  { id: '55', title: '腹部外伤急诊 CT', module: '腹部与消化', archetype: '急诊处置型' },
  { id: '58', title: '脊柱退行性变 MRI 方案', module: '骨肌与软组织', archetype: '检查路径型' },
];

const HOURS_AGO = ['30 分钟前', '1 小时前', '2 小时前', '3 小时前', '5 小时前', '8 小时前', '昨天 16:30', '昨天 14:20', '2 天前', '3 天前'];

export const mockStudents: MockStudent[] = STUDENT_DEFS.map((def, i) => {
  const seed = `stu-${def.id}`;
  const completed = Math.round(4 + rand(seed, 0) * 6);
  const attempts = Math.round(completed * (1.1 + rand(seed, 1) * 0.5));
  const avgScore = genScore(seed, 2, def.base, 10);
  const passRate = Math.min(100, Math.round(avgScore * 1.1 + rand(seed, 3) * 10));

  const competencyScores = COMPETENCIES.map((name, ci) => ({
    name,
    score: genScore(seed, 10 + ci, avgScore, 18),
  }));

  const sorted = [...competencyScores].sort((a, b) => a.score - b.score);
  const weakAreas = sorted.slice(0, 2).map((c) => c.name);
  const strongAreas = sorted.slice(-2).map((c) => c.name);

  const trend = rand(seed, 20) > 0.6 ? 'up' : rand(seed, 21) > 0.5 ? 'down' : 'stable';

  return {
    name: def.name,
    id: def.id,
    group: i < 13 ? '影像 2401' : '影像 2402',
    gender: def.gender,
    totalScore: avgScore * completed,
    completedCases: completed,
    totalAttempts: attempts,
    avgScore,
    passRate,
    lastActive: HOURS_AGO[Math.floor(rand(seed, 30) * HOURS_AGO.length)],
    trend,
    competencyScores,
    weakAreas,
    strongAreas,
  };
});

/* ---------- 提交记录 ---------- */

export const mockSubmissions: MockSubmission[] = [];
let subId = 2401;

mockStudents.forEach((student) => {
  const seed = `sub-${student.id}`;
  const numSubs = Math.min(student.completedCases, Math.round(3 + rand(seed, 0) * 5));
  const assignedCases = [...CASE_POOL].sort(() => rand(seed, 1) - 0.5).slice(0, numSubs);

  assignedCases.forEach((c, ci) => {
    const score = genScore(seed, 10 + ci, student.avgScore, 16);
    const safetyPassed = rand(seed, 20 + ci) > 0.15;
    const passed = safetyPassed && score >= 70;
    const hasRisk = rand(seed, 30 + ci) > 0.7;
    const state = passed
      ? (rand(seed, 40 + ci) > 0.4 ? '已复核' : 'AI 初评完成')
      : hasRisk
        ? '需退回重做'
        : '待复核';

    mockSubmissions.push({
      id: `SUB-${subId++}`,
      student: student.name,
      studentId: student.id,
      caseId: c.id,
      caseTitle: c.title,
      module: c.module,
      score,
      safetyPassed,
      passed,
      state,
      risk: hasRisk,
      submittedAt: HOURS_AGO[Math.floor(rand(seed, 50 + ci) * HOURS_AGO.length)],
      attempts: Math.max(1, Math.round(rand(seed, 60 + ci) * 2) + 1),
      duration: `${Math.round(12 + rand(seed, 70 + ci) * 20)} 分钟`,
      feedback: passed
        ? '方案结构完整，操作规范。'
        : hasRisk
          ? '安全核验不完整，需重新训练。'
          : '部分环节证据不充分，建议完善。',
    });
  });
});

mockSubmissions.sort((a, b) => {
  const aIdx = HOURS_AGO.indexOf(a.submittedAt);
  const bIdx = HOURS_AGO.indexOf(b.submittedAt);
  return aIdx - bIdx;
});

/* ---------- 案例统计 ---------- */

export const mockCaseStats: MockCaseStat[] = CASE_POOL.map((c, i) => {
  const seed = `case-${c.id}`;
  const students = mockStudents.filter((s) => rand(seed, s.id.charCodeAt(6)) > 0.3);
  const uniqueStudents = Math.max(4, students.length);
  const totalAttempts = Math.round(uniqueStudents * (1.2 + rand(seed, 0) * 0.6));
  const avgScore = genScore(seed, 1, 74, 14);
  const passRate = Math.min(100, Math.round(avgScore * 1.15 + rand(seed, 2) * 8));

  const compScores = COMPETENCIES.map((name, ci) => ({
    name,
    score: genScore(seed, 10 + ci, avgScore, 12),
  }));
  const sorted = [...compScores].sort((a, b) => a.score - b.score);

  return {
    caseId: c.id,
    caseTitle: c.title,
    module: c.module,
    chapter: `第${Math.ceil(parseInt(c.id) / 9)}章`,
    archetype: c.archetype,
    totalAttempts,
    uniqueStudents,
    avgScore,
    passRate,
    avgDuration: `${Math.round(15 + rand(seed, 20) * 12)} 分钟`,
    completionRate: Math.round(70 + rand(seed, 21) * 25),
    weakestCompetency: sorted[0].name,
    strongestCompetency: sorted[sorted.length - 1].name,
  };
});

/* ---------- 汇总统计 ---------- */

export const mockOverview = {
  totalStudents: mockStudents.length,
  activeToday: Math.round(mockStudents.length * 0.75),
  totalAttempts: mockStudents.reduce((s, st) => s + st.totalAttempts, 0),
  totalCompleted: mockStudents.reduce((s, st) => s + st.completedCases, 0),
  avgScore: Math.round(mockStudents.reduce((s, st) => s + st.avgScore, 0) / mockStudents.length),
  passRate: Math.round(mockStudents.reduce((s, st) => s + st.passRate, 0) / mockStudents.length),
  pendingReview: mockSubmissions.filter((s) => s.state === '待复核' || s.state === 'AI 初评完成').length,
  riskCount: mockSubmissions.filter((s) => s.risk).length,
  excellentCount: mockStudents.filter((s) => s.avgScore >= 85).length,
  failCount: mockStudents.filter((s) => s.avgScore < 70).length,
};
