import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AvatarColor,
  CardUseStatus,
  CircleType,
  EventCategory,
  ExpenseCategory,
  GroceryCategory,
  LIMITS,
  MealSlot,
  MessageType,
  TaskPriority,
} from '../types/family';
import { generateInviteCode } from './utils';

function clamp(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: (user.email || 'user@ourcircle.app').slice(0, 256),
        displayName: clamp(user.displayName || 'Member', 100) || 'Member',
        familyId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const soloBootstrapInFlight = new Map<string, Promise<string>>();

export async function ensurePersonalSoloCircle(user: User): Promise<string> {
  const existingPromise = soloBootstrapInFlight.get(user.uid);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const data = userSnap.data() as { familyId?: string };
      if (data.familyId) {
        return data.familyId;
      }
    }

    const firstName =
      clamp(user.displayName?.split(' ')[0] || '', LIMITS.DISPLAY_NAME_MAX) ||
      clamp((user.email || '').split('@')[0] || '', LIMITS.DISPLAY_NAME_MAX) ||
      'Me';

    const soloName = firstName === 'Me' ? 'My Space' : `${firstName}'s Space`;
    return createFamilyWorkspace({
      user,
      familyName: soloName,
      circleType: 'solo',
      displayName: firstName,
      birthday: '',
      avatarColor: 'cyan',
    });
  })().finally(() => {
    soloBootstrapInFlight.delete(user.uid);
  });

  soloBootstrapInFlight.set(user.uid, task);
  return task;
}

