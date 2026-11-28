import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  CircleType,
  EventCategory,
  FamilyEvent,
  FamilyMember,
  MealPlan,
  MealSlot,
} from '../types/family';
import { getCircleConfig } from '../lib/circleConfig';
import {
  addFamilyEvent,
  addMealPlan,
  deleteFamilyEvent,
  deleteMealPlan,
} from '../lib/familyService';
import {
  daysUntilOccurrence,
  formatRelativeDayLabel,
  formatShortDate,
  todayISO,
} from '../lib/utils';

interface ScheduleViewProps {
  familyId: string;
  circleType?: CircleType;
  currentMember: FamilyMember | undefined;
  members: FamilyMember[];
  events: FamilyEvent[];
  meals: MealPlan[];
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  familyId,
  circleType,
  currentMember,
  members,
  events,
  meals,
}) => {
  const cfg = getCircleConfig(circleType);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [cursorMonth, setCursorMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [filter, setFilter] = useState<'all' | 'milestones' | 'outings'>('all');

  const [showEventForm, setShowEventForm] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evCategory, setEvCategory] = useState<EventCategory>('event');
  const [evDate, setEvDate] = useState(todayISO());
  const [evTime, setEvTime] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evRecurring, setEvRecurring] = useState(false);

  const [showMealForm, setShowMealForm] = useState(false);
  const [mealSlot, setMealSlot] = useState<MealSlot>('dinner');
  const [mealTitle, setMealTitle] = useState('');
  const [mealCook, setMealCook] = useState(currentMember?.displayName || '');
  const [mealNote, setMealNote] = useState('');

  const [saving, setSaving] = useState(false);

  const calendarDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { iso: string; day: number }[] = [];
    for (let i = 0; i < firstDayIdx; i += 1) {
      cells.push({ iso: '', day: 0 });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ iso: `${year}-${mStr}-${dStr}`, day: d });
    }
    return cells;
  }, [cursorMonth]);

  const dateHasMarker = useMemo(() => {
    const map = new Map<string, { event: boolean; milestone: boolean; meal: boolean }>();
    const currentYear = cursorMonth.getFullYear();

    const ensure = (iso: string) => {
      if (!map.has(iso)) map.set(iso, { event: false, milestone: false, meal: false });
      return map.get(iso)!;
    };

    events.forEach((ev) => {
      const targetIso = ev.recurringYearly
        ? `${currentYear}-${ev.date.slice(5)}`
        : ev.date;
      const entry = ensure(targetIso);
      if (ev.category === 'birthday' || ev.category === 'anniversary') {
        entry.milestone = true;
      } else {
        entry.event = true;
      }
    });

    members.forEach((m) => {
      if (m.birthday) {
        ensure(`${currentYear}-${m.birthday.slice(5)}`).milestone = true;
      }
    });

    meals.forEach((meal) => {
      ensure(meal.date).meal = true;
    });

    return map;
  }, [events, members, meals, cursorMonth]);

  const selectedDayEvents = useMemo(() => {
    const mmdd = selectedDate.slice(5);
    return events.filter((ev) =>
      ev.recurringYearly ? ev.date.slice(5) === mmdd : ev.date === selectedDate
    );
  }, [events, selectedDate]);

  const selectedDayBirthdays = useMemo(() => {
    const mmdd = selectedDate.slice(5);
    return members.filter((m) => m.birthday && m.birthday.slice(5) === mmdd);
  }, [members, selectedDate]);

  const selectedDayMeals = useMemo(
    () => meals.filter((m) => m.date === selectedDate),
    [meals, selectedDate]
  );

  const upcomingList = useMemo(() => {
    const combined: {
      id: string;
      deletableId?: string;
      title: string;
      category: EventCategory;
      date: string;
      time: string;
      location: string;
      days: number;
    }[] = [];

    events.forEach((ev) => {
      combined.push({
        id: ev.id,
        deletableId: ev.id,
        title: ev.title,
        category: ev.category,
        date: ev.date,
        time: ev.time,
        location: ev.location,
        days: daysUntilOccurrence(ev.date, ev.recurringYearly),
      });
    });

    members.forEach((m) => {
      if (m.birthday) {
        combined.push({
          id: `member-bday-${m.id}`,
          title: `${m.displayName}'s Birthday`,
          category: 'birthday',
          date: m.birthday,
          time: '',
          location: '',
          days: daysUntilOccurrence(m.birthday, true),
        });
      }
    });

    return combined
      .filter((item) => {
        if (filter === 'milestones') {
          return item.category === 'birthday' || item.category === 'anniversary';
        }
        if (filter === 'outings') {
          return item.category === 'event' || item.category === 'outing';
        }
        return true;
      })
      .sort((a, b) => a.days - b.days);
  }, [events, members, filter]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !evTitle.trim()) return;
    setSaving(true);
    try {
      await addFamilyEvent({
        familyId,
        title: evTitle,
        category: evCategory,
        date: evDate,
        time: evTime,
        location: evLocation,
        notes: evNotes,
        recurringYearly:
          evCategory === 'birthday' || evCategory === 'anniversary' ? true : evRecurring,
        createdBy: currentMember.uid,
        createdByName: currentMember.displayName,
      });
      setEvTitle('');
      setEvTime('');
      setEvLocation('');
      setEvNotes('');
      setShowEventForm(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !mealTitle.trim()) return;
    setSaving(true);
    try {
      await addMealPlan({
        familyId,
        date: selectedDate,
        slot: mealSlot,
        title: mealTitle,
        dietaryNote: mealNote,
        cookName: mealCook,
        createdBy: currentMember.uid,
      });
      setMealTitle('');
      setMealNote('');
      setShowMealForm(false);
    } finally {
      setSaving(false);
    }
  };

  const monthLabel = cursorMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Schedule & Meals
          </h1>
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
            Birthdays, outings & daily meals
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEvDate(selectedDate);
            setShowEventForm((v) => !v);
          }}
          className="min-h-[42px] px-3.5 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center gap-1.5 tap-feedback cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Date</span>
        </button>
      </div>

      {showEventForm && (
        <form onSubmit={handleCreateEvent} className="bento-card squircle-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              New Schedule Item
            </h2>
            <button
              type="button"
              onClick={() => setShowEventForm(false)}
              className="text-xs text-[#6E6E73] dark:text-[#98989D] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'event', label: 'Event' },
                { id: 'outing', label: 'Going Out' },
                { id: 'birthday', label: 'Birthday' },
                { id: 'anniversary', label: 'Anniversary' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setEvCategory(opt.id);
                  if (opt.id === 'birthday' || opt.id === 'anniversary') {
                    setEvRecurring(true);
                  }
                }}
                className={`min-h-[38px] px-3 squircle-icon text-xs font-medium cursor-pointer ${
                  evCategory === opt.id
                    ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                    : 'bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder={
              cfg.isSolo
                ? "Title (e.g. Dentist / Mom's Birthday)"
                : cfg.type === 'friends'
                  ? "Title (e.g. Friday Hangout / Alex's Birthday)"
                  : "Title (e.g. Dinner at Bistro / Mom's Birthday)"
            }
            maxLength={120}
            required
            className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={evDate}
              onChange={(e) => setEvDate(e.target.value)}
              required
              className="min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
            />
            <input
              type="time"
              value={evTime}
              onChange={(e) => setEvTime(e.target.value)}
              className="min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
            />
          </div>

          <input
            type="text"
            value={evLocation}
            onChange={(e) => setEvLocation(e.target.value)}
            placeholder="Location (optional)"
            maxLength={140}
            className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
          />

          <textarea
            value={evNotes}
            onChange={(e) => setEvNotes(e.target.value)}
            placeholder="Notes or arrival details"
            maxLength={500}
            rows={2}
            className="w-full px-3.5 py-2 squircle-control input-surface text-sm resize-none"
          />

          <label className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#98989D] cursor-pointer">
            <input
              type="checkbox"
              checked={evRecurring}
              onChange={(e) => setEvRecurring(e.target.checked)}
              className="w-4 h-4 accent-[#0066CC] rounded"
            />
            <span>Repeat every year</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-semibold tap-feedback cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save to Calendar'}
          </button>
        </form>
      )}

      {/* Calendar Card */}
      <section className="bento-card squircle-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {monthLabel}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() =>
                setCursorMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                )
              }
              className="min-h-[38px] min-w-[38px] squircle-icon hover:bg-[#F2F2F0] dark:hover:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedDate(todayISO());
              }}
              className="min-h-[34px] px-2.5 squircle-icon text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] hover:bg-[#0066CC]/10 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() =>
                setCursorMonth(
                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                )
              }
              className="min-h-[38px] min-w-[38px] squircle-icon hover:bg-[#F2F2F0] dark:hover:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((wd, i) => (
            <div
              key={`${wd}-${i}`}
              className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] py-1"
            >
              {wd}
            </div>
          ))}
          {calendarDays.map((cell, idx) => {
            if (!cell.iso) {
              return <div key={`empty-${idx}`} className="h-10" />;
            }
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayISO();
            const marker = dateHasMarker.get(cell.iso);

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDate(cell.iso)}
                className={`h-10 squircle-icon flex flex-col items-center justify-center gap-0.5 tap-feedback cursor-pointer ${
                  isSelected
                    ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white font-semibold'
                    : isToday
                      ? 'bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#0066CC] dark:text-[#0A84FF] font-semibold'
                      : 'hover:bg-[#F2F2F0] dark:hover:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                <span className="text-xs font-mono tabular-nums leading-none">
                  {cell.day}
                </span>
                <div className="flex items-center gap-0.5 h-1.5">
                  {marker?.event && (
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-[#0066CC] dark:bg-[#0071E3]'
                      }`}
                    />
                  )}
                  {marker?.milestone && (
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isSelected ? 'bg-blue-200' : 'bg-teal-600 dark:bg-teal-400'
                      }`}
                    />
                  )}
                  {marker?.meal && (
                    <span
                      className={`w-1 h-1 rounded-full ${
                        isSelected ? 'bg-white/70' : 'bg-[#6E6E73] dark:bg-[#98989D]'
                      }`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Agenda & Meal Options */}
      <section className="bento-card squircle-card p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#0066CC] dark:text-[#0A84FF]">
              Selected Day
            </p>
            <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              {formatShortDate(selectedDate)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowMealForm((v) => !v)}
            className="min-h-[38px] px-3 squircle-icon bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-semibold flex items-center gap-1.5 tap-feedback cursor-pointer"
          >
            <Utensils className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
            <span>Add Meal</span>
          </button>
        </div>

        {showMealForm && (
          <form
            onSubmit={handleCreateMeal}
            className="squircle-tile liquid-glass-subtle p-3.5 space-y-2.5"
          >
            <div className="grid grid-cols-4 gap-1">
              {(['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setMealSlot(slot)}
                  className={`min-h-[34px] squircle-mini text-[11px] font-medium capitalize cursor-pointer ${
                    mealSlot === slot
                      ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                      : 'liquid-glass-subtle text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={mealTitle}
              onChange={(e) => setMealTitle(e.target.value)}
              placeholder="Meal option (e.g. Grilled Salmon)"
              maxLength={120}
              required
              className="w-full min-h-[42px] px-3 py-2 squircle-control input-surface text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={mealCook}
                onChange={(e) => setMealCook(e.target.value)}
                placeholder={cfg.isSolo ? 'Prep / Tag' : 'Cook'}
                maxLength={80}
                className="min-h-[40px] px-3 py-2 squircle-control input-surface text-xs"
              />
              <input
                type="text"
                value={mealNote}
                onChange={(e) => setMealNote(e.target.value)}
                placeholder="Option / notes"
                maxLength={160}
                className="min-h-[40px] px-3 py-2 squircle-control input-surface text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[40px] squircle-control bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-medium cursor-pointer"
            >
              Save Meal
            </button>
          </form>
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
            <span>Events & Birthdays</span>
          </p>
          {selectedDayEvents.length === 0 && selectedDayBirthdays.length === 0 ? (
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">No events on this day.</p>
          ) : (
            <div className="space-y-2">
              {selectedDayBirthdays.map((m) => (
                <div
                  key={m.id}
                  className="squircle-icon liquid-glass-subtle px-3 py-2.5"
                >
                  <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {m.displayName}&apos;s Birthday
                  </p>
                  <p className="text-xs text-[#0066CC] dark:text-[#0A84FF]">
                    {cfg.annualEventLabel}
                  </p>
                </div>
              ))}
              {selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="squircle-icon liquid-glass-subtle px-3 py-2.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                      {ev.category}
                      {ev.time ? ` · ${ev.time}` : ''}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteFamilyEvent(familyId, ev.id)}
                    aria-label="Delete event"
                    className="min-h-[36px] min-w-[36px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-[#E6E6E4] dark:border-[#2C2C30]">
          <p className="text-xs font-semibold text-[#6E6E73] dark:text-[#98989D] flex items-center gap-1.5">
            <Utensils className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
            <span>Meals</span>
          </p>
          {selectedDayMeals.length === 0 ? (
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">No meals planned.</p>
          ) : (
            <div className="space-y-2">
              {selectedDayMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="squircle-icon liquid-glass-subtle px-3 py-2.5 flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {meal.title}
                    </p>
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5 capitalize">
                      {meal.slot}
                      {meal.cookName ? ` · ${meal.cookName}` : ''}
                      {meal.dietaryNote ? ` · ${meal.dietaryNote}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteMealPlan(familyId, meal.id)}
                    aria-label="Delete meal"
                    className="min-h-[36px] min-w-[36px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Upcoming Directory */}
      <section className="bento-card squircle-card p-4 space-y-3">
        <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          All Upcoming Dates
        </h2>
        <div className="flex items-center gap-1 p-1 liquid-glass-subtle squircle-control">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'milestones', label: 'Birthdays' },
              { id: 'outings', label: 'Outings' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`flex-1 min-h-[34px] squircle-icon text-xs font-medium cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {upcomingList.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D] py-3 text-center">
            No dates in this view.
          </p>
        ) : (
          <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
            {upcomingList.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] flex flex-wrap items-center gap-1">
                    <span className="capitalize">{item.category}</span>
                    <span>·</span>
                    <span className="font-mono">{formatShortDate(item.date)}</span>
                    {item.location && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 truncate">
                          <MapPin className="w-3 h-3" />
                          {item.location}
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs font-mono font-semibold text-[#0066CC] dark:text-[#0A84FF]">
                    {formatRelativeDayLabel(item.days)}
                  </span>
                  {item.deletableId && (
                    <button
                      type="button"
                      onClick={() => deleteFamilyEvent(familyId, item.deletableId!)}
                      aria-label={`Delete ${item.title}`}
                      className="min-h-[34px] min-w-[34px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center cursor-pointer"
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
