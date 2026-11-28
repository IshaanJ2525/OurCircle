import { CircleType, ExpenseCategory } from '../types/family';

export interface CircleConfig {
  type: CircleType;
  isSolo: boolean;
  label: string;
  workspaceNoun: string;
  presenceTitle: string;
  whereaboutsPresets: string[];
  chatNavLabel: string;
  chatTitleSuffix: string;
  chatSubtitle: string;
  chatPlaceholder: string;
  listsNavTitle: string;
  tasksTabLabel: string;
  taskSingular: string;
  taskPlural: string;
  taskInputPlaceholder: string;
  emptyTasksText: string;
  emptyAllListsText: string;
  financeTitle: string;
  financeSubtitle: string;
  spendLabel: string;
  logExpenseTitle: string;
  emptyExpensesText: string;
  emptyCardsHint: string;
  annualEventLabel: string;
  membersTitle: string;
  quickCommandPlaceholder: string;
  searchPlaceholder: string;
  emptySearchText: string;
}

export function getCircleConfig(circleType?: CircleType): CircleConfig {
  const type: CircleType = circleType || 'family';

  if (type === 'solo') {
    return {
      type: 'solo',
      isSolo: true,
      label: 'Solo',
      workspaceNoun: 'Personal',
      presenceTitle: 'Your Status',
      whereaboutsPresets: ['Focused', 'At Home', 'Out & About', 'Running Errands', 'At Gym'],
      chatNavLabel: 'Notes',
      chatTitleSuffix: 'Notes',
      chatSubtitle: 'Private thoughts, check-ins & reminders',
      chatPlaceholder: 'Write a quick note or reminder...',
      listsNavTitle: 'Errands & Tasks',
      tasksTabLabel: 'Tasks',
      taskSingular: 'task',
      taskPlural: 'tasks',
      taskInputPlaceholder: 'Add a personal task or reminder',
      emptyTasksText: 'No pending tasks.',
      emptyAllListsText: 'All errands and tasks are caught up.',
      financeTitle: 'Cards & Budget',
      financeSubtitle: 'Limits, due dates & personal spend',
      spendLabel: 'Personal spend',
      logExpenseTitle: 'Log Expense',
      emptyExpensesText: 'No personal expenses recorded yet.',
      emptyCardsHint: 'Tap Card above to track your limits and due dates.',
      annualEventLabel: 'Repeat yearly (birthday / milestone)',
      membersTitle: 'Profile',
      quickCommandPlaceholder: 'Quick add ("buy milk", "@Focused", or note)',
      searchPlaceholder: 'Search dates, groceries, tasks, cards...',
      emptySearchText: 'No matching items in your space.',
    };
  }

  if (type === 'friends') {
    return {
      type: 'friends',
      isSolo: false,
      label: 'Friends',
      workspaceNoun: 'Circle',
      presenceTitle: 'Circle Now',
      whereaboutsPresets: ['Free Tonight', 'Out to Dinner', 'On My Way', 'At Work', 'At Home'],
      chatNavLabel: 'Chat',
      chatTitleSuffix: 'Chat',
      chatSubtitle: 'Hangouts, arrival ETAs & group updates',
      chatPlaceholder: 'Message your circle...',
      listsNavTitle: 'Errands & To-Dos',
      tasksTabLabel: 'To-Dos',
      taskSingular: 'to-do',
      taskPlural: 'to-dos',
      taskInputPlaceholder: 'Assign to-do or reminder',
      emptyTasksText: 'No pending to-dos.',
      emptyAllListsText: 'All errands and to-dos are caught up.',
      financeTitle: 'Cards & Splits',
      financeSubtitle: 'Limits, due dates & group expenses',
      spendLabel: 'Group spend',
      logExpenseTitle: 'Log Group Expense',
      emptyExpensesText: 'No group expenses recorded yet.',
      emptyCardsHint: 'Tap Card above to add shared limits and due dates.',
      annualEventLabel: 'Annual birthday or tradition',
      membersTitle: 'Friends',
      quickCommandPlaceholder: 'Quick post ("buy ice", "@On My Way", or chat)',
      searchPlaceholder: 'Search plans, lists, to-dos, cards...',
      emptySearchText: 'No matching items in your circle.',
    };
  }

  return {
    type: 'family',
    isSolo: false,
    label: 'Family',
    workspaceNoun: 'Household',
    presenceTitle: 'Household Now',
    whereaboutsPresets: ['At Home', 'At Work', 'Out to Dinner', 'Running Errands', 'Commuting'],
    chatNavLabel: 'Chat',
    chatTitleSuffix: 'Chat',
    chatSubtitle: 'Messages, arrival updates & reminders',
    chatPlaceholder: 'Message family...',
    listsNavTitle: 'Errands & Chores',
    tasksTabLabel: 'Chores',
    taskSingular: 'chore',
    taskPlural: 'chores',
    taskInputPlaceholder: 'Assign chore or reminder',
    emptyTasksText: 'No pending chores.',
    emptyAllListsText: 'All groceries and chores are caught up.',
    financeTitle: 'Cards & Spend',
    financeSubtitle: 'Limits, due dates & shared expenses',
    spendLabel: 'Shared spend',
    logExpenseTitle: 'Log Family Expense',
    emptyExpensesText: 'No shared expenses recorded yet.',
    emptyCardsHint: 'Tap Card above to add household limits and due dates.',
    annualEventLabel: 'Annual family birthday',
    membersTitle: 'Members',
    quickCommandPlaceholder: 'Quick post ("buy milk", "@Out to dinner", or chat)',
    searchPlaceholder: 'Search dates, groceries, chores, cards...',
    emptySearchText: 'No matching items in your household.',
  };
}

export function formatExpenseCategoryLabel(category: ExpenseCategory, circleType?: CircleType): string {
  if (category !== 'Family') return category;
  if (circleType === 'solo') return 'Personal';
  if (circleType === 'friends') return 'Circle';
  return 'Family';
}
