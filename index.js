// Beginner-friendly visitor logger server
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 3000;
const LOG_FILE = path.join(__dirname, 'visitors.log');
const BACKUP_FILE = path.join(__dirname, 'backup.log');

function sendJson(res, status, data) {
  const json = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(json)
  });
  res.end(json);
}


function sendText(res, status, text) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text)
  });
  res.end(text);
}


function getRequestPath(req) {
  const host = req.headers.host || `localhost:${PORT}`;
  const url = new URL(req.url, `http://${host}`);
  return url.pathname;
}


function appendVisitorEntry(res) {
  const entry = `visitor: ${new Date().toISOString()}\n`;

  fs.appendFile(LOG_FILE, entry, 'utf8', function(err) {
    if (err) {
      sendJson(res, 500, {
        error: 'Failed to append visitor entry',
        details: err.message
      });
      return;
    }

    sendJson(res, 200, {
      message: 'Visitor entry added',
      entry: entry.trim()
    });
  });
}


function readVisitorLog(res) {
  fs.readFile(LOG_FILE, 'utf8', function(err, data) {
    if (err) {
      if (err.code === 'ENOENT') {
        sendText(res, 200, '');
        return;
      }

      sendJson(res, 500, {
        error: 'Failed to read visitors.log',
        details: err.message
      });
      return;
    }

    sendText(res, 200, data);
  });
}


function backupVisitorLog(res) {
  fs.copyFile(LOG_FILE, BACKUP_FILE, function(err) {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 404, { error: 'visitors.log does not exist' });
        return;
      }

      sendJson(res, 500, {
        error: 'Failed to create backup.log',
        details: err.message
      });
      return;
    }

    sendJson(res, 200, {
      message: 'Backup created',
      backupFile: 'backup.log'
    });
  });
}


function clearVisitorLog(res) {
  fs.truncate(LOG_FILE, 0, function(err) {
    if (err) {
      if (err.code === 'ENOENT') {
        sendJson(res, 200, { message: 'visitors.log cleared' });
        return;
      }

      sendJson(res, 500, {
        error: 'Failed to clear visitors.log',
        details: err.message
      });
      return;
    }

    sendJson(res, 200, { message: 'visitors.log cleared' });
  });
}


function getServerInfo(res) {
  const info = {
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    cpus: os.cpus().length,
    totalMemoryBytes: os.totalmem(),
    freeMemoryBytes: os.freemem(),
    uptimeSeconds: os.uptime(),
    nodeVersion: process.version,
    currentDirectory: process.cwd()
  };

  sendJson(res, 200, info);
}

const server = http.createServer(function(req, res) {
  const route = getRequestPath(req);

  if (req.method === 'GET' && route === '/updateUser') {
    appendVisitorEntry(res);
    return;
  }

  if (req.method === 'GET' && route === '/saveLog') {
    readVisitorLog(res);
    return;
  }

  if (req.method === 'POST' && route === '/backup') {
    backupVisitorLog(res);
    return;
  }

  if (req.method === 'GET' && route === '/clearLog') {
    clearVisitorLog(res);
    return;
  }

  if (req.method === 'GET' && route === '/serverInfo') {
    getServerInfo(res);
    return;
  }

  sendJson(res, 404, { error: 'Endpoint not found' });
});

server.listen(PORT, function() {
  console.log('Server running on http://localhost:' + PORT);
});

