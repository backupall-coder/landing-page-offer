require('dotenv').config();
const express = require('express');
const http = require('http');
const https = require('https');
const { Server } = require('socket.io');
const geoip = require('geoip-lite');

const TG_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TG_CHAT = process.env.TELEGRAM_GROUP_ID || '';

function sendTelegram(text) {
  if (!TG_TOKEN || !TG_CHAT) return;
  const data = JSON.stringify({ chat_id: TG_CHAT, text, parse_mode: 'HTML' });
  const req = https.request({
    hostname: 'api.telegram.org',
    path: '/bot' + TG_TOKEN + '/sendMessage',
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
  });
  req.on('error', () => {});
  req.write(data);
  req.end();
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname));

const visitors = new Map();

io.of('/visitor').on('connection', (socket) => {
  const id = socket.id;
  const fwd = socket.handshake.headers['x-forwarded-for'];
  const rawIp = fwd ? fwd.split(',')[0].trim() : socket.handshake.address;
  const ip = rawIp.replace(/^::ffff:/, '');
  const info = {
    id,
    shortId: id.slice(0, 8),
    connectedAt: Date.now(),
    ua: socket.handshake.headers['user-agent'] || '',
    ip,
    country: '',
    lang: socket.handshake.headers['accept-language'] || '',
    status: 'waiting',
    offer: null
  };
  const geo = geoip.lookup(ip);
  if (geo) {
    info.country = geo.country || '';
    info.city = geo.city || '';
    info.region = geo.region || '';
  }

  visitors.set(id, info);

  io.of('/admin').emit('visitor:join', info);
  socket.emit('session:id', id);

  const loc = info.country ? (info.country + (info.city ? ' ' + info.city : '')) : '';
  const browserMatch = info.ua.match(/(Chrome|Firefox|Safari|Edg|OPR)\/([\d.]+)/);
  const br = browserMatch ? browserMatch[1].replace('Edg', 'Edge').replace('OPR', 'Opera') + ' ' + browserMatch[2].split('.')[0] : 'Unknown';
  const os = info.ua.includes('Windows') ? 'Windows' : info.ua.includes('Mac') ? 'macOS' : info.ua.includes('Android') ? 'Android' : info.ua.includes('iPhone') ? 'iOS' : 'Other';
  sendTelegram(
    '🟢 <b>Phien truy cap moi</b>\n' +
    '👤 ID: <code>' + info.shortId + '</code>\n' +
    '🌐 IP: <code>' + ip + '</code>' + (loc ? ' (' + loc + ')' : '') + '\n' +
    '💻 ' + br + ' / ' + os +
    (info.screen ? '\n📱 ' + info.screen : '')
  );

  socket.on('visitor:info', (data) => {
    const v = visitors.get(id);
    if (v && data) {
      if (data.screen) v.screen = String(data.screen).slice(0, 30);
      if (data.referrer) v.referrer = String(data.referrer).slice(0, 200);
      io.of('/admin').emit('visitor:update', v);
    }
  });

  socket.on('offer:request', () => {
    const v = visitors.get(id);
    if (v && v.status === 'waiting') {
      v.status = 'requesting';
      io.of('/admin').emit('visitor:update', v);
      sendTelegram('🔔 <b>Khach yeu cau uu dai!</b>\n👤 ID: <code>' + v.shortId + '</code>\n🌐 IP: <code>' + v.ip + '</code>');
    }
  });

  socket.on('offer:clicked', () => {
    const v = visitors.get(id);
    if (v) {
      v.status = 'clicked';
      io.of('/admin').emit('visitor:update', v);
    }
  });

  socket.on('disconnect', () => {
    visitors.delete(id);
    io.of('/admin').emit('visitor:leave', id);
  });
});

io.of('/admin').on('connection', (socket) => {
  socket.emit('visitors:list', Array.from(visitors.values()));

  socket.on('offer:send', ({ visitorId, offer }) => {
    const v = visitors.get(visitorId);
    if (!v) return;
    v.offer = offer;
    v.status = 'sent';
    io.of('/visitor').to(visitorId).emit('offer:push', offer);
    io.of('/admin').emit('visitor:update', v);
  });

  socket.on('offer:broadcast', ({ offer }) => {
    for (const [id, v] of visitors) {
      if (v.status === 'waiting') {
        v.offer = offer;
        v.status = 'sent';
        io.of('/visitor').to(id).emit('offer:push', offer);
      }
    }
    io.of('/admin').emit('visitors:list', Array.from(visitors.values()));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('Server:  http://localhost:' + PORT);
  console.log('Admin:   http://localhost:' + PORT + '/admin.html');
});
