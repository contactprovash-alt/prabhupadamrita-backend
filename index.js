require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const admin = require('firebase-admin');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    })
  : new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      database: process.env.DB_NAME || 'prabhupadamrita_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
    });

const DEFAULT_TOPICS = [
  { id: 't1', name: 'ভগবদ্গীতা সার', subtitle: 'শ্রীকৃষ্ণের মুখনিঃসৃত অমৃত উপদেশ', theme: 'gold' },
  { id: 't2', name: 'হরিনাম মহিমা', subtitle: 'কলিযুগের একমাত্র পরম ধর্ম', theme: 'saffron' },
  { id: 't3', name: 'শুদ্ধ ভক্তিযোগ', subtitle: 'অহৈতুকী ও অপ্রতিহতা ভক্তি', theme: 'vrindavan' },
  { id: 't4', name: 'গুরুতত্ত্ব ও সাধনা', subtitle: 'আধ্যাত্মিক জীবনের দিকনির্দেশনা', theme: 'amber' },
];

const DEFAULT_REG_FIELDS = [
  { id: 'rf_name', label: 'পূর্ণ নাম', placeholder: 'আপনার নাম লিখুন', required: true },
  { id: 'rf_username', label: 'ইউজারনেম', placeholder: 'যেমন: krishna_das', required: true },
  { id: 'rf_email', label: 'ইমেইল', placeholder: 'example@mail.com', required: true },
  { id: 'rf_password', label: 'পাসওয়ার্ড', placeholder: 'শক্তিশালী পাসওয়ার্ড দিন', required: true },
];

const DEFAULT_CONFIG = {
  appName: 'প্রভুপাদামৃতসূধা',
  subtitle: 'শ্রীল প্রভুপাদের অমৃতবাণী ও ভক্তিদর্শন',
  logoType: 'svg',
  logoUrl: '',
  popularTags: [],
  dynamicMenus: [
    { id: 'dm1', label: 'গীতা পাঠ', targetTopic: 'ভগবদ্গীতা সার' },
  ],
  customProfileFields: [
    { id: 'cpf1', label: 'দীক্ষা নাম (যদি থাকে)', placeholder: 'যেমন: কৃষ্ণ দাস' },
    { id: 'cpf2', label: 'নিকটস্থ ইসকন মন্দির', placeholder: 'যেমন: স্বামীবাগ আশ্রম, ঢাকা' },
  ],
  registrationFields: DEFAULT_REG_FIELDS,
  heroSlides: [],
  legalPages: {
    about: { title: 'আমাদের সম্পর্কে', content: '' },
    contact: { title: 'যোগাযোগ', content: '' },
    terms: { title: 'টার্মস অ্যান্ড কন্ডিশন', content: '' },
    privacy: { title: 'গোপনীয় নীতি', content: '' },
    disclaimer: { title: 'ডিসক্লেইমার', content: '' },
    support: { title: 'সাপোর্ট', content: '' },
  },
  developer: {
    name: 'ভক্তিবেদান্ত টেক সেবা টিম',
    role: 'মোবাইল ও ওয়েব অ্যাপ ডেভেলপার',
    avatar: '',
    bio: '',
    skills: '',
    mission: '',
    email: '',
    phone: '',
    website: '',
    social: '',
    version: 'v2.6.0',
  },
};

