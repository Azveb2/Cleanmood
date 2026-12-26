require('dotenv').config();
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');
const { google } = require('googleapis');
const { Readable } = require('stream');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Konfiqurasiya
const PORT = process.env.PORT || 3000;
const DRIVE_FILE_NAME = process.env.DRIVE_FILE_NAME || 'cleanmood_orders_db.json';
const DRIVE_FOLDER_ID = process.env.DRIVE_FOLDER_ID || '';

// Sənin verdiyin orijinal JSON məlumatları (yazışma SS vizualları daxil olmaqla)
const INITIAL_DATA = [
  {
    "id": "au_1",
    "date": "2026-12-26",
    "phone": "050 412 88 90",
    "time": "11:00",
    "service": "Dərin ev təmizliyi",
    "payment": "90 AZN (nağd)",
    "addressText": "Gənclik, F. Xoyski küç. 82, bina 4, mənzil 19",
    "mapUrl": "https://maps.google.com/?q=40.4001,49.8528",
    "note": "3 otaqlı mənzil. Mətbəx dolabları və balkon şüşələri daxildir.",
    "media": [
      {
        "id": "au_img_1",
        "name": "ss_genclik.png",
        "type": "image/svg+xml",
        "inlineUrl": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22520%22%20height%3D%22240%22%20viewBox%3D%220%200%20520%20240%22%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20width%3D%22520%22%20height%3D%22240%22%20rx%3D%2218%22%20fill%3D%22%230d1522%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20width%3D%22520%22%20height%3D%2246%22%20rx%3D%2218%22%20fill%3D%22%23065f46%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20y%3D%2228%22%20width%3D%22520%22%20height%3D%2218%22%20fill%3D%22%23065f46%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2222%22%20y%3D%2229%22%20fill%3D%22%23d1fae5%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22700%22%3EYaz%C4%B1%C5%9Fma%20SS%20n%C3%BCmun%C9%99si%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20x%3D%2220%22%20y%3D%2268%22%20width%3D%22335%22%20height%3D%2258%22%20rx%3D%2214%22%20fill%3D%22%231b2638%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2236%22%20y%3D%2294%22%20fill%3D%22%23f1f5f9%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22600%22%3ESalam%2C%20sabah%2011%3A00%20uy%C4%9Fundur%3F%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2236%22%20y%3D%22113%22%20fill%3D%22%2394a3b8%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2211%22%3E10%3A14%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20x%3D%22165%22%20y%3D%22144%22%20width%3D%22335%22%20height%3D%2258%22%20rx%3D%2214%22%20fill%3D%22%23047857%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%22181%22%20y%3D%22170%22%20fill%3D%22%23ecfdf5%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22600%22%3EB%C9%99li%2C%20qeyd%C9%99%20ald%C4%B1q%20%E2%80%94%2090%20AZN.%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%22448%22%20y%3D%22189%22%20fill%3D%22%23a7f3d0%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2211%22%3E10%3A16%20%E2%9C%93%E2%9C%93%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%3C%2Fsvg%3E"
      }
    ],
    "sampleVoice": true,
    "seen": false,
    "createdAt": 1798237228426
  },
  {
    "id": "au_2",
    "date": "2026-12-28",
    "phone": "055 765 34 21",
    "time": "14:00",
    "service": "Təmir sonrası təmizlik",
    "payment": "140 AZN (kart)",
    "addressText": "28 May, Nizami küç. 115, 2-ci blok, mənzil 7",
    "mapUrl": "https://maps.google.com/?q=40.3795,49.8489",
    "note": "Bütün vasitələr bizdən olacaq. Zəng vurmadan 20 dəqiqə əvvəl xəbər verin.",
    "media": [
      {
        "id": "au_img_2",
        "name": "ss_28may.png",
        "type": "image/svg+xml",
        "inlineUrl": "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22520%22%20height%3D%22240%22%20viewBox%3D%220%200%20520%20240%22%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20width%3D%22520%22%20height%3D%22240%22%20rx%3D%2218%22%20fill%3D%22%230d1522%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20width%3D%22520%22%20height%3D%2246%22%20rx%3D%2218%22%20fill%3D%22%23065f46%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20y%3D%2228%22%20width%3D%22520%22%20height%3D%2218%22%20fill%3D%22%23065f46%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2222%22%20y%3D%2229%22%20fill%3D%22%23d1fae5%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22700%22%3EYaz%C4%B1%C5%9Fma%20SS%20n%C3%BCmun%C9%99si%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20x%3D%2220%22%20y%3D%2268%22%20width%3D%22335%22%20height%3D%2258%22%20rx%3D%2214%22%20fill%3D%22%231b2638%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2236%22%20y%3D%2294%22%20fill%3D%22%23f1f5f9%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22600%22%3E%C3%96z%20vasit%C9%99l%C9%99riniz%20g%C9%99l%C9%99c%C9%99k%3F%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%2236%22%20y%3D%22113%22%20fill%3D%22%2394a3b8%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2211%22%3E10%3A14%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Crect%20x%3D%22165%22%20y%3D%22144%22%20width%3D%22335%22%20height%3D%2258%22%20rx%3D%2214%22%20fill%3D%22%23047857%22%2F%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%22181%22%20y%3D%22170%22%20fill%3D%22%23ecfdf5%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2214%22%20font-weight%3D%22600%22%3EB%C9%99li%2C%20ham%C4%B1s%C4%B1%20bizd%C9%99n%20olacaq.%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%20%20%3Ctext%20x%3D%22448%22%20y%3D%22189%22%20fill%3D%22%23a7f3d0%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2211%22%3E10%3A16%20%E2%9C%93%E2%9C%93%3C%2Ftext%3E%0A%20%20%20%20%20%20%20%20%3C%2Fsvg%3E"
      }
    ],
    "sampleVoice": false,
    "seen": false,
    "createdAt": 1798233628426
  },
  {
    "id": "au_3",
    "date": "2026-12-25",
    "phone": "070 301 55 44",
    "time": "09:30",
    "service": "Divan və xalça yuma",
    "payment": "65 AZN (ödənilib)",
    "addressText": "Nərimanov, Təbriz küç. 28, mənzil 34",
    "mapUrl": "https://maps.google.com/?q=40.4029,49.8712",
    "note": "Künc divan və 2 ədəd kiçik xalça.",
    "media": [],
    "sampleVoice": false,
    "seen": true,
    "createdAt": 1798154428426
  }
];

