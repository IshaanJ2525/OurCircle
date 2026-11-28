const assert = require('node:assert');
const { nudgeRecipients, newTaskRecipients, messageRecipients } = require('./recipients');

const members = [
  { uid: 'a', displayName: 'Asha' },
  { uid: 'b', displayName: 'Ben' },
  { uid: 'c', displayName: 'Chen' },
];

assert.deepStrictEqual(nudgeRecipients({ assigneeId: 'b' }, members), ['b']);
assert.deepStrictEqual(nudgeRecipients({ assigneeId: 'everyone', lastNudgeByName: 'Asha' }, members), ['b', 'c']);
assert.deepStrictEqual(newTaskRecipients({ assigneeId: 'a', createdBy: 'a' }, members), []);
assert.deepStrictEqual(newTaskRecipients({ assigneeId: 'everyone', createdBy: 'a' }, members), ['b', 'c']);
assert.deepStrictEqual(messageRecipients({ senderId: 'c' }, members), ['a', 'b']);
assert.deepStrictEqual(messageRecipients({ senderId: 'a' }, [members[0]]), []); // solo notes never push
console.log('recipients: ok');
