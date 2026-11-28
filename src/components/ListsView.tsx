import React, { useMemo, useState } from 'react';
import { enablePush, pushPermission, pushSupported } from '../lib/push';
import { Bell, BellRing, Check, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import {
  CircleType,
  FamilyMember,
  FamilyTask,
  GroceryCategory,
  GroceryItem,
  TaskPriority,
} from '../types/family';
import { getCircleConfig } from '../lib/circleConfig';
import {
  addFamilyTask,
  addGroceryItem,
  clearCheckedGroceries,
  deleteFamilyTask,
  deleteGroceryItem,
  nudgeFamilyTask,
  sendChatMessage,
  toggleFamilyTask,
  toggleGroceryItem,
} from '../lib/familyService';
import { triggerBrowserNotification } from '../lib/utils';

interface ListsViewProps {
  familyId: string;
  circleType?: CircleType;
  currentMember: FamilyMember | undefined;
  members: FamilyMember[];
  groceries: GroceryItem[];
  tasks: FamilyTask[];
  onNudgeToast: (msg: string) => void;
}

const GROCERY_CATEGORIES: GroceryCategory[] = [
  'Produce',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Frozen',
  'Household',
  'Other',
];

export const ListsView: React.FC<ListsViewProps> = ({
  familyId,
  circleType,
  currentMember,
  members,
  groceries,
  tasks,
  onNudgeToast,
}) => {
  const cfg = getCircleConfig(circleType);
  const [segment, setSegment] = useState<'groceries' | 'tasks'>('groceries');

  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemCat, setItemCat] = useState<GroceryCategory>('Produce');

  const [taskTitle, setTaskTitle] = useState('');
  const [assigneeId, setAssigneeId] = useState(members[0]?.id || 'everyone');
  const [taskDue, setTaskDue] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('normal');
  const [alsoChatNudge, setAlsoChatNudge] = useState(!cfg.isSolo);

  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    pushPermission()
  );
  const [submitting, setSubmitting] = useState(false);

  const openGroceries = useMemo(() => groceries.filter((g) => !g.checked), [groceries]);
  const checkedGroceries = useMemo(() => groceries.filter((g) => g.checked), [groceries]);

  const groupedOpenGroceries = useMemo(() => {
    const groups = new Map<GroceryCategory, GroceryItem[]>();
    openGroceries.forEach((item) => {
      const list = groups.get(item.category) || [];
      list.push(item);
      groups.set(item.category, list);
    });
    return Array.from(groups.entries());
  }, [openGroceries]);

  const openTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);
  const doneTasks = useMemo(() => tasks.filter((t) => t.completed), [tasks]);

  const handleEnablePush = async () => {
    if (!currentMember || !pushSupported()) return;
    const res = await enablePush(currentMember.uid);
    setNotifPerm(res);
    if (res === 'granted') {
      triggerBrowserNotification(
        'OurCircle Reminders Enabled',
        cfg.isSolo ? 'Task reminders will appear here.' : `${cfg.label} reminders will appear here.`
      );
    }
  };

  const handleAddGrocery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !itemName.trim()) return;
    setSubmitting(true);
    try {
      await addGroceryItem({
        familyId,
        name: itemName,
        quantity: itemQty,
        category: itemCat,
        addedBy: currentMember.uid,
        addedByName: currentMember.displayName,
      });
      setItemName('');
      setItemQty('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !taskTitle.trim()) return;
    const assigned = cfg.isSolo ? currentMember : members.find((m) => m.id === assigneeId);
    setSubmitting(true);
    try {
      await addFamilyTask({
        familyId,
        title: taskTitle,
        assigneeId: assigned ? assigned.id : 'everyone',
        assigneeName: assigned ? assigned.displayName : 'Everyone',
        dueText: taskDue,
        priority: taskPriority,
        createdBy: currentMember.uid,
        createdByName: currentMember.displayName,
      });
      setTaskTitle('');
      setTaskDue('');
      setTaskPriority('normal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendNudge = async (task: FamilyTask) => {
    if (!currentMember) return;
    await nudgeFamilyTask({
      familyId,
      taskId: task.id,
      nudgerName: currentMember.displayName,
    });
    if (!cfg.isSolo && alsoChatNudge) {
      await sendChatMessage({
        familyId,
        text: `Reminder for ${task.assigneeName}: ${task.title}${task.dueText ? ` (${task.dueText})` : ''}`,
        messageType: 'reminder',
        senderId: currentMember.uid,
        senderName: currentMember.displayName,
        senderColor: currentMember.avatarColor,
      });
    }
    onNudgeToast(
      cfg.isSolo
        ? `Reminder triggered for "${task.title}"`
        : `Reminder pushed to ${task.assigneeName}`
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
          {cfg.listsNavTitle}
        </h1>
        <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
          {cfg.isSolo
            ? 'Personal groceries & task reminders'
            : 'Real-time groceries & push reminders'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 liquid-glass-subtle squircle-control">
        <button
          type="button"
          onClick={() => setSegment('groceries')}
          className={`min-h-[42px] squircle-icon text-xs font-semibold transition-all cursor-pointer ${
            segment === 'groceries'
              ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
              : 'text-[#6E6E73] dark:text-[#98989D]'
          }`}
        >
          Grocery ({openGroceries.length})
        </button>
        <button
          type="button"
          onClick={() => setSegment('tasks')}
          className={`min-h-[42px] squircle-icon text-xs font-semibold transition-all cursor-pointer ${
            segment === 'tasks'
              ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
              : 'text-[#6E6E73] dark:text-[#98989D]'
          }`}
        >
          {cfg.tasksTabLabel} ({openTasks.length})
        </button>
      </div>

      {segment === 'groceries' ? (
        <div className="space-y-4">
          <form onSubmit={handleAddGrocery} className="bento-card squircle-card p-4 space-y-2.5">
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Add item (e.g. Organic Milk)"
              maxLength={100}
              required
              className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
            />
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                placeholder="Qty"
                maxLength={40}
                className="col-span-4 min-h-[44px] px-3 py-2 squircle-control input-surface text-sm"
              />
              <select
                value={itemCat}
                onChange={(e) => setItemCat(e.target.value as GroceryCategory)}
                aria-label="Grocery category"
                className="col-span-5 min-h-[44px] px-2.5 py-2 squircle-control input-surface text-xs"
              >
                {GROCERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={submitting}
                className="col-span-3 min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center justify-center gap-1 tap-feedback cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>
          </form>

          {openGroceries.length === 0 ? (
            <div className="bento-card squircle-card p-6 text-center space-y-1.5">
              <ShoppingCart className="w-6 h-6 text-[#0066CC] dark:text-[#0A84FF] mx-auto" />
              <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                Grocery list is clear
              </p>
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                Add items above—even offline—and they sync automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedOpenGroceries.map(([category, items]) => (
                <section key={category} className="bento-card squircle-card p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xs font-semibold text-[#0066CC] dark:text-[#0A84FF]">
                      {category}
                    </h2>
                    <span className="text-xs font-mono text-[#6E6E73] dark:text-[#98989D]">
                      {items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
                    {items.map((item) => (
                      <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            toggleGroceryItem({
                              familyId,
                              itemId: item.id,
                              checked: true,
                              checkedByName: currentMember?.displayName || 'Member',
                            })
                          }
                          className="min-h-[42px] flex-1 flex items-center gap-3 text-left cursor-pointer"
                        >
                          <span className="w-5 h-5 squircle-mini border border-[#E6E6E4] dark:border-[#3A3A40] bg-white/80 dark:bg-[#141416]/80 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                              {item.quantity ? `${item.quantity} · ` : ''}
                              {item.addedByName}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGroceryItem(familyId, item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="min-h-[38px] min-w-[38px] squircle-icon text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {checkedGroceries.length > 0 && (
            <section className="bento-card squircle-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xs font-semibold text-[#6E6E73] dark:text-[#98989D]">
                  Purchased ({checkedGroceries.length})
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    clearCheckedGroceries(
                      familyId,
                      checkedGroceries.map((g) => g.id)
                    )
                  }
                  className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
                {checkedGroceries.map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between gap-2 opacity-75">
                    <button
                      type="button"
                      onClick={() =>
                        toggleGroceryItem({
                          familyId,
                          itemId: item.id,
                          checked: false,
                          checkedByName: '',
                        })
                      }
                      className="min-h-[38px] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <span className="w-5 h-5 squircle-mini bg-[#0066CC] dark:bg-[#0071E3] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm text-[#6E6E73] dark:text-[#98989D] line-through">
                        {item.name}
                      </span>
                    </button>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                      {item.checkedByName}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {notifPerm === 'default' && (
            <div className="bento-card squircle-tile p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
                <p className="text-xs text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Enable push alerts for {cfg.taskSingular} reminders
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnablePush}
                className="min-h-[36px] px-3 squircle-icon bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Enable
              </button>
            </div>
          )}

          <form onSubmit={handleAddTask} className="bento-card squircle-card p-4 space-y-2.5">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={cfg.taskInputPlaceholder}
              maxLength={140}
              required
              className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
            />
            <div className="grid grid-cols-12 gap-2">
              {!cfg.isSolo && (
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  aria-label="Assign to"
                  className="col-span-5 min-h-[44px] px-2.5 py-2 squircle-control input-surface text-xs"
                >
                  <option value="everyone">Everyone</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                placeholder="Due (e.g. 6 PM)"
                maxLength={60}
                className={`${cfg.isSolo ? 'col-span-8' : 'col-span-4'} min-h-[44px] px-3 py-2 squircle-control input-surface text-xs`}
              />
              <button
                type="submit"
                disabled={submitting}
                className={`${cfg.isSolo ? 'col-span-4' : 'col-span-3'} min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold tap-feedback cursor-pointer`}
              >
                {cfg.isSolo ? 'Add' : 'Assign'}
              </button>
            </div>
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() =>
                  setTaskPriority((p) => (p === 'normal' ? 'urgent' : 'normal'))
                }
                className={`min-h-[32px] px-2.5 squircle-icon text-[11px] font-medium cursor-pointer ${
                  taskPriority === 'urgent'
                    ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200'
                    : 'bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D]'
                }`}
              >
                {taskPriority === 'urgent' ? 'Urgent' : 'Normal'}
              </button>
              {!cfg.isSolo && (
                <label className="flex items-center gap-2 text-[11px] text-[#6E6E73] dark:text-[#98989D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoChatNudge}
                    onChange={(e) => setAlsoChatNudge(e.target.checked)}
                    className="w-4 h-4 accent-[#0066CC] rounded"
                  />
                  <span>Also post nudge in Chat</span>
                </label>
              )}
            </div>
          </form>

          <section className="bento-card squircle-card p-4 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Pending {cfg.tasksTabLabel}
            </h2>
            {openTasks.length === 0 ? (
              <p className="text-xs text-[#6E6E73] dark:text-[#98989D] py-3 text-center">
                {cfg.emptyTasksText}
              </p>
            ) : (
              <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
                {openTasks.map((t) => (
                  <div key={t.id} className="py-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          toggleFamilyTask({ familyId, taskId: t.id, completed: true })
                        }
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        <span className="mt-0.5 w-5 h-5 squircle-mini border border-[#E6E6E4] dark:border-[#3A3A40] bg-white/80 dark:bg-[#141416]/80 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                            {t.title}
                          </p>
                          <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                            {t.assigneeName}
                            {t.dueText ? ` · ${t.dueText}` : ''}
                            {t.priority === 'urgent' ? ' · Urgent' : ''}
                            {t.nudgeCount > 0 ? ` · Nudged ${t.nudgeCount}x` : ''}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFamilyTask(familyId, t.id)}
                        aria-label={`Delete ${t.title}`}
                        className="min-h-[34px] min-w-[34px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSendNudge(t)}
                      className="w-full min-h-[40px] squircle-icon liquid-glass-subtle hover:bg-white/80 dark:hover:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-semibold flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
                      <span>{cfg.isSolo ? 'Trigger Reminder' : 'Send Push Reminder'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {doneTasks.length > 0 && (
            <section className="bento-card squircle-card p-4 space-y-2">
              <h2 className="font-display text-xs font-semibold text-[#6E6E73] dark:text-[#98989D]">
                Completed ({doneTasks.length})
              </h2>
              <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30]">
                {doneTasks.map((t) => (
                  <div key={t.id} className="py-2 flex items-center justify-between gap-2 opacity-70">
                    <button
                      type="button"
                      onClick={() =>
                        toggleFamilyTask({ familyId, taskId: t.id, completed: false })
                      }
                      className="min-h-[36px] flex items-center gap-2.5 text-left cursor-pointer"
                    >
                      <span className="w-5 h-5 squircle-mini bg-[#0066CC] dark:bg-[#0071E3] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-sm text-[#6E6E73] dark:text-[#98989D] line-through">
                        {t.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFamilyTask(familyId, t.id)}
                      aria-label={`Delete ${t.title}`}
                      className="min-h-[34px] min-w-[34px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
