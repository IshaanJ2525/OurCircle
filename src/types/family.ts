import { Timestamp } from 'firebase/firestore';

export type CircleType = 'family' | 'friends' | 'solo';
export type AvatarColor = 'cyan' | 'teal' | 'sky' | 'slate' | 'indigo';
export type EventCategory = 'event' | 'birthday' | 'anniversary' | 'outing';
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type GroceryCategory =
  | 'Produce'
  | 'Dairy & Eggs'
  | 'Bakery'
  | 'Pantry'
  | 'Frozen'
  | 'Household'
  | 'Other';
export type TaskPriority = 'normal' | 'urgent';
export type MessageType = 'text' | 'arrival' | 'reminder' | 'grocery';
export type CardUseStatus = 'use_now' | 'hold';
export type ExpenseCategory =
  | 'Groceries'
  | 'Dining'
  | 'Utilities'
  | 'Transport'
  | 'Shopping'
  | 'Health'
  | 'Family';

export const LIMITS = {
  DISPLAY_NAME_MAX: 80,
  FAMILY_NAME_MAX: 80,
  WHEREABOUTS_MAX: 80,
  ETA_MAX: 80,
  EVENT_TITLE_MAX: 120,
  EVENT_LOCATION_MAX: 140,
  EVENT_NOTES_MAX: 500,
  MEAL_TITLE_MAX: 120,
  MEAL_NOTE_MAX: 160,
  GROCERY_NAME_MAX: 100,
  GROCERY_QTY_MAX: 40,
  TASK_TITLE_MAX: 140,
  TASK_DUE_MAX: 60,
  CHAT_TEXT_MAX: 1000,
  CARD_NICKNAME_MAX: 80,
  CARD_ISSUER_MAX: 60,
  CARD_NOTE_MAX: 160,
  EXPENSE_TITLE_MAX: 120,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  familyId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface UserCircleMembership {
  id: string;
  circleId: string;
  name: string;
  circleType: CircleType;
  role: 'owner' | 'member';
  avatarColor: AvatarColor;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Family {
  id: string;
  name: string;
  circleType?: CircleType;
  inviteCode: string;
  ownerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FamilyMember {
  id: string;
  uid: string;
  displayName: string;
  role: 'owner' | 'member';
  whereabouts: string;
  etaText: string;
  birthday: string;
  avatarColor: AvatarColor;
  inviteCodeUsed?: string;
  statusUpdatedAt: Timestamp;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FamilyEvent {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  time: string;
  location: string;
  notes: string;
  recurringYearly: boolean;
  createdBy: string;
  createdByName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MealPlan {
  id: string;
  date: string;
  slot: MealSlot;
  title: string;
  dietaryNote: string;
  cookName: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: GroceryCategory;
  checked: boolean;
  addedBy: string;
  addedByName: string;
  checkedByName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FamilyTask {
  id: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  dueText: string;
  priority: TaskPriority;
  completed: boolean;
  lastNudgeAt: Timestamp;
  lastNudgeByName: string;
  nudgeCount: number;
  createdBy: string;
  createdByName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ChatMessage {
  id: string;
  text: string;
  messageType: MessageType;
  senderId: string;
  senderName: string;
  senderColor: AvatarColor;
  createdAt: Timestamp;
}

export interface CreditCard {
  id: string;
  nickname: string;
  issuer: string;
  last4: string;
  creditLimit: number;
  currentBalance: number;
  dueAmount: number;
  dueDate: string;
  useStatus: CardUseStatus;
  guidanceNote: string;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FamilyExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  cardId: string;
  cardLabel: string;
  date: string;
  paidBy: string;
  paidByName: string;
  createdAt: Timestamp;
}
