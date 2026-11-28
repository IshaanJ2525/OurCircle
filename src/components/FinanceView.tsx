import React, { useMemo, useState } from 'react';
import * as d3 from 'd3';
import {
  CheckCircle2,
  CreditCard as CardIcon,
  PauseCircle,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react';
import {
  CardUseStatus,
  CircleType,
  CreditCard,
  ExpenseCategory,
  FamilyExpense,
  FamilyMember,
} from '../types/family';
import {
  addCreditCard,
  addFamilyExpense,
  deleteCreditCard,
  deleteFamilyExpense,
  recordCardPayment,
  toggleCardUseStatus,
} from '../lib/familyService';
import { formatExpenseCategoryLabel, getCircleConfig } from '../lib/circleConfig';
import { formatCurrency, formatShortDate, todayISO } from '../lib/utils';

interface FinanceViewProps {
  familyId: string;
  circleType?: CircleType;
  currentMember: FamilyMember | undefined;
  cards: CreditCard[];
  expenses: FamilyExpense[];
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Groceries',
  'Dining',
  'Utilities',
  'Transport',
  'Shopping',
  'Health',
  'Family',
];

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Groceries: '#0066CC',
  Dining: '#0D9488',
  Utilities: '#0284C7',
  Transport: '#2563EB',
  Shopping: '#14B8A6',
  Health: '#38BDF8',
  Family: '#6E6E73',
};

interface CategorySpendRow {
  category: ExpenseCategory;
  amount: number;
  count: number;
  pct: number;
  color: string;
}

