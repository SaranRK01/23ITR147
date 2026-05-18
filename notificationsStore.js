var notifications = [];
var broadcaster = null;
var nextId = 1;

function setBroadcaster(fn) {
  broadcaster = fn;
}

function list(userId, options) {
  options = options || {};
  var page = options.page || 1;
  var limit = options.limit || 20;
  var unread = options.unread;
  var type = options.type;
  var since = options.since;

  var items = notifications.filter(function(n) { return n.userId === userId; });
  if (typeof unread !== 'undefined') {
    var wantUnread = unread === 'true' || unread === true;
    items = items.filter(function(n) { return n.isRead !== wantUnread; });
  }
  if (type) {
    var types = type.split(',');
    items = items.filter(function(n) { return types.indexOf(n.type) !== -1; });
  }
  if (since) {
    items = items.filter(function(n) { return new Date(n.createdAt) > new Date(since); });
  }
  var total = items.length;
  items.sort(function(a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  var start = (page - 1) * limit;
  return { data: items.slice(start, start + limit), page: page, limit: limit, total: total };
}

function get(id, userId) {
  for (var i = 0; i < notifications.length; i++) {
    var n = notifications[i];
    if (n.id === id && n.userId === userId) return n;
  }
  return null;
}

function create(opts) {
  var n = {
    id: String(nextId++),
    userId: opts.userId,
    title: opts.title,
    message: opts.message,
    type: opts.type || 'system',
    data: opts.data || {},
    url: opts.url || null,
    isRead: false,
    priority: opts.priority || 'normal',
    createdAt: new Date().toISOString(),
    expiresAt: opts.expiresAt || null
  };
  notifications.push(n);
  if (broadcaster) {
    try { broadcaster(n); } catch (e) { /* ignore */ }
  }
  return n;
}

function markRead(ids, userId) {
  var updated = 0;
  ids = ids || [];
  for (var i = 0; i < ids.length; i++) {
    var id = ids[i];
    for (var j = 0; j < notifications.length; j++) {
      var n = notifications[j];
      if (n.id === id && n.userId === userId) {
        if (!n.isRead) { n.isRead = true; updated++; }
      }
    }
  }
  return { updated: updated };
}

function markAllRead(userId, before) {
  var updated = 0;
  for (var i = 0; i < notifications.length; i++) {
    var n = notifications[i];
    if (n.userId === userId) {
      if (!before || new Date(n.createdAt) < new Date(before)) {
        if (!n.isRead) { n.isRead = true; updated++; }
      }
    }
  }
  return { updated: updated };
}

function action(id, userId, actionName, metadata) {
  metadata = metadata || {};
  for (var i = 0; i < notifications.length; i++) {
    var n = notifications[i];
    if (n.id === id && n.userId === userId) {
      n.lastAction = { action: actionName, metadata: metadata, at: new Date().toISOString() };
      return n;
    }
  }
  return null;
}

module.exports = {
  setBroadcaster: setBroadcaster,
  list: list,
  get: get,
  create: create,
  markRead: markRead,
  markAllRead: markAllRead,
  action: action
};
