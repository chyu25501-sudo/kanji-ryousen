import type { StateStorage } from 'zustand/middleware';
import {
  EXAM_TEMPLATE_SCHEMA_VERSION,
  type CustomTemplatesStoragePayload,
  type ExamTemplate,
} from '@/types/examTemplate';
import { validateExamTemplate } from '@/utils/examTemplateValidation';
import { createSafeLocalStorage } from '@/utils/safeStorage';
import { BUILT_IN_TEMPLATES } from './builtInTemplates';

export const CUSTOM_TEMPLATES_STORAGE_KEY = 'kanji-ryousen-custom-templates';

export type CustomTemplateInput = Omit<ExamTemplate, 'version' | 'isBuiltIn'>;

export type SaveCustomTemplateResult =
  | { ok: true; template: ExamTemplate }
  | { ok: false; errors: string[] };

export interface ExamTemplateRepository {
  listTemplates: () => ExamTemplate[];
  listBuiltInTemplates: () => ExamTemplate[];
  listCustomTemplates: () => ExamTemplate[];
  getTemplateById: (id: string) => ExamTemplate | undefined;
  saveCustomTemplate: (input: CustomTemplateInput) => SaveCustomTemplateResult;
  deleteCustomTemplate: (id: string) => boolean;
}

function cloneTemplate(template: ExamTemplate): ExamTemplate {
  return {
    ...template,
    majorSections: template.majorSections.map((major) => ({
      ...major,
      subSections: major.subSections.map((sub) => ({ ...sub })),
    })),
  };
}

function parseCustomTemplatesPayload(raw: string | null): ExamTemplate[] {
  if (!raw) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('version' in parsed) ||
    !('templates' in parsed)
  ) {
    return [];
  }

  const payload = parsed as { version: unknown; templates: unknown };
  if (
    payload.version !== EXAM_TEMPLATE_SCHEMA_VERSION ||
    !Array.isArray(payload.templates)
  ) {
    return [];
  }

  const builtInIds = new Set(BUILT_IN_TEMPLATES.map((template) => template.id));
  const validTemplates: ExamTemplate[] = [];
  const seenIds = new Set<string>();

  for (const candidate of payload.templates) {
    const result = validateExamTemplate(candidate);
    if (
      result.ok &&
      !result.template.isBuiltIn &&
      !builtInIds.has(result.template.id) &&
      !seenIds.has(result.template.id)
    ) {
      seenIds.add(result.template.id);
      validTemplates.push(result.template);
    }
  }

  return validTemplates;
}

export function createExamTemplateRepository(
  storage?: StateStorage,
): ExamTemplateRepository {
  let quotaExceeded = false;
  const resolvedStorage =
    storage ??
    createSafeLocalStorage(() => {
      quotaExceeded = true;
    });

  const builtInIdSet = new Set(BUILT_IN_TEMPLATES.map((t) => t.id));

  const readCustomTemplates = (): ExamTemplate[] => {
    const raw = resolvedStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    return typeof raw === 'string' ? parseCustomTemplatesPayload(raw) : [];
  };

  const writeCustomTemplates = (templates: ExamTemplate[]): boolean => {
    quotaExceeded = false;
    const payload: CustomTemplatesStoragePayload = {
      version: EXAM_TEMPLATE_SCHEMA_VERSION,
      templates,
    };
    resolvedStorage.setItem(
      CUSTOM_TEMPLATES_STORAGE_KEY,
      JSON.stringify(payload),
    );
    return !quotaExceeded;
  };

  return {
    listBuiltInTemplates: () => BUILT_IN_TEMPLATES.map(cloneTemplate),

    listCustomTemplates: () => readCustomTemplates().map(cloneTemplate),

    listTemplates: () => [
      ...BUILT_IN_TEMPLATES.map(cloneTemplate),
      ...readCustomTemplates().map(cloneTemplate),
    ],

    getTemplateById: (id: string) => {
      const builtIn = BUILT_IN_TEMPLATES.find((template) => template.id === id);
      if (builtIn) {
        return cloneTemplate(builtIn);
      }

      const custom = readCustomTemplates().find(
        (template) => template.id === id,
      );
      return custom ? cloneTemplate(custom) : undefined;
    },

    saveCustomTemplate: (input: CustomTemplateInput) => {
      if (builtInIdSet.has(input.id.trim())) {
        return {
          ok: false,
          errors: ['組み込みテンプレートと同じIDは使用できません。'],
        };
      }

      const now = new Date().toISOString();
      const existingCustom = readCustomTemplates();
      const existingIndex = existingCustom.findIndex(
        (template) => template.id === input.id.trim(),
      );
      const existingTemplate =
        existingIndex >= 0 ? existingCustom[existingIndex] : undefined;

      const candidate: ExamTemplate = {
        ...input,
        version: EXAM_TEMPLATE_SCHEMA_VERSION,
        isBuiltIn: false,
        createdAt: existingTemplate?.createdAt ?? input.createdAt ?? now,
        updatedAt: now,
      };

      const validation = validateExamTemplate(candidate);
      if (!validation.ok) {
        return validation;
      }

      const nextTemplates =
        existingIndex >= 0
          ? existingCustom.map((template, index) =>
              index === existingIndex ? validation.template : template,
            )
          : [...existingCustom, validation.template];

      const saved = writeCustomTemplates(nextTemplates);
      if (!saved) {
        return {
          ok: false,
          errors: [
            'ブラウザの保存容量が上限に達したため、テンプレートを保存できませんでした。',
          ],
        };
      }

      return {
        ok: true,
        template: cloneTemplate(validation.template),
      };
    },

    deleteCustomTemplate: (id: string) => {
      if (builtInIdSet.has(id)) {
        return false;
      }

      const existingCustom = readCustomTemplates();
      const nextTemplates = existingCustom.filter(
        (template) => template.id !== id,
      );

      if (nextTemplates.length === existingCustom.length) {
        return false;
      }

      writeCustomTemplates(nextTemplates);
      return true;
    },
  };
}

export const examTemplateRepository = createExamTemplateRepository();
