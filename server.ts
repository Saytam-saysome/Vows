import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_WEDDINGS,
  INITIAL_MEMBERS,
  INITIAL_EVENTS,
  INITIAL_EVENT_SECTIONS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_GUEST_PARTIES,
  INITIAL_RSVPS,
  INITIAL_ADMIN_INVITATIONS,
  INITIAL_ACTIVITY_LOGS,
} from './src/data/initialData.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'vows-db.json');

interface DatabaseState {
  weddings: typeof INITIAL_WEDDINGS;
  members: typeof INITIAL_MEMBERS;
  events: typeof INITIAL_EVENTS;
  sections: typeof INITIAL_EVENT_SECTIONS;
  announcements: typeof INITIAL_ANNOUNCEMENTS;
  guestParties: typeof INITIAL_GUEST_PARTIES;
  rsvps: typeof INITIAL_RSVPS;
  adminInvitations: typeof INITIAL_ADMIN_INVITATIONS;
  activityLogs: typeof INITIAL_ACTIVITY_LOGS;
}

function getDefaultDb(): DatabaseState {
  return {
    weddings: structuredClone(INITIAL_WEDDINGS),
    members: structuredClone(INITIAL_MEMBERS),
    events: structuredClone(INITIAL_EVENTS),
    sections: structuredClone(INITIAL_EVENT_SECTIONS),
    announcements: structuredClone(INITIAL_ANNOUNCEMENTS),
    guestParties: structuredClone(INITIAL_GUEST_PARTIES),
    rsvps: structuredClone(INITIAL_RSVPS),
    adminInvitations: structuredClone(INITIAL_ADMIN_INVITATIONS),
    activityLogs: structuredClone(INITIAL_ACTIVITY_LOGS),
  };
}

function loadDb(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seed = getDefaultDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as DatabaseState;
  } catch (err) {
    console.error('Failed to read database file, falling back to default seed:', err);
    return getDefaultDb();
  }
}

function saveDb(state: DatabaseState) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Fetch full state for client sync
  app.get('/api/state', (_req, res) => {
    const db = loadDb();
    res.json(db);
  });

  // Sync full state snapshot from client (keeps server store always up-to-date)
  app.put('/api/state', (req, res) => {
    const body = req.body as Partial<DatabaseState>;
    const current = loadDb();
    const next: DatabaseState = {
      weddings: Array.isArray(body.weddings) ? body.weddings : current.weddings,
      members: Array.isArray(body.members) ? body.members : current.members,
      events: Array.isArray(body.events) ? body.events : current.events,
      sections: Array.isArray(body.sections) ? body.sections : current.sections,
      announcements: Array.isArray(body.announcements) ? body.announcements : current.announcements,
      guestParties: Array.isArray(body.guestParties) ? body.guestParties : current.guestParties,
      rsvps: Array.isArray(body.rsvps) ? body.rsvps : current.rsvps,
      adminInvitations: Array.isArray(body.adminInvitations) ? body.adminInvitations : current.adminInvitations,
      activityLogs: Array.isArray(body.activityLogs) ? body.activityLogs : current.activityLogs,
    };
    saveDb(next);
    res.json({ ok: true });
  });

  // Resolve a guest invitation token directly from server DB
  app.get('/api/invite/:token', (req, res) => {
    const db = loadDb();
    const guestParty = db.guestParties.find(g => g.invitationToken === req.params.token);
    if (!guestParty) {
      return res.status(404).json({ error: 'Invitation link not found or expired' });
    }
    const wedding = db.weddings.find(w => w.id === guestParty.weddingId);
    if (!wedding) {
      return res.status(404).json({ error: 'Associated wedding not found' });
    }
    const events = db.events.filter(
      e => e.weddingId === wedding.id && e.isPublished && guestParty.invitedEventIds.includes(e.id)
    );
    const announcements = db.announcements.filter(a => a.weddingId === wedding.id && a.isPublished);
    const rsvps = db.rsvps.filter(r => r.guestPartyId === guestParty.id);
    const sections = db.sections.filter(s => events.some(e => e.id === s.eventId));

    res.json({
      guestParty,
      wedding,
      events,
      announcements,
      rsvps,
      sections,
    });
  });

  // Resolve a public/direct event link directly from server DB
  app.get('/api/event-link/:eventId', (req, res) => {
    const db = loadDb();
    const event = db.events.find(e => e.id === req.params.eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const wedding = db.weddings.find(w => w.id === event.weddingId);
    if (!wedding) {
      return res.status(404).json({ error: 'Wedding not found' });
    }
    const sections = db.sections.filter(s => s.eventId === event.id);
    const announcements = db.announcements.filter(
      a => a.weddingId === wedding.id && a.isPublished && (a.eventId === null || a.eventId === event.id)
    );
    res.json({
      event,
      wedding,
      sections,
      announcements,
    });
  });

  // Delete an announcement cleanly
  app.delete('/api/announcements/:id', (req, res) => {
    const db = loadDb();
    db.announcements = db.announcements.filter(a => a.id !== req.params.id);
    saveDb(db);
    res.json({ ok: true });
  });

  // Reset server DB to defaults
  app.post('/api/reset', (_req, res) => {
    const seed = getDefaultDb();
    saveDb(seed);
    res.json(seed);
  });

  // Mount Vite middleware in development, static assets in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VOWS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
