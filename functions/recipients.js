// Pure rules for who gets a push. members: [{ uid, displayName }]
const uniq = (a) => [...new Set(a.filter(Boolean))];

// shortcut: 'everyone' nudges skip the nudger by display name, not uid; upgrade by storing lastNudgeById
function nudgeRecipients(task, members) {
  if (task.assigneeId !== 'everyone') return [task.assigneeId];
  return uniq(members.filter((m) => m.displayName !== task.lastNudgeByName).map((m) => m.uid));
}

function newTaskRecipients(task, members) {
  const all = task.assigneeId === 'everyone' ? members.map((m) => m.uid) : [task.assigneeId];
  return uniq(all).filter((uid) => uid !== task.createdBy);
}

function messageRecipients(msg, members) {
  return uniq(members.map((m) => m.uid)).filter((uid) => uid !== msg.senderId);
}

module.exports = { nudgeRecipients, newTaskRecipients, messageRecipients };
