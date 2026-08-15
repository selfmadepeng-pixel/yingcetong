import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'content', 'cases.md');
const outputPath = path.join(root, 'src', 'data', 'cases.generated.json');

const moduleMap = [
  { name: '头颈与神经', chapters: [{ name: '头颈口腔', ids: [6, 2, 5] }, { name: '颅脑神经', ids: [56, 58, 59, 55, 54, 57, 60, 61] }] },
  { name: '胸部与循环', chapters: [{ name: '呼吸胸部', ids: [51, 53, 52, 50, 3] }, { name: '心脏大血管', ids: [43, 41, 44, 42, 49, 48, 45, 46, 47] }] },
  { name: '腹部与消化', chapters: [{ name: '消化道', ids: [25, 28, 27, 23, 24, 22, 26, 29] }, { name: '肝胆胰', ids: [37, 32, 36, 35, 38, 34, 39, 40, 33] }] },
  { name: '泌尿生殖与妇产', chapters: [{ name: '泌尿男性', ids: [30, 10, 13, 11, 12, 31, 9] }, { name: '妇产乳腺', ids: [14, 15, 17, 7, 8] }] },
  { name: '骨肌与软组织', chapters: [{ name: '基础骨肌', ids: [4, 20, 18] }, { name: '创伤肿瘤', ids: [21, 16, 19] }] },
  { name: '综合挑战', chapters: [{ name: '综合临床决策', ids: [62, 63] }] },
];

function field(block, label) {
  return block.match(new RegExp(`- \\*\\*${label}\\*\\*：([^\\n]+)`))?.[1]?.trim() ?? '';
}

const source = await readFile(sourcePath, 'utf8');
const headings = [...source.matchAll(/^### (\d{2}) (.+)$/gm)];
const cases = headings.map((heading, index) => {
  const id = Number(heading[1]);
  const block = source.slice(heading.index, headings[index + 1]?.index ?? source.length);
  const location = moduleMap.flatMap((module) => module.chapters.map((chapter) => ({ module, chapter })))
    .find(({ chapter }) => chapter.ids.includes(id));
  const rubrics = [...block.matchAll(/^\| ([^|]+) \| (\d+) \| ([^|]+) \|$/gm)]
    .filter((match) => match[1].trim() !== '评分维度')
    .map((match) => ({ name: match[1].trim(), points: Number(match[2]), description: match[3].trim() }));
  return {
    id: heading[1],
    title: heading[2].trim(),
    requirement: field(block, '任务要求'),
    knowledgeBase: field(block, '知识库'),
    knowledgePoints: field(block, '知识点').split('、').filter(Boolean),
    studentRole: field(block, '学生角色'),
    agentRole: field(block, '智能体角色'),
    agentRules: field(block, '智能体对话要求'),
    opening: field(block, '对话开场白'),
    module: id === 1 ? '序章' : (location?.module.name ?? '未分类'),
    chapter: id === 1 ? '能力诊断' : (location?.chapter.name ?? '未分类'),
    order: id === 1 ? 0 : (location?.chapter.ids.indexOf(id) ?? 0),
    rubrics,
  };
});

if (cases.length !== 63) throw new Error(`Expected 63 cases, received ${cases.length}`);
if (cases.some((item) => item.id !== '01' && item.module === '未分类')) throw new Error('Unclassified case detected');

await writeFile(outputPath, `${JSON.stringify(cases, null, 2)}\n`, 'utf8');
console.log(`Imported ${cases.length} cases to ${path.relative(root, outputPath)}`);