const DEFAULT_ADS = {
  banner: { key: 'banner', name: '১. ব্যানার অ্যাড', enabled: true, dailyCap: 25, intervalMin: 1, afterPosts: 2, position: 'bottom', pages: ['home', 'topics', 'search'], title: '', cta: '', shownToday: 0 },
  native: { key: 'native', name: '২. নেটিভ ইন-ফিড অ্যাড', enabled: true, dailyCap: 20, intervalMin: 0, afterPosts: 2, position: 'feed', pages: ['home'], title: '', cta: '', shownToday: 0 },
  interstitial: { key: 'interstitial', name: '৩. ইন্টারস্টিশিয়াল অ্যাড', enabled: false, dailyCap: 5, intervalMin: 5, afterPosts: 2, position: 'transition', pages: ['topics', 'reader'], title: '', cta: '', shownToday: 0 },
  rewarded: { key: 'rewarded', name: '৪. রিওয়ার্ডেড ভিডিও অ্যাড', enabled: false, dailyCap: 5, intervalMin: 10, afterPosts: 2, position: 'modal', pages: ['profile'], title: '', cta: '', shownToday: 0 },
  appOpen: { key: 'appOpen', name: '৫. অ্যাপ ওপেন অ্যাড', enabled: false, dailyCap: 4, intervalMin: 15, afterPosts: 2, position: 'startup', pages: ['home'], title: '', cta: '', shownToday: 0 },
};

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      reference TEXT NOT NULL,
      author TEXT NOT NULL,
      tags JSONB NOT NULL DEFAULT '[]'::jsonb,
      theme TEXT NOT NULL DEFAULT 'gold',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      post_date TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      state_key TEXT PRIMARY KEY,
      state_value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      username TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      password TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar TEXT NOT NULL DEFAULT '',
      blocked BOOLEAN NOT NULL DEFAULT FALSE,
      custom_values JSONB NOT NULL DEFAULT '{}'::jsonb,
      folders JSONB NOT NULL DEFAULT '[]'::jsonb,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS analytics_events (
      event_type TEXT NOT NULL,
      event_key TEXT NOT NULL,
      clicks BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (event_type, event_key)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'notice',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_otps (
      email TEXT PRIMARY KEY,
      otp_code TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT,
      platform TEXT NOT NULL DEFAULT 'android',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  for (const [key, val] of [
    ['config', DEFAULT_CONFIG],
    ['ads', DEFAULT_ADS],
    ['topics', DEFAULT_TOPICS],
  ]) {
    await pool.query(
      `INSERT INTO app_state (state_key, state_value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (state_key) DO NOTHING`,
      [key, JSON.stringify(val)]
    );
  }
}

function mapRowToUser(r) {
  return {
    id: r.id,
    name: r.name,
    username: r.username,
    email: r.email,
    password: r.password,
    bio: r.bio,
    avatar: r.avatar,
    blocked: r.blocked,
    customValues: r.custom_values || {},
    folders: Array.isArray(r.folders) ? r.folders : [],
  };
}

function mapRowToPost(row) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    topicId: row.topic_id,
    reference: row.reference,
    author: row.author,
    tags: Array.isArray(row.tags) ? row.tags : [],
    theme: row.theme,
    thumbnailUrl: row.thumbnail_url || '',
    date: row.post_date,
  };
}

async function getState(key, fallback) {
  const res = await pool.query('SELECT state_value FROM app_state WHERE state_key = $1', [key]);
  return res.rows.length ? res.rows[0].state_value : fallback;
}

async function setState(key, value) {
  await pool.query(
    `INSERT INTO app_state (state_key, state_value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (state_key) DO UPDATE
     SET state_value = EXCLUDED.state_value, updated_at = NOW()`,
    [key, JSON.stringify(value)]
  );
}

let fcmReady = false;
function initFcm() {
  if (fcmReady || !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim();
    const serviceAccount = raw.startsWith('{')
      ? JSON.parse(raw)
      : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
    }
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    fcmReady = true;
  } catch (err) {
    console.error('FCM init error:', err.message);
  }
}

async function sendFcmNotice({ title, body, type = 'notice', postId = '' }) {
  initFcm();
  if (!fcmReady) return;
  try {
    await admin.messaging().send({
      topic: 'all_users',
      notification: { title, body },
      data: {
        title: String(title || ''),
        body: String(body || ''),
        type: String(type || 'notice'),
        postId: String(postId || ''),
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'prabhupadamrita_notices',
          sound: 'default',
        },
      },
    });
  } catch (err) {
    console.error('FCM send error:', err.message);
  }
}

app.get('/', (req, res) => res.json({ ok: true, service: 'Prabhupadamrita API' }));

