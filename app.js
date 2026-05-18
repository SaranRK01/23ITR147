var express = require('express');
var router = express.Router();
var notifications = require('./notificationsStore');
var usersStore = require('./usersStore');

// token-based auth: validate Bearer token against registered users
function auth(req, res, next) {
  var h = req.get('authorization') || req.get('Authorization');
  if (!h) return res.status(401).json({ error: { code: 'NO_AUTH', message: 'Authorization header required' } });
  var parts = h.split(' ');
  if (parts.length !== 2) return res.status(401).json({ error: { code: 'INVALID_AUTH', message: 'Invalid Authorization header' } });
  
  var user = usersStore.getUserByToken(parts[1]);
  if (!user) return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } });
  
  req.user = { id: user.email, email: user.email, name: user.name };
  next();
}

// user registration
router.post('/auth/register', function(req, res) {
  var body = req.body || {};
  var email = body.email;
  var password = body.password;
  var name = body.name;
  
  if (!email || !password) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'email and password required' } });
  }
  
  var result = usersStore.register(email, password, name);
  if (result.error) {
    return res.status(400).json(result);
  }
  
  res.status(201).json(result);
});

// user login that returns a token
router.post('/auth/login', function(req, res) {
  var body = req.body || {};
  var email = body.email;
  var password = body.password;
  
  if (!email || !password) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'email and password required' } });
  }
  
  var result = usersStore.login(email, password);
  if (result.error) {
    return res.status(401).json(result);
  }
  
  res.json(result);
});

router.get('/notifications', auth, function(req, res) {
  var q = req.query || {};
  var page = q.page || 1;
  var limit = q.limit || 20;
  var result = notifications.list(req.user.id, { page: page, limit: limit, unread: q.unread, type: q.type, since: q.since });
  res.json(result);
});

router.get('/notifications/:id', auth, function(req, res) {
  var n = notifications.get(req.params.id, req.user.id);
  if (!n) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found' } });
  res.json(n);
});

router.post('/notifications', auth, function(req, res) {
  var b = req.body || {};
  if (!b.userId || !b.title || !b.message) return res.status(400).json({ error: { code: 'INVALID_PAYLOAD', message: 'userId, title, message required' } });
  var n = notifications.create({ userId: b.userId, title: b.title, message: b.message, type: b.type, data: b.data, url: b.url, priority: b.priority });
  res.status(201).json(n);
});

router.post('/notifications/mark-read', auth, function(req, res) {
  var b = req.body || {};
  if (!Array.isArray(b.ids)) return res.status(400).json({ error: { code: 'INVALID_PAYLOAD', message: 'ids array required' } });
  var r = notifications.markRead(b.ids, req.user.id);
  res.json(r);
});

router.post('/notifications/mark-all-read', auth, function(req, res) {
  var b = req.body || {};
  var r = notifications.markAllRead(req.user.id, b.before);
  res.json(r);
});

router.post('/notifications/:id/action', auth, function(req, res) {
  var b = req.body || {};
  if (!b.action) return res.status(400).json({ error: { code: 'INVALID_PAYLOAD', message: 'action required' } });
  var n = notifications.action(req.params.id, req.user.id, b.action, b.metadata);
  if (!n) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Notification not found' } });
  res.json(n);
});

router.post('/devices', auth, function(req, res) {
  var b = req.body || {};
  if (!b.platform || !b.token) return res.status(400).json({ error: { code: 'INVALID_PAYLOAD', message: 'platform and token required' } });
  res.status(201).json({ id: req.user.id + ':' + b.platform, platform: b.platform, token: b.token });
});

router.get('/notifications/stream', auth, function(req, res) {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  res.write('event: connected\n');
  res.write('data: {}\n\n');
  req.on('close', function() {
    // client closed connection
  });
});

module.exports = router;
