// 案例影像资源映射：caseId → 影像列表（左右并排展示）
// 新增影像时在 public/assets/ 放入图片文件并在此处登记
export interface CaseImage {
  src: string;
  label: string;
}

export const caseImages: Record<string, CaseImage[]> = {
  '51': [
    { src: '/assets/case-51-ct-left.png', label: 'CT 肺窗（上叶层面）' },
    { src: '/assets/case-51-ct-right.png', label: 'CT 肺窗（中叶层面）' },
  ],
};