export const FinanceView: React.FC<FinanceViewProps> = ({
  familyId,
  circleType,
  currentMember,
  cards,
  expenses,
}) => {
  const cfg = getCircleConfig(circleType);
  const [showCardForm, setShowCardForm] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingPaymentCard, setEditingPaymentCard] = useState<CreditCard | null>(null);
  const [chartWindow, setChartWindow] = useState<'month' | 'all'>('month');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);

  const [nickname, setNickname] = useState('');
  const [issuer, setIssuer] = useState('');
  const [last4, setLast4] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [currentBalance, setCurrentBalance] = useState('');
  const [dueAmount, setDueAmount] = useState('');
  const [dueDate, setDueDate] = useState(todayISO());
  const [useStatus, setUseStatus] = useState<CardUseStatus>('use_now');
  const [guidanceNote, setGuidanceNote] = useState('');

  const [adjBalance, setAdjBalance] = useState('');
  const [adjDueAmount, setAdjDueAmount] = useState('');
  const [adjDueDate, setAdjDueDate] = useState('');

  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Groceries');
  const [expCardId, setExpCardId] = useState('');
  const [expDate, setExpDate] = useState(todayISO());

  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [saving, setSaving] = useState(false);

  const monthPrefix = todayISO().slice(0, 7);
  const monthLabel = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const totals = useMemo(() => {
    const limit = cards.reduce((s, c) => s + c.creditLimit, 0);
    const balance = cards.reduce((s, c) => s + c.currentBalance, 0);
    const available = Math.max(0, limit - balance);
    const due = cards.reduce((s, c) => s + c.dueAmount, 0);
    const monthSpend = expenses
      .filter((e) => e.date.startsWith(monthPrefix))
      .reduce((s, e) => s + e.amount, 0);
    return { limit, balance, available, due, monthSpend };
  }, [cards, expenses, monthPrefix]);

  const expenditureBreakdown = useMemo(() => {
    const scoped =
      chartWindow === 'month'
        ? expenses.filter((e) => e.date.startsWith(monthPrefix))
        : expenses;

    const map = new Map<ExpenseCategory, { amount: number; count: number }>();
    scoped.forEach((exp) => {
      const prev = map.get(exp.category) || { amount: 0, count: 0 };
      map.set(exp.category, {
        amount: prev.amount + exp.amount,
        count: prev.count + 1,
      });
    });

    const total = Array.from(map.values()).reduce((s, v) => s + v.amount, 0);
    const rows: CategorySpendRow[] = Array.from(map.entries())
      .map(([category, val]) => ({
        category,
        amount: val.amount,
        count: val.count,
        pct: total > 0 ? Math.round((val.amount / total) * 100) : 0,
        color: CATEGORY_COLORS[category] || '#0066CC',
      }))
      .sort((a, b) => b.amount - a.amount);

    const pieGen = d3
      .pie<CategorySpendRow>()
      .value((d) => d.amount)
      .sort(null)
      .padAngle(0.035);

    const arcGen = d3
      .arc<d3.PieArcDatum<CategorySpendRow>>()
      .innerRadius(54)
      .outerRadius(80)
      .cornerRadius(6);

    const activeArcGen = d3
      .arc<d3.PieArcDatum<CategorySpendRow>>()
      .innerRadius(52)
      .outerRadius(84)
      .cornerRadius(6);

    const arcs = pieGen(rows).map((slice) => ({
      data: slice.data,
      path:
        selectedCategory === slice.data.category
          ? activeArcGen(slice) || ''
          : arcGen(slice) || '',
    }));

    return { rows, arcs, total };
  }, [expenses, chartWindow, monthPrefix, selectedCategory]);

  const activeSlice = useMemo(
    () =>
      expenditureBreakdown.rows.find((r) => r.category === selectedCategory) || null,
    [expenditureBreakdown.rows, selectedCategory]
  );

  const filteredExpenses = useMemo(() => {
    if (categoryFilter === 'All') return expenses;
    return expenses.filter((e) => e.category === categoryFilter);
  }, [expenses, categoryFilter]);

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !nickname.trim()) return;
    setSaving(true);
    try {
      await addCreditCard({
        familyId,
        nickname,
        issuer: issuer || 'Card',
        last4: last4 || '0000',
        creditLimit: Number(creditLimit) || 0,
        currentBalance: Number(currentBalance) || 0,
        dueAmount: Number(dueAmount) || 0,
        dueDate,
        useStatus,
        guidanceNote,
        createdBy: currentMember.uid,
      });
      setNickname('');
      setIssuer('');
      setLast4('');
      setCreditLimit('');
      setCurrentBalance('');
      setDueAmount('');
      setGuidanceNote('');
      setShowCardForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaymentCard) return;
    setSaving(true);
    try {
      await recordCardPayment({
        familyId,
        cardId: editingPaymentCard.id,
        newBalance: Number(adjBalance) || 0,
        newDueAmount: Number(adjDueAmount) || 0,
        dueDate: adjDueDate || editingPaymentCard.dueDate,
      });
      setEditingPaymentCard(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !expTitle.trim() || !(Number(expAmount) > 0)) return;
    const chosenCard = cards.find((c) => c.id === expCardId);
    setSaving(true);
    try {
      await addFamilyExpense({
        familyId,
        title: expTitle,
        amount: Number(expAmount),
        category: expCategory,
        cardId: chosenCard ? chosenCard.id : '',
        cardLabel: chosenCard
          ? `${chosenCard.nickname} ····${chosenCard.last4}`
          : 'Cash / Debit',
        date: expDate,
        paidBy: currentMember.uid,
        paidByName: currentMember.displayName,
      });
      setExpTitle('');
      setExpAmount('');
      setShowExpenseForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {cfg.financeTitle}
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
            {cfg.financeSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowCardForm((v) => !v);
              setShowExpenseForm(false);
            }}
            className="min-h-[42px] px-3 squircle-control liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-semibold flex items-center gap-1.5 tap-feedback cursor-pointer"
          >
            <CardIcon className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
            <span>Card</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const firstActive = cards.find((c) => c.useStatus === 'use_now');
              setExpCardId(firstActive?.id || '');
              setShowExpenseForm((v) => !v);
              setShowCardForm(false);
            }}
            className="min-h-[42px] px-3.5 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center gap-1.5 tap-feedback cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Expense</span>
          </button>
        </div>
      </div>

      {/* 2x2 Mobile KPI Bento Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bento-card squircle-tile p-4">
          <p className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF]">
            Available Credit
          </p>
          <p className="font-mono text-xl font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1 tabular-nums">
            {formatCurrency(totals.available)}
          </p>
          <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 font-mono tabular-nums">
            of {formatCurrency(totals.limit)}
          </p>
        </div>
        <div className="bento-card squircle-tile p-4">
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">This Month</p>
          <p className="font-mono text-xl font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1 tabular-nums">
            {formatCurrency(totals.monthSpend)}
          </p>
          <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">{cfg.spendLabel}</p>
        </div>
        <div className="bento-card squircle-tile p-4">
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
            Card Balances
          </p>
          <p className="font-mono text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1 tabular-nums">
            {formatCurrency(totals.balance)}
          </p>
        </div>
        <div className="bento-card squircle-tile p-4">
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">Payment Due</p>
          <p className="font-mono text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7] mt-1 tabular-nums">
            {formatCurrency(totals.due)}
          </p>
        </div>
      </div>

      {/* Add Card Form */}
      {showCardForm && (
        <form onSubmit={handleAddCard} className="bento-card squircle-card p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Add Credit Card
            </h2>
            <button
              type="button"
              onClick={() => setShowCardForm(false)}
              className="text-xs text-[#6E6E73] dark:text-[#98989D] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
            Only non-sensitive details (nickname, last 4 digits, limit, balance, due date).
          </p>

          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Card Name (e.g. Chase Sapphire)"
            maxLength={80}
            required
            className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              placeholder="Issuer (Chase)"
              maxLength={60}
              required
              className="min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
            />
            <input
              type="text"
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Last 4 digits"
              maxLength={4}
              pattern="[0-9]{4}"
              required
              className="min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-[#6E6E73] dark:text-[#98989D] mb-1">
                Credit Limit ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 py-2 squircle-control input-surface text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6E6E73] dark:text-[#98989D] mb-1">
                Balance ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 py-2 squircle-control input-surface text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6E6E73] dark:text-[#98989D] mb-1">
                Due Amount ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={dueAmount}
                onChange={(e) => setDueAmount(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 py-2 squircle-control input-surface text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#6E6E73] dark:text-[#98989D] mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 liquid-glass-subtle squircle-control">
            <button
              type="button"
              onClick={() => setUseStatus('use_now')}
              className={`min-h-[40px] squircle-icon text-xs font-semibold cursor-pointer ${
                useStatus === 'use_now'
                  ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Use Now
            </button>
            <button
              type="button"
              onClick={() => setUseStatus('hold')}
              className={`min-h-[40px] squircle-icon text-xs font-semibold cursor-pointer ${
                useStatus === 'hold'
                  ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Do Not Use
            </button>
          </div>

          <input
            type="text"
            value={guidanceNote}
            onChange={(e) => setGuidanceNote(e.target.value)}
            placeholder="Note (e.g. Use for groceries 5% back)"
            maxLength={160}
            className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-semibold tap-feedback cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Card'}
          </button>
        </form>
      )}

      {/* Log Expense Form */}
      {showExpenseForm && (
        <form onSubmit={handleAddExpense} className="bento-card squircle-card p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {cfg.logExpenseTitle}
            </h2>
            <button
              type="button"
              onClick={() => setShowExpenseForm(false)}
              className="text-xs text-[#6E6E73] dark:text-[#98989D] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <input
            type="text"
            value={expTitle}
            onChange={(e) => setExpTitle(e.target.value)}
            placeholder="Purchase (e.g. Trader Joe's)"
            maxLength={120}
            required
            className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              placeholder="Amount ($)"
              required
              className="min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm font-mono"
            />
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
              aria-label="Expense category"
              className="min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {formatExpenseCategoryLabel(c, circleType)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={expCardId}
              onChange={(e) => setExpCardId(e.target.value)}
              aria-label="Payment card"
              className="min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
            >
              <option value="">Cash / Debit</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nickname} ····{c.last4} {c.useStatus === 'hold' ? '(Hold)' : ''}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={expDate}
              onChange={(e) => setExpDate(e.target.value)}
              required
              className="min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
            />
          </div>

          {expCardId && cards.find((c) => c.id === expCardId)?.useStatus === 'hold' && (
            <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 squircle-control px-3 py-2">
              This card is marked &ldquo;Do Not Use&rdquo;. Recording will still add to its balance.
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-semibold tap-feedback cursor-pointer"
          >
            {saving ? 'Recording...' : 'Record Expense'}
          </button>
        </form>
      )}

      {/* D3 Monthly Expenditure Breakdown Chart */}
      <section className="bento-card squircle-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Spending Breakdown
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {chartWindow === 'month' ? monthLabel : 'All recorded expenses'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 liquid-glass-subtle squircle-control">
            <button
              type="button"
              onClick={() => {
                setChartWindow('month');
                setSelectedCategory(null);
              }}
              className={`min-h-[32px] px-2.5 squircle-mini text-xs font-medium cursor-pointer ${
                chartWindow === 'month'
                  ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => {
                setChartWindow('all');
                setSelectedCategory(null);
              }}
              className={`min-h-[32px] px-2.5 squircle-mini text-xs font-medium cursor-pointer ${
                chartWindow === 'all'
                  ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              All
            </button>
          </div>
        </div>

        {expenditureBreakdown.rows.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D] py-6 text-center">
            Log an expense to see category spending.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-[184px] h-[184px] flex items-center justify-center">
              <svg
                width="184"
                height="184"
                viewBox="-92 -92 184 184"
                role="img"
                aria-label="Monthly expenditure breakdown by category"
              >
                {expenditureBreakdown.arcs.map((slice) => {
                  const isDimmed =
                    selectedCategory !== null &&
                    selectedCategory !== slice.data.category;
                  return (
                    <path
                      key={slice.data.category}
                      d={slice.path}
                      fill={slice.data.color}
                      opacity={isDimmed ? 0.35 : 1}
                      onClick={() =>
                        setSelectedCategory((prev) =>
                          prev === slice.data.category ? null : slice.data.category
                        )
                      }
                      className="transition-opacity duration-150 cursor-pointer"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] truncate max-w-[96px]">
                  {activeSlice
                    ? formatExpenseCategoryLabel(activeSlice.category, circleType)
                    : 'Total'}
                </span>
                <span className="font-mono text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                  {formatCurrency(activeSlice ? activeSlice.amount : expenditureBreakdown.total)}
                </span>
                {activeSlice && (
                  <span className="text-[11px] font-mono text-[#0066CC] dark:text-[#0A84FF]">
                    {activeSlice.pct}% · {activeSlice.count}x
                  </span>
                )}
              </div>
            </div>

            <div className="w-full divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
              {expenditureBreakdown.rows.map((row) => {
                const isSelected = selectedCategory === row.category;
                return (
                  <button
                    key={row.category}
                    type="button"
                    onClick={() =>
                      setSelectedCategory((prev) =>
                        prev === row.category ? null : row.category
                      )
                    }
                    className={`w-full min-h-[40px] py-2 px-2 flex items-center justify-between gap-2 text-left squircle-mini transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0066CC]/10 dark:bg-[#0A84FF]/15'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 squircle-mini shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                        {formatExpenseCategoryLabel(row.category, circleType)}
                      </span>
                    </span>
                    <span className="flex items-center gap-2.5 font-mono text-xs tabular-nums shrink-0">
                      <span className="text-[#6E6E73] dark:text-[#98989D]">{row.pct}%</span>
                      <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {formatCurrency(row.amount)}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Credit Cards Stack */}
      <section className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          Credit Cards & Usage Status
        </h2>
        {cards.length === 0 ? (
          <div className="bento-card squircle-card p-6 text-center space-y-1.5">
            <CardIcon className="w-6 h-6 text-[#0066CC] dark:text-[#0A84FF] mx-auto" />
            <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              No credit cards added
            </p>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
              {cfg.emptyCardsHint}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cards.map((card) => {
              const available = Math.max(0, card.creditLimit - card.currentBalance);
              const utilPct =
                card.creditLimit > 0
                  ? Math.min(100, Math.round((card.currentBalance / card.creditLimit) * 100))
                  : 0;
              const isUseNow = card.useStatus === 'use_now';

              return (
                <div key={card.id} className="bento-card squircle-card p-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                        {card.issuer} · ····{card.last4}
                      </p>
                      <h3 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate mt-0.5">
                        {card.nickname}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        toggleCardUseStatus({
                          familyId,
                          cardId: card.id,
                          useStatus: isUseNow ? 'hold' : 'use_now',
                          guidanceNote: card.guidanceNote,
                        })
                      }
                      className={`min-h-[38px] px-3 py-1.5 squircle-icon text-xs font-semibold flex items-center gap-1.5 shrink-0 tap-feedback cursor-pointer ${
                        isUseNow
                          ? 'bg-[#0066CC]/10 dark:bg-[#0A84FF]/15 text-[#0066CC] dark:text-[#0A84FF]'
                          : 'bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D]'
                      }`}
                    >
                      {isUseNow ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <PauseCircle className="w-3.5 h-3.5" />
                      )}
                      <span>{isUseNow ? 'Use Now' : 'Do Not Use'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Available</p>
                        <p className="font-mono text-xl font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                          {formatCurrency(available)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                          Balance / Limit
                        </p>
                        <p className="font-mono text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                          {formatCurrency(card.currentBalance)} / {formatCurrency(card.creditLimit)}
                        </p>
                      </div>
                    </div>
                    <div className="w-full h-2 squircle-mini bg-[#E6E6E4]/80 dark:bg-[#2C2C30] overflow-hidden">
                      <div
                        className={`h-full squircle-mini ${
                          utilPct > 70 ? 'bg-amber-500' : 'bg-[#0066CC] dark:bg-[#0071E3]'
                        }`}
                        style={{ width: `${utilPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#E6E6E4] dark:border-[#2C2C30] flex items-center justify-between text-xs">
                    <span className="text-[#6E6E73] dark:text-[#98989D]">
                      Due{' '}
                      <strong className="font-mono text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                        {formatCurrency(card.dueAmount)}
                      </strong>{' '}
                      · <span className="font-mono">{formatShortDate(card.dueDate)}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPaymentCard(card);
                          setAdjBalance(String(card.currentBalance));
                          setAdjDueAmount(String(card.dueAmount));
                          setAdjDueDate(card.dueDate);
                        }}
                        className="text-[#0066CC] dark:text-[#0A84FF] font-medium cursor-pointer"
                      >
                        Pay / Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCreditCard(familyId, card.id)}
                        aria-label={`Remove ${card.nickname}`}
                        className="p-1.5 squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {card.guidanceNote && (
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] liquid-glass-subtle squircle-icon px-3 py-2">
                      {card.guidanceNote}
                    </p>
                  )}

                  {editingPaymentCard?.id === card.id && (
                    <form
                      onSubmit={handleSaveAdjustment}
                      className="squircle-tile liquid-glass-subtle p-3 space-y-2"
                    >
                      <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        Update Balance & Due Statement
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={adjBalance}
                          onChange={(e) => setAdjBalance(e.target.value)}
                          placeholder="Balance"
                          className="min-h-[40px] px-2 squircle-mini input-surface text-xs font-mono"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={adjDueAmount}
                          onChange={(e) => setAdjDueAmount(e.target.value)}
                          placeholder="Due $"
                          className="min-h-[40px] px-2 squircle-mini input-surface text-xs font-mono"
                        />
                        <input
                          type="date"
                          value={adjDueDate}
                          onChange={(e) => setAdjDueDate(e.target.value)}
                          className="min-h-[40px] px-1.5 squircle-mini input-surface text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPaymentCard(null)}
                          className="text-xs text-[#6E6E73] dark:text-[#98989D] px-2 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="min-h-[36px] px-3 squircle-mini bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-medium cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Expenses Ledger */}
      <section className="bento-card squircle-card p-5 space-y-3.5">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
          <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {cfg.isSolo
              ? 'Personal Expenses'
              : cfg.type === 'friends'
                ? 'Group Expenses'
                : 'Shared Expenses'}
          </h2>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 liquid-glass-subtle squircle-control">
          {['All', ...EXPENSE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[34px] px-3 squircle-mini text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              {cat === 'All'
                ? 'All'
                : formatExpenseCategoryLabel(cat as ExpenseCategory, circleType)}
            </button>
          ))}
        </div>

        {filteredExpenses.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D] py-4 text-center">
            {cfg.emptyExpensesText}
          </p>
        ) : (
          <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
            {filteredExpenses.map((exp) => (
              <div key={exp.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {exp.title}
                  </p>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
                    {formatExpenseCategoryLabel(exp.category, circleType)} · {exp.cardLabel} ·{' '}
                    {exp.paidByName} · <span className="font-mono">{formatShortDate(exp.date)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                    {formatCurrency(exp.amount)}
                  </span>
                  {(exp.paidBy === currentMember?.uid || currentMember?.role === 'owner') && (
                    <button
                      type="button"
                      onClick={() => deleteFamilyExpense(familyId, exp.id)}
                      aria-label={`Delete ${exp.title}`}
                      className="min-h-[36px] min-w-[36px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