export async function createFamilyWorkspace(params: {
  user: User;
  familyName: string;
  circleType: CircleType;
  displayName: string;
  birthday: string;
  avatarColor: AvatarColor;
}): Promise<string> {
  const familyRef = doc(collection(db, 'families'));
  const familyId = familyRef.id;
  const inviteCode = generateInviteCode();
  const defaultName =
    params.circleType === 'solo'
      ? 'My Space'
      : params.circleType === 'friends'
        ? 'Our Circle'
        : 'Our Family';
  const safeFamilyName = clamp(params.familyName, LIMITS.FAMILY_NAME_MAX) || defaultName;
  const safeDisplayName = clamp(params.displayName, LIMITS.DISPLAY_NAME_MAX) || 'Member';
  const safeBirthday = /^\d{4}-\d{2}-\d{2}$/.test(params.birthday) ? params.birthday : '';

  try {
    const batch = writeBatch(db);
    batch.set(familyRef, {
      name: safeFamilyName,
      circleType: params.circleType,
      inviteCode,
      ownerId: params.user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'familyInvites', inviteCode), {
      inviteCode,
      familyId,
      familyName: safeFamilyName,
      circleType: params.circleType,
      ownerId: params.user.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'families', familyId, 'members', params.user.uid), {
      uid: params.user.uid,
      displayName: safeDisplayName,
      role: 'owner',
      whereabouts: params.circleType === 'solo' ? 'Focused' : 'At Home',
      etaText: '',
      birthday: safeBirthday,
      avatarColor: params.avatarColor,
      inviteCodeUsed: inviteCode,
      statusUpdatedAt: serverTimestamp(),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', params.user.uid, 'circles', familyId), {
      circleId: familyId,
      name: safeFamilyName,
      circleType: params.circleType,
      role: 'owner',
      avatarColor: params.avatarColor,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', params.user.uid), {
      displayName: safeDisplayName,
      familyId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return familyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `families/${familyId}`);
  }
}

export async function switchActiveCircle(uid: string, circleId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      familyId: circleId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncUserCircleEntry(params: {
  uid: string;
  circleId: string;
  name: string;
  circleType: CircleType;
  role: 'owner' | 'member';
  avatarColor: AvatarColor;
}): Promise<void> {
  const path = `users/${params.uid}/circles/${params.circleId}`;
  const ref = doc(db, 'users', params.uid, 'circles', params.circleId);
  try {
    const snap = await getDoc(ref);
    const safeName = clamp(params.name, LIMITS.FAMILY_NAME_MAX) || 'My Space';
    if (!snap.exists()) {
      await setDoc(ref, {
        circleId: params.circleId,
        name: safeName,
        circleType: params.circleType,
        role: params.role,
        avatarColor: params.avatarColor,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as {
        name?: string;
        circleType?: CircleType;
        avatarColor?: AvatarColor;
      };
      if (
        existing.name !== safeName ||
        existing.circleType !== params.circleType ||
        existing.avatarColor !== params.avatarColor
      ) {
        await updateDoc(ref, {
          name: safeName,
          circleType: params.circleType,
          avatarColor: params.avatarColor,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCircleSettings(params: {
  familyId: string;
  uid?: string;
  name?: string;
  circleType?: CircleType;
}): Promise<void> {
  const path = `families/${params.familyId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  const circlePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof params.name === 'string' && params.name.trim()) {
    const safe = clamp(params.name, LIMITS.FAMILY_NAME_MAX);
    payload.name = safe;
    circlePayload.name = safe;
  }
  if (params.circleType) {
    payload.circleType = params.circleType;
    circlePayload.circleType = params.circleType;
  }
  try {
    await updateDoc(doc(db, 'families', params.familyId), payload);
    if (params.uid) {
      await updateDoc(doc(db, 'users', params.uid, 'circles', params.familyId), circlePayload).catch(
        () => undefined
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function joinFamilyByInviteCode(params: {
  user: User;
  inviteCode: string;
  displayName: string;
  birthday: string;
  avatarColor: AvatarColor;
}): Promise<{ ok: true; familyId: string } | { ok: false; reason: string }> {
  const cleanCode = params.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleanCode.length < 6 || cleanCode.length > 16) {
    return { ok: false, reason: 'Please enter a valid 6–16 character invite code.' };
  }

  let inviteSnap;
  try {
    inviteSnap = await getDoc(doc(db, 'familyInvites', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `familyInvites/${cleanCode}`);
  }

  if (!inviteSnap.exists()) {
    return { ok: false, reason: 'No circle found with that invite code.' };
  }

  const inviteData = inviteSnap.data() as {
    familyId: string;
    familyName?: string;
    circleType?: CircleType;
  };
  const familyId = inviteData.familyId;
  const circleType: CircleType = inviteData.circleType || 'family';
  const safeFamilyName = clamp(inviteData.familyName || 'OurCircle', LIMITS.FAMILY_NAME_MAX) || 'OurCircle';
  const safeDisplayName = clamp(params.displayName, LIMITS.DISPLAY_NAME_MAX) || 'Member';
  const safeBirthday = /^\d{4}-\d{2}-\d{2}$/.test(params.birthday) ? params.birthday : '';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'families', familyId, 'members', params.user.uid), {
      uid: params.user.uid,
      displayName: safeDisplayName,
      role: 'member',
      whereabouts: 'At Home',
      etaText: '',
      birthday: safeBirthday,
      avatarColor: params.avatarColor,
      inviteCodeUsed: cleanCode,
      statusUpdatedAt: serverTimestamp(),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', params.user.uid, 'circles', familyId), {
      circleId: familyId,
      name: safeFamilyName,
      circleType,
      role: 'member',
      avatarColor: params.avatarColor,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', params.user.uid), {
      displayName: safeDisplayName,
      familyId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, familyId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `families/${familyId}/members/${params.user.uid}`);
  }
}

export async function addManagedFamilyMember(params: {
  familyId: string;
  displayName: string;
  birthday: string;
  avatarColor: AvatarColor;
}): Promise<void> {
  const safeName = clamp(params.displayName, LIMITS.DISPLAY_NAME_MAX);
  if (!safeName) return;
  const safeBirthday = /^\d{4}-\d{2}-\d{2}$/.test(params.birthday) ? params.birthday : '';

  const memberRef = doc(collection(db, 'families', params.familyId, 'members'));
  try {
    await setDoc(memberRef, {
      uid: memberRef.id,
      displayName: safeName,
      role: 'member',
      whereabouts: 'At Home',
      etaText: '',
      birthday: safeBirthday,
      avatarColor: params.avatarColor,
      statusUpdatedAt: serverTimestamp(),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `families/${params.familyId}/members/${memberRef.id}`);
  }
}

export async function updateMemberWhereabouts(params: {
  familyId: string;
  memberId: string;
  whereabouts: string;
  etaText: string;
}): Promise<void> {
  const path = `families/${params.familyId}/members/${params.memberId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'members', params.memberId), {
      whereabouts: clamp(params.whereabouts, LIMITS.WHEREABOUTS_MAX),
      etaText: clamp(params.etaText, LIMITS.ETA_MAX),
      statusUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMemberProfile(params: {
  familyId: string;
  memberId: string;
  displayName: string;
  birthday: string;
  avatarColor: AvatarColor;
}): Promise<void> {
  const safeBirthday = /^\d{4}-\d{2}-\d{2}$/.test(params.birthday) ? params.birthday : '';

  const path = `families/${params.familyId}/members/${params.memberId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'members', params.memberId), {
      displayName: clamp(params.displayName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      birthday: safeBirthday,
      avatarColor: params.avatarColor,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFamilyMember(familyId: string, memberId: string): Promise<void> {
  const path = `families/${familyId}/members/${memberId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'members', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function leaveFamilyWorkspace(
  familyId: string,
  uid: string,
  fallbackCircleId = ''
): Promise<void> {
  const path = `families/${familyId}/members/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'families', familyId, 'members', uid));
    batch.delete(doc(db, 'users', uid, 'circles', familyId));
    batch.update(doc(db, 'users', uid), {
      familyId: fallbackCircleId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Events, Birthdays, Anniversaries, Outings ---

export async function addFamilyEvent(params: {
  familyId: string;
  title: string;
  category: EventCategory;
  date: string;
  time: string;
  location: string;
  notes: string;
  recurringYearly: boolean;
  createdBy: string;
  createdByName: string;
}): Promise<void> {
  const path = `families/${params.familyId}/events`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'events'), {
      title: clamp(params.title, LIMITS.EVENT_TITLE_MAX),
      category: params.category,
      date: params.date,
      time: clamp(params.time, 10),
      location: clamp(params.location, LIMITS.EVENT_LOCATION_MAX),
      notes: clamp(params.notes, LIMITS.EVENT_NOTES_MAX),
      recurringYearly: params.recurringYearly,
      createdBy: params.createdBy,
      createdByName: clamp(params.createdByName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFamilyEvent(familyId: string, eventId: string): Promise<void> {
  const path = `families/${familyId}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Meal Plans ---

export async function addMealPlan(params: {
  familyId: string;
  date: string;
  slot: MealSlot;
  title: string;
  dietaryNote: string;
  cookName: string;
  createdBy: string;
}): Promise<void> {
  const path = `families/${params.familyId}/meals`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'meals'), {
      date: params.date,
      slot: params.slot,
      title: clamp(params.title, LIMITS.MEAL_TITLE_MAX),
      dietaryNote: clamp(params.dietaryNote, LIMITS.MEAL_NOTE_MAX),
      cookName: clamp(params.cookName, LIMITS.DISPLAY_NAME_MAX),
      createdBy: params.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMealPlan(familyId: string, mealId: string): Promise<void> {
  const path = `families/${familyId}/meals/${mealId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'meals', mealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Real-Time Grocery List ---

export async function addGroceryItem(params: {
  familyId: string;
  name: string;
  quantity: string;
  category: GroceryCategory;
  addedBy: string;
  addedByName: string;
}): Promise<void> {
  const path = `families/${params.familyId}/groceries`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'groceries'), {
      name: clamp(params.name, LIMITS.GROCERY_NAME_MAX),
      quantity: clamp(params.quantity, LIMITS.GROCERY_QTY_MAX),
      category: params.category,
      checked: false,
      addedBy: params.addedBy,
      addedByName: clamp(params.addedByName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      checkedByName: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleGroceryItem(params: {
  familyId: string;
  itemId: string;
  checked: boolean;
  checkedByName: string;
}): Promise<void> {
  const path = `families/${params.familyId}/groceries/${params.itemId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'groceries', params.itemId), {
      checked: params.checked,
      checkedByName: params.checked ? clamp(params.checkedByName, LIMITS.DISPLAY_NAME_MAX) : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGroceryItem(familyId: string, itemId: string): Promise<void> {
  const path = `families/${familyId}/groceries/${itemId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'groceries', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearCheckedGroceries(familyId: string, checkedIds: string[]): Promise<void> {
  if (checkedIds.length === 0) return;

  const path = `families/${familyId}/groceries`;
  try {
    const batch = writeBatch(db);
    checkedIds.forEach((id) => {
      batch.delete(doc(db, 'families', familyId, 'groceries', id));
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Tasks & Chore Nudges ---

export async function addFamilyTask(params: {
  familyId: string;
  title: string;
  assigneeId: string;
  assigneeName: string;
  dueText: string;
  priority: TaskPriority;
  createdBy: string;
  createdByName: string;
}): Promise<void> {
  const path = `families/${params.familyId}/tasks`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'tasks'), {
      title: clamp(params.title, LIMITS.TASK_TITLE_MAX),
      assigneeId: params.assigneeId.slice(0, 128),
      assigneeName: clamp(params.assigneeName, LIMITS.DISPLAY_NAME_MAX) || 'Everyone',
      dueText: clamp(params.dueText, LIMITS.TASK_DUE_MAX),
      priority: params.priority,
      completed: false,
      lastNudgeAt: serverTimestamp(),
      lastNudgeByName: '',
      nudgeCount: 0,
      createdBy: params.createdBy,
      createdByName: clamp(params.createdByName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleFamilyTask(params: {
  familyId: string;
  taskId: string;
  completed: boolean;
}): Promise<void> {
  const path = `families/${params.familyId}/tasks/${params.taskId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'tasks', params.taskId), {
      completed: params.completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function nudgeFamilyTask(params: {
  familyId: string;
  taskId: string;
  nudgerName: string;
}): Promise<void> {
  const path = `families/${params.familyId}/tasks/${params.taskId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'tasks', params.taskId), {
      lastNudgeAt: serverTimestamp(),
      lastNudgeByName: clamp(params.nudgerName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      nudgeCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFamilyTask(familyId: string, taskId: string): Promise<void> {
  const path = `families/${familyId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Family Group Chat ---

export async function sendChatMessage(params: {
  familyId: string;
  text: string;
  messageType: MessageType;
  senderId: string;
  senderName: string;
  senderColor: AvatarColor;
}): Promise<void> {
  const safeText = clamp(params.text, LIMITS.CHAT_TEXT_MAX);
  if (!safeText) return;

  const path = `families/${params.familyId}/messages`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'messages'), {
      text: safeText,
      messageType: params.messageType,
      senderId: params.senderId,
      senderName: clamp(params.senderName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      senderColor: params.senderColor,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessage(familyId: string, messageId: string): Promise<void> {
  const path = `families/${familyId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Credit Cards & Shared Expenses ---

export async function addCreditCard(params: {
  familyId: string;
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
}): Promise<void> {
  const cleanLast4 = params.last4.replace(/\D/g, '').slice(-4).padStart(4, '0');

  const path = `families/${params.familyId}/cards`;
  try {
    await addDoc(collection(db, 'families', params.familyId, 'cards'), {
      nickname: clamp(params.nickname, LIMITS.CARD_NICKNAME_MAX) || 'Family Card',
      issuer: clamp(params.issuer, LIMITS.CARD_ISSUER_MAX) || 'Bank',
      last4: cleanLast4,
      creditLimit: Math.max(0, Math.min(10000000, Number(params.creditLimit) || 0)),
      currentBalance: Math.max(0, Math.min(10000000, Number(params.currentBalance) || 0)),
      dueAmount: Math.max(0, Math.min(10000000, Number(params.dueAmount) || 0)),
      dueDate: params.dueDate,
      useStatus: params.useStatus,
      guidanceNote: clamp(params.guidanceNote, LIMITS.CARD_NOTE_MAX),
      createdBy: params.createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCardUseStatus(params: {
  familyId: string;
  cardId: string;
  useStatus: CardUseStatus;
  guidanceNote: string;
}): Promise<void> {
  const path = `families/${params.familyId}/cards/${params.cardId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'cards', params.cardId), {
      useStatus: params.useStatus,
      guidanceNote: clamp(params.guidanceNote, LIMITS.CARD_NOTE_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordCardPayment(params: {
  familyId: string;
  cardId: string;
  newBalance: number;
  newDueAmount: number;
  dueDate: string;
}): Promise<void> {
  const path = `families/${params.familyId}/cards/${params.cardId}`;
  try {
    await updateDoc(doc(db, 'families', params.familyId, 'cards', params.cardId), {
      currentBalance: Math.max(0, Math.min(10000000, Number(params.newBalance) || 0)),
      dueAmount: Math.max(0, Math.min(10000000, Number(params.newDueAmount) || 0)),
      dueDate: params.dueDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCreditCard(familyId: string, cardId: string): Promise<void> {
  const path = `families/${familyId}/cards/${cardId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'cards', cardId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addFamilyExpense(params: {
  familyId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  cardId: string;
  cardLabel: string;
  date: string;
  paidBy: string;
  paidByName: string;
}): Promise<void> {
  const cleanAmount = Math.max(0.01, Math.min(10000000, Number(params.amount) || 0));

  const path = `families/${params.familyId}/expenses`;
  try {
    const batch = writeBatch(db);
    const expenseRef = doc(collection(db, 'families', params.familyId, 'expenses'));
    batch.set(expenseRef, {
      title: clamp(params.title, LIMITS.EXPENSE_TITLE_MAX),
      amount: cleanAmount,
      category: params.category,
      cardId: params.cardId,
      cardLabel: clamp(params.cardLabel, 80) || 'Cash / Debit',
      date: params.date,
      paidBy: params.paidBy,
      paidByName: clamp(params.paidByName, LIMITS.DISPLAY_NAME_MAX) || 'Member',
      createdAt: serverTimestamp(),
    });
    if (params.cardId) {
      batch.update(doc(db, 'families', params.familyId, 'cards', params.cardId), {
        currentBalance: increment(cleanAmount),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFamilyExpense(familyId: string, expenseId: string): Promise<void> {
  const path = `families/${familyId}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
