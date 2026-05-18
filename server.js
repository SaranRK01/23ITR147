const express = require('express');
const http = require('http');
const WebSocket = require('ws');
var appRouter = require('./app');
var notificationsStore = require('./notificationsStore');

var app = express();
app.use(express.json());
app.use('/evaluation-service', appRouter);

var PORT = process.env.PORT || 3000;
var server = http.createServer(app);

// Simple WebSocket server for realtime notifications
var wss = new WebSocket.Server({ server: server, path: '/evaluation-service/ws' });

wss.on('connection', function(ws) {
  ws.send(JSON.stringify({ event: 'connected' }));
});

// When a new notification is created, the store will call this function.
function broadcastNotification(notification) {
  var msg = JSON.stringify({ event: 'notification:new', payload: notification });
  wss.clients.forEach(function(client) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

// register broadcaster with store
notificationsStore.setBroadcaster(broadcastNotification);

server.listen(PORT, function() {
  console.log('Server is running on port ' + PORT);
});
