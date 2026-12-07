const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const User = require('../../models/User');
const { register } = require('../../controllers/authController');

describe('InfraWatch registration role guard', () => {
  it('blocks self-registration as admin when users already exist', async () => {
    const origCount = User.countDocuments;
    const origFindOne = User.findOne;
    User.countDocuments = async () => 3;
    User.findOne = async () => null;

    const res = {
      statusCode: 200,
      body: null,
      status(c) { this.statusCode = c; return this; },
      json(b) { this.body = b; return this; }
    };

    try {
      await register({ body: { name: 'Attacker', email: 'a@b.com', password: 'Password123', role: 'admin' } }, res, () => {});
      assert.equal(res.statusCode, 403);
    } finally {
      User.countDocuments = origCount;
      User.findOne = origFindOne;
    }
  });
});
