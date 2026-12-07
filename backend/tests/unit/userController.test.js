const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const User = require('../../models/User');
const { createUser, updateUser, deleteUser } = require('../../controllers/userController');

function mkRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('InfraWatch userController validation and role guards', () => {
  it('rejects non-string email, short password, and invalid role in createUser', async () => {
    const r1 = mkRes();
    await createUser({ body: { name: 'A', email: { $ne: '' }, password: 'password123' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await createUser({ body: { name: 'A', email: 'a@b.com', password: '123' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const r3 = mkRes();
    await createUser({ body: { name: 'A', email: 'a@b.com', password: 'password123', role: 'root' } }, r3, () => {});
    assert.equal(r3.statusCode, 400);
  });

  it('guards malformed ObjectId, invalid role, and self-role mutation in updateUser/deleteUser', async () => {
    const r1 = mkRes();
    await updateUser({ params: { id: 'bad-id' }, body: {}, user: { _id: '507f1f77bcf86cd799439011' } }, r1, () => {});
    assert.equal(r1.statusCode, 400);

    const r2 = mkRes();
    await deleteUser({ params: { id: 'bad-id' }, user: { _id: '507f1f77bcf86cd799439011' } }, r2, () => {});
    assert.equal(r2.statusCode, 400);

    const origFindById = User.findById;
    User.findById = async () => ({ _id: '507f1f77bcf86cd799439011', role: 'admin', save: async () => {} });
    try {
      const r3 = mkRes();
      await updateUser(
        { params: { id: '507f1f77bcf86cd799439011' }, body: { role: 'viewer' }, user: { _id: '507f1f77bcf86cd799439011' } },
        r3,
        () => {}
      );
      assert.equal(r3.statusCode, 400);
    } finally {
      User.findById = origFindById;
    }
  });
});
