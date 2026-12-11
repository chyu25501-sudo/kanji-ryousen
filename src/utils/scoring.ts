import type { ExamTemplate } from '@/types/examTemplate';
import type { GradeResult } from '@/types/grading';
import { createQuestionId } from '@/utils/examTemplate';

export interface ScoreFraction {
  earned: number;
  max: number;
}

export interface SubSectionScore extends ScoreFraction {
  subSectionId: string;
  label?: string;
}

export interface MajorSectionScore extends ScoreFraction {
  majorSectionId: string;
  label: string;
  subSections: SubSectionScore[];
}

export interface ExamScoreSummary {
  total: ScoreFraction;
  majorSections: MajorSectionScore[];
  byMajorSectionId: Record<string, MajorSectionScore>;
  bySubSectionId: Record<string, SubSectionScore>;
}

export function formatScoreFraction(score: ScoreFraction): string {
  return `${score.earned}/${score.max}`;
}

export function calculateExamScores(
  template: ExamTemplate,
  gradesByQuestion: Readonly<Record<string, GradeResult>>,
): ExamScoreSummary {
  let totalEarned = 0;
  let totalMax = 0;

  const majorSections: MajorSectionScore[] = [];
  const byMajorSectionId: Record<string, MajorSectionScore> = {};
  const bySubSectionId: Record<string, SubSectionScore> = {};

  for (const majorSection of template.majorSections) {
    let majorEarned = 0;
    let majorMax = 0;
    const subSectionScores: SubSectionScore[] = [];

    for (const subSection of majorSection.subSections) {
      let subEarned = 0;
      const subMax = subSection.questionCount * subSection.pointsPerQuestion;

      for (let i = 0; i < subSection.questionCount; i += 1) {
        const questionId = createQuestionId(subSection.id, i);
        if (gradesByQuestion[questionId] === 'correct') {
          subEarned += subSection.pointsPerQuestion;
        }
      }

      const subScore: SubSectionScore = {
        subSectionId: subSection.id,
        ...(subSection.label !== undefined ? { label: subSection.label } : {}),
        earned: subEarned,
        max: subMax,
      };

      subSectionScores.push(subScore);
      bySubSectionId[subSection.id] = subScore;
      majorEarned += subEarned;
      majorMax += subMax;
    }

    const majorScore: MajorSectionScore = {
      majorSectionId: majorSection.id,
      label: majorSection.label,
      earned: majorEarned,
      max: majorMax,
      subSections: subSectionScores,
    };

    majorSections.push(majorScore);
    byMajorSectionId[majorSection.id] = majorScore;
    totalEarned += majorEarned;
    totalMax += majorMax;
  }

  return {
    total: { earned: totalEarned, max: totalMax },
    majorSections,
    byMajorSectionId,
    bySubSectionId,
  };
}