app.get('/api/bootstrap', async (req, res) => {
  try {
    const [postsRes, usersRes, topTagsRes, topTopicsRes, notifRes, config, ads, topics] = await Promise.all([
      pool.query('SELECT * FROM posts ORDER BY created_at DESC'),
      pool.query('SELECT * FROM users ORDER BY updated_at DESC'),
      pool.query(`SELECT event_key, clicks FROM analytics_events WHERE event_type = 'tag' ORDER BY clicks DESC LIMIT 5`),
      pool.query(`SELECT event_key, clicks FROM analytics_events WHERE event_type = 'topic' ORDER BY clicks DESC LIMIT 5`),
      pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50'),
      getState('config', DEFAULT_CONFIG),
      getState('ads', DEFAULT_ADS),
      getState('topics', DEFAULT_TOPICS),
    ]);

    res.json({
      posts: postsRes.rows.map(mapRowToPost),
      users: usersRes.rows.map(mapRowToUser),
      topTags: topTagsRes.rows.map((r) => ({ tag: r.event_key, clicks: Number(r.clicks) })),
      topTopics: topTopicsRes.rows.map((r) => ({ topicId: r.event_key, clicks: Number(r.clicks) })),
      notifications: notifRes.rows,
      config: { ...DEFAULT_CONFIG, ...config },
      ads,
      topics,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Bootstrap error' });
  }
});

// ইউজার রেজিস্ট্রেশন বা একক ইউজার আপডেট (অ্যাডমিন ও ইউজার উভয়ের জন্য নিরাপদ)
app.put('/api/users/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const u = req.body || {};
    const existing = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    const prev = existing.rows[0] ? mapRowToUser(existing.rows[0]) : null;

    const merged = {
      id,
      name: u.name ?? prev?.name ?? '',
      username: u.username ?? prev?.username ?? '',
      email: u.email ?? prev?.email ?? '',
      password: u.password && String(u.password).length ? u.password : (prev?.password ?? ''),
      bio: u.bio ?? prev?.bio ?? '',
      avatar: u.avatar ?? prev?.avatar ?? '',
      blocked: typeof u.blocked === 'boolean' ? u.blocked : (prev?.blocked ?? false),
      customValues: u.customValues ?? prev?.customValues ?? {},
      folders: u.folders ?? prev?.folders ?? [],
    };

    await pool.query(
      `INSERT INTO users (id, name, username, email, password, bio, avatar, blocked, custom_values, folders, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,NOW())
       ON CONFLICT (id) DO UPDATE SET
         name = EXCLUDED.name,
         username = EXCLUDED.username,
         email = EXCLUDED.email,
         password = EXCLUDED.password,
         bio = EXCLUDED.bio,
         avatar = EXCLUDED.avatar,
         blocked = EXCLUDED.blocked,
         custom_values = EXCLUDED.custom_values,
         folders = EXCLUDED.folders,
         updated_at = NOW()`,
      [
        merged.id, merged.name, merged.username, merged.email, merged.password,
        merged.bio, merged.avatar, merged.blocked,
        JSON.stringify(merged.customValues), JSON.stringify(merged.folders),
      ]
    );
    res.json({ ok: true, user: merged });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'User update error' });
  }
});

