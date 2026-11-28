const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { nudgeRecipients, newTaskRecipients, messageRecipients } = require('./recipients');

// Must match firestoreDatabaseId in firebase-applet-config.json
const DATABASE = 'ai-studio-64311d92-0316-49c5-ba41-70b6217df88a';

initializeApp();
const db = getFirestore(DATABASE);
const at = (path) => ({ document: path, database: DATABASE });

async function loadMembers(familyId) {
  const snap = await db.collection('families').doc(familyId).collection('members').get();
  return snap.docs.map((d) => d.data());
}

async function push(uids, notification) {
  if (!uids.length) return;
  const snaps = await Promise.all(
    uids.map((uid) => db.collection('users').doc(uid).collection('devices').get())
  );
  const devices = snaps.flatMap((s) => s.docs);
  if (!devices.length) return;
  // shortcut: one multicast call caps at 500 tokens, fine for a household
  const res = await getMessaging().sendEachForMulticast({
    tokens: devices.map((d) => d.get('token')),
    notification,
  });
  await Promise.all(
    res.responses.map((r, i) =>
      !r.success && /not-registered|invalid-argument|invalid-registration/.test(r.error?.code || '')
        ? devices[i].ref.delete()
        : null
    )
  );
}

exports.onTaskNudged = onDocumentUpdated(at('families/{familyId}/tasks/{taskId}'), async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  if (after.completed || !(after.nudgeCount > before.nudgeCount)) return;
  const members = await loadMembers(event.params.familyId);
  await push(nudgeRecipients(after, members), {
    title: `${after.lastNudgeByName || 'Someone'} sent a reminder`,
    body: after.title,
  });
});

exports.onTaskCreated = onDocumentCreated(at('families/{familyId}/tasks/{taskId}'), async (event) => {
  const task = event.data.data();
  const members = await loadMembers(event.params.familyId);
  await push(newTaskRecipients(task, members), {
    title: `${task.createdByName || 'Someone'} added a task for you`,
    body: task.title,
  });
});

exports.onMessageCreated = onDocumentCreated(at('families/{familyId}/messages/{messageId}'), async (event) => {
  const msg = event.data.data();
  const members = await loadMembers(event.params.familyId);
  await push(messageRecipients(msg, members), {
    title: msg.senderName || 'OurCircle',
    body: String(msg.text || '').slice(0, 140),
  });
});