// Google Drive Service Account Auth
function getDriveClient() {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
    return null;
  }
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/drive']
  });
  return google.drive({ version: 'v3', auth });
}

let memoryOrders = [...INITIAL_DATA];
let cachedFileId = null;

async function findDriveFileId(drive) {
  if (cachedFileId) return cachedFileId;
  let query = `name='${DRIVE_FILE_NAME}' and trashed=false`;
  if (DRIVE_FOLDER_ID) query += ` and '${DRIVE_FOLDER_ID}' in parents`;

  const res = await drive.files.list({
    q: query,
    fields: 'files(id, name)',
    spaces: 'drive'
  });

  if (res.data.files && res.data.files.length > 0) {
    cachedFileId = res.data.files[0].id;
    return cachedFileId;
  }
  return null;
}

async function loadOrdersFromDrive() {
  const drive = getDriveClient();
  if (!drive) return memoryOrders;

  try {
    const fileId = await findDriveFileId(drive);
    if (!fileId) {
      await saveOrdersToDrive(memoryOrders);
      return memoryOrders;
    }
    const res = await drive.files.get({ fileId, alt: 'media' });
    if (Array.isArray(res.data)) {
      memoryOrders = res.data;
    }
    return memoryOrders;
  } catch (err) {
    console.error('Drive oxuma xətası:', err.message);
    return memoryOrders;
  }
}

async function saveOrdersToDrive(ordersData) {
  memoryOrders = ordersData;
  const drive = getDriveClient();
  if (!drive) return false;

  try {
    const fileId = await findDriveFileId(drive);
    const jsonContent = JSON.stringify(ordersData, null, 2);
    const media = {
      mimeType: 'application/json',
      body: Readable.from([jsonContent])
    };

    if (fileId) {
      await drive.files.update({ fileId, media });
    } else {
      const fileMetadata = {
        name: DRIVE_FILE_NAME,
        ...(DRIVE_FOLDER_ID ? { parents: [DRIVE_FOLDER_ID] } : {})
      };
      const created = await drive.files.create({
        requestBody: fileMetadata,
        media,
        fields: 'id'
      });
      cachedFileId = created.data.id;
    }
    return true;
  } catch (err) {
    console.error('Drive yazma xətası:', err.message);
    return false;
  }
}

function broadcastOrders() {
  const payload = JSON.stringify({
    type: 'ORDERS_UPDATED',
    timestamp: Date.now(),
    data: memoryOrders
  });
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

wss.on('connection', ws => {
  ws.send(JSON.stringify({
    type: 'ORDERS_UPDATED',
    timestamp: Date.now(),
    data: memoryOrders
  }));
});

// ================= REST API ENDPOINTS =================

app.get('/api/orders', async (req, res) => {
  const data = await loadOrdersFromDrive();
  res.json({ success: true, data });
});

app.post('/api/orders', async (req, res) => {
  const newOrder = {
    ...req.body,
    id: req.body.id || 'au_' + Date.now(),
    media: Array.isArray(req.body.media) ? req.body.media : [],
    createdAt: Date.now(),
    seen: Boolean(req.body.seen)
  };
  memoryOrders.unshift(newOrder);
  await saveOrdersToDrive(memoryOrders);
  broadcastOrders();
  res.status(201).json({ success: true, data: newOrder });
});

app.put('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  const idx = memoryOrders.findIndex(o => o.id === id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Sifariş tapılmadı' });

  memoryOrders[idx] = { ...memoryOrders[idx], ...req.body, id };
  await saveOrdersToDrive(memoryOrders);
  broadcastOrders();
  res.json({ success: true, data: memoryOrders[idx] });
});

app.delete('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  memoryOrders = memoryOrders.filter(o => o.id !== id);
  await saveOrdersToDrive(memoryOrders);
  broadcastOrders();
  res.json({ success: true });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    driveConnected: Boolean(getDriveClient()),
    ordersCount: memoryOrders.length
  });
});

server.listen(PORT, async () => {
  await loadOrdersFromDrive();
  console.log(`CleanMood Fullstack Server işləyir: http://localhost:${PORT}`);
});