// ক্লিক অ্যানালিটিক্স (ট্যাগ ও ক্যাটাগরি — টপ ৫)
app.post('/api/analytics/click', async (req, res) => {
  try {
    const { type, key } = req.body || {};
    if (!['tag', 'topic'].includes(type) || !key) {
      return res.status(400).json({ error: 'Invalid analytics payload' });
    }
    await pool.query(
      `INSERT INTO analytics_events (event_type, event_key, clicks)
       VALUES ($1, $2, 1)
       ON CONFLICT (event_type, event_key) DO UPDATE
       SET clicks = analytics_events.clicks + 1`,
      [type, String(key).trim()]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analytics error' });
  }
});

// ডিভাইস FCM টোকেন রেজিস্টার
app.post('/api/devices/register', async (req, res) => {
  try {
    const { token, userId, platform } = req.body || {};
    if (!token || !String(token).trim()) {
      return res.status(400).json({ error: 'Device token is required' });
    }
    await pool.query(
      `INSERT INTO device_tokens (token, user_id, platform, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (token) DO UPDATE
       SET user_id = COALESCE(EXCLUDED.user_id, device_tokens.user_id),
           platform = EXCLUDED.platform,
           updated_at = NOW()`,
      [String(token).trim(), userId || null, platform || 'android']
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Device token register error' });
  }
});

// নোটিফিকেশন পাঠানো ও তালিকা
app.get('/api/notifications', async (req, res) => {
  const r = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50');
  res.json(r.rows);
});

app.post('/api/notifications', async (req, res) => {
  try {
    const { title, body, type } = req.body || {};
    const id = `n_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`;
    const finalTitle = title || 'নতুন বার্তা';
    const finalBody = body || '';
    const finalType = type || 'notice';

    await pool.query(
      'INSERT INTO notifications (id, title, body, type) VALUES ($1,$2,$3,$4)',
      [id, finalTitle, finalBody, finalType]
    );
    await sendFcmNotice({ title: finalTitle, body: finalBody, type: finalType });
    res.status(201).json({ ok: true, id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Notification error' });
  }
});

// ফরগেট পাসওয়ার্ড: OTP পাঠানো (SMTP কনফিগ থাকলে আসল ইমেইলে যাবে)
app.post('/api/auth/request-otp', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const userRes = await pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [email]);
    if (!userRes.rows.length) return res.status(404).json({ error: 'এই ইমেইলে কোনো অ্যাকাউন্ট নেই' });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      `INSERT INTO password_otps (email, otp_code, expires_at)
       VALUES ($1,$2,$3)
       ON CONFLICT (email) DO UPDATE SET otp_code = EXCLUDED.otp_code, expires_at = EXCLUDED.expires_at`,
      [email, otp, expiresAt]
    );

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: email,
        subject: 'প্রভুপাদামৃত — পাসওয়ার্ড রিসেট OTP',
        text: `আপনার OTP কোড: ${otp} (১০ মিনিট পর্যন্ত বৈধ)।`,
      });
    }
    res.json({ ok: true, message: 'OTP পাঠানো হয়েছে' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'OTP পাঠাতে সমস্যা হয়েছে' });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    const row = await pool.query('SELECT * FROM password_otps WHERE email = $1', [email]);
    if (!row.rows.length || row.rows[0].otp_code !== otp || new Date(row.rows[0].expires_at) < new Date()) {
      return res.status(400).json({ error: 'OTP সঠিক নয় বা মেয়াদ শেষ' });
    }

    await pool.query('UPDATE users SET password = $1, updated_at = NOW() WHERE LOWER(email) = $2', [newPassword, email]);
    await pool.query('DELETE FROM password_otps WHERE email = $1', [email]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'পাসওয়ার্ড পরিবর্তন হয়নি' });
  }
});

// পোস্ট ও কনফিগ রাউট
app.post('/api/posts', async (req, res) => {
  try {
    const p = req.body;
    const id = p.id || `p_${DateTime.now ? Date.now() : Date.now()}`;
    const result = await pool.query(
      `INSERT INTO posts (id, title, content, topic_id, reference, author, tags, theme, thumbnail_url, post_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title, content = EXCLUDED.content, topic_id = EXCLUDED.topic_id,
         reference = EXCLUDED.reference, author = EXCLUDED.author, tags = EXCLUDED.tags,
         theme = EXCLUDED.theme, thumbnail_url = EXCLUDED.thumbnail_url, post_date = EXCLUDED.post_date
       RETURNING *`,
      [
        id, p.title || 'অমৃতবাণী', p.content || '', p.topicId || 't1',
        p.reference || 'শ্রীল প্রভুপাদ', p.author || 'শ্রীল প্রভুপাদ',
        JSON.stringify(Array.isArray(p.tags) ? p.tags : ['ভক্তিযোগ']),
        p.theme || 'gold', p.thumbnailUrl || '', p.date || '',
      ]
    );
    const notifId = `n_post_${id}`;
    const notifTitle = 'নতুন অমৃতবাণী প্রকাশিত';
    const notifBody = p.title || 'নতুন পোস্ট যুক্ত হয়েছে';
    await pool.query(
      `INSERT INTO notifications (id, title, body, type) VALUES ($1,$2,$3,'post') ON CONFLICT (id) DO NOTHING`,
      [notifId, notifTitle, notifBody]
    );
    await sendFcmNotice({ title: notifTitle, body: notifBody, type: 'post', postId: id });
    res.status(201).json(mapRowToPost(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Post save error' });
  }
});

app.delete('/api/posts/:id', async (req, res) => {
  await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
  res.json({ deleted: true, id: req.params.id });
});

for (const key of ['config', 'ads', 'topics']) {
  app.put(`/api/${key}`, async (req, res) => {
    try {
      await setState(key, req.body);
      res.json({ ok: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: `${key} save error` });
    }
  });
}

initDb().then(() => {
  initFcm();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});