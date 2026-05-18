var crypto = require('crypto');

var users = {};

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function register(email, password, name) {
  if (!email || !password) {
    return { error: { code: 'MISSING_FIELDS', message: 'email and password required' } };
  }

  if (users[email]) {
    return { error: { code: 'USER_EXISTS', message: 'User already registered with this email' } };
  }

  if (password.length < 6) {
    return { error: { code: 'WEAK_PASSWORD', message: 'Password must be at least 6 characters' } };
  }

  var user = {
    email: email,
    name: name || email.split('@')[0],
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    token: crypto.randomBytes(32).toString('hex')
  };

  users[email] = user;

  return {
    id: email,
    email: user.email,
    name: user.name,
    token: user.token,
    createdAt: user.createdAt
  };
}

function login(email, password) {
  if (!email || !password) {
    return { error: { code: 'MISSING_FIELDS', message: 'email and password required' } };
  }

  var user = users[email];
  if (!user) {
    return { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } };
  }

  var passwordHash = hashPassword(password);
  if (user.passwordHash !== passwordHash) {
    return { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } };
  }

  return {
    id: email,
    email: user.email,
    name: user.name,
    token: user.token,
    expiresIn: 3600
  };
}

function getUserByToken(token) {
  for (var email in users) {
    if (users[email].token === token) {
      return users[email];
    }
  }
  return null;
}

function getUserById(id) {
  return users[id];
}

module.exports = {
  register: register,
  login: login,
  getUserByToken: getUserByToken,
  getUserById: getUserById
};
