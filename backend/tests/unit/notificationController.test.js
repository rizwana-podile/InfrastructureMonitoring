const test = require('node:test');
const assert = require('node:assert/strict');
const notificationController = require('../../controllers/notificationController');

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(data) { this.body = data; return this; }
  };
}

test('parseNotificationLimit clamps limit between 1 and 200 and handles NaN/negative values', () => {
  assert.equal(notificationController._helpers.parseNotificationLimit(undefined), 50);
  assert.equal(notificationController._helpers.parseNotificationLimit('abc'), 50);
  assert.equal(notificationController._helpers.parseNotificationLimit('-10'), 50);
  assert.equal(notificationController._helpers.parseNotificationLimit('9999'), 200);
  assert.equal(notificationController._helpers.parseNotificationLimit('30'), 30);
});

test('markAsRead returns 400 on malformed ObjectId parameter', async () => {
  const res = createRes();
  await notificationController.markAsRead({ params: { id: 'not-valid' } }, res, (e) => { throw e; });
  assert.equal(res.statusCode, 400);
});
