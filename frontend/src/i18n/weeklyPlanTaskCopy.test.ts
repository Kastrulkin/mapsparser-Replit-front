import { expect, it } from 'vitest';
import { localizeWeeklyTask } from './weeklyPlanTaskCopy';
import { weeklyPlanCopy } from './weeklyPlanCopy';
import type { Language } from './LanguageContext.logic';

it('localizes legacy plan tasks on read, with their recorded currency and deadline', () => {
  const task = {
    title: 'Увеличить выручку на 10%',
    description: 'Текущая выручка: 50000₽. Цель: +5000₽ за месяц',
    expected_effect: '+5000₽ к выручке',
    deadline: 'Пт',
  };
  const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];
  expect(languages).toHaveLength(Object.keys(weeklyPlanCopy).length);
  for (const language of languages) {
    const result = localizeWeeklyTask(task, language);
    expect(result.title).not.toContain('{percent}');
    expect(result.description).not.toContain('{revenue}');
    expect(result.expected_effect).not.toContain('{increase}');
    expect(result.deadline).not.toBe('Пт');
  }
  expect(localizeWeeklyTask(task, 'en')).toEqual({
    title: 'Increase revenue by 10%',
    description: 'Current revenue is RUB 50,000. Aim to add RUB 5,000 this month.',
    expected_effect: 'Increase revenue by RUB 5,000',
    deadline: 'Friday',
  });
  expect(task.deadline).toBe('Пт');
});

it('keeps the CRM name and leaves tasks outside the default catalog untouched', () => {
  const task = {
    title: 'Настроить систему напоминаний для постоянных клиентов',
    description: 'Использовать CRM (YCLIENTS) для автоматических напоминаний',
    expected_effect: '+10% к повторным визитам',
    deadline: 'Пт',
  };
  expect(localizeWeeklyTask(task, 'fr').description).toContain('YCLIENTS');
  const custom = { ...task, title: 'Close the register' };
  expect(localizeWeeklyTask(custom, 'fr')).toEqual(custom);
});
