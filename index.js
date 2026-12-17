require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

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

const DEFAULT_USERS = [
  {
    id: 'u1',
    name: 'অর্জুন দাস',
    username: 'arjun_das',
    email: 'arjun@iskcon.org',
    password: '123',
    bio: 'শ্রীল প্রভুপাদের গ্রন্থ পাঠ ও জপ অনুশীলন করছি।',
    avatar: '',
    blocked: false,
    customValues: {
      cpf1: 'অর্জুন কৃষ্ণ দাস',
      cpf2: 'ঢাকা মন্দির',
    },
    folders: [
      { id: 'f1', name: 'প্রিয় বাণী', postIds: [] },
    ],
  },
];

const DEFAULT_CONFIG = {
  appName: 'প্রভুপাদামৃতসূধা',
  subtitle: 'শ্রীল প্রভুপাদের অমৃতবাণী ও ভক্তিদর্শন',
  logoType: 'svg',
  logoUrl: '',
  popularTags: ['ভক্তিযোগ', 'কৃষ্ণপ্রেম', 'ভাগবত', 'গীতা', 'জপ', 'গুরুতত্ত্ব'],
  dynamicMenus: [
    { id: 'dm1', label: 'গীতা পাঠ', targetTopic: 'ভগবদ্গীতা সার' },
  ],
  customProfileFields: [
    { id: 'cpf1', label: 'দীক্ষা নাম (যদি থাকে)', placeholder: 'যেমন: কৃষ্ণ দাস' },
    { id: 'cpf2', label: 'নিকটস্থ ইসকন মন্দির', placeholder: 'যেমন: স্বামীবাগ আশ্রম, ঢাকা' },
  ],
  heroSlides: [
    {
      id: 's1',
      title: 'শ্রীল প্রভুপাদের নিত্য অমৃতবাণী',
      subtitle: 'প্রতিদিন ভগবদ্গীতা ও শ্রীমদ্ভাগবতের চিন্ময় জ্ঞান পাঠ করুন',
      theme: 'gold',
      imageUrl: '',
    },
    {
      id: 's2',
      title: 'হরে কৃষ্ণ মহামন্ত্র সংকীর্তন',
      subtitle: 'কলিযুগে আত্মশুদ্ধি ও পরম শান্তি লাভের একমাত্র উপায়',
      theme: 'saffron',
      imageUrl: '',
    },
    {
      id: 's3',
      title: 'শুদ্ধ ভক্তিযোগ ও সাধুসঙ্গ',
      subtitle: 'কৃষ্ণভাবনামৃত অনুশীলনের মাধ্যমে জীবনকে সার্থক করুন',
      theme: 'vrindavan',
      imageUrl: '',
    },
  ],
  legalPages: {
    about: {
      title: 'আমাদের সম্পর্কে',
      content: '‘প্রভুপাদামৃতসূধা’ হলো শ্রীল প্রভুপাদের অমৃতময় বাণী, প্রবচন ও গ্রন্থসার প্রচারের প্ল্যাটফর্ম।',
    },
    contact: {
      title: 'যোগাযোগ',
      content: 'ইমেইল: contact.provash@gmail.com',
    },
    terms: {
      title: 'টার্মস অ্যান্ড কন্ডিশন',
      content: '১. প্রকাশিত উদ্ধৃতি ও প্রবচন BBT গ্রন্থসমূহ থেকে সংগৃহীত।',
    },
    privacy: {
      title: 'গোপনীয় নীতি',
      content: '১. আমরা শুধুমাত্র অ্যাকাউন্ট ও ফেভারিট সংরক্ষণের জন্য প্রয়োজনীয় তথ্য ব্যবহার করি।',
    },
    disclaimer: {
      title: 'ডিসক্লেইমার',
      content: 'সব তথ্য শিক্ষামূলক ও ভক্তিমূলক অনুশীলনের জন্য প্রদত্ত।',
    },
    support: {
      title: 'সাপোর্ট',
      content: 'সহায়তার জন্য ইমেইল করুন: contact.provash@gmail.com',
    },
  },
  developer: {
    name: 'ভক্তিবেদান্ত টেক সেবা টিম',
    role: 'মোবাইল ও ওয়েব অ্যাপ ডেভেলপার',
    avatar: '',
    bio: 'শ্রীল প্রভুপাদের গ্রন্থ ও অমৃতবাণী আধুনিক প্রযুক্তির মাধ্যমে পৌঁছে দেওয়ার প্রয়াস।',
    skills: 'Flutter, Node.js, PostgreSQL, UI/UX Design',
    mission: '“গ্রন্থ বিতরণই আমার প্রাণ।” — শ্রীল প্রভুপাদ',
    email: 'contact.provash@gmail.com',
    phone: '+880 1700-000000',
    website: 'contact.provash@gmail.com',
    social: 'facebook.com/prabhupadamrita',
    version: 'v2.6.0',
  },
};

const DEFAULT_ADS = {
  banner: {
    key: 'banner',
    name: '১. ব্যানার অ্যাড (Banner Ad)',
    enabled: true,
    dailyCap: 25,
    intervalMin: 1,
    afterPosts: 2,
    position: 'bottom',
    pages: ['home', 'topics', 'search'],
    title: 'শ্রীমদ্ভগবদ্গীতা যথাযথ — ইসকন বুক স্টোর',
    cta: 'সংগ্রহ করুন',
    shownToday: 0,
  },
  native: {
    key: 'native',
    name: '২. নেটিভ ইন-ফিড অ্যাড (Native Ad)',
    enabled: true,
    dailyCap: 20,
    intervalMin: 0,
    afterPosts: 2,
    position: 'feed',
    pages: ['home'],
    title: 'শুদ্ধ বৃন্দাবন তুলসী জপমালা ও কাউন্টার',
    cta: 'বিস্তারিত দেখুন',
    shownToday: 0,
  },
  interstitial: {
    key: 'interstitial',
    name: '৩. ইন্টারস্টিশিয়াল অ্যাড (Interstitial)',
    enabled: false,
    dailyCap: 5,
    intervalMin: 5,
    afterPosts: 2,
    position: 'transition',
    pages: ['topics', 'reader'],
    title: 'ইসকন মায়াপুর চ্যারিটি ও অন্নদান সেবা',
    cta: 'সেবায় যুক্ত হোন',
    shownToday: 0,
  },
  rewarded: {
    key: 'rewarded',
    name: '৪. রিওয়ার্ডেড ভিডিও অ্যাড (Rewarded)',
    enabled: false,
    dailyCap: 5,
    intervalMin: 10,
    afterPosts: 2,
    position: 'modal',
    pages: ['profile'],
    title: 'বিশেষ কীর্তন অডিও আনলক করুন',
    cta: 'ভিডিও দেখুন',
    shownToday: 0,
  },
  appOpen: {
    key: 'appOpen',
    name: '৫. অ্যাপ ওপেন অ্যাড (App Open Ad)',
    enabled: false,
    dailyCap: 4,
    intervalMin: 15,
    afterPosts: 2,
    position: 'startup',
    pages: ['home'],
    title: 'প্রভুপাদামৃতসূধা — আধ্যাত্মিক জ্ঞানভাণ্ডার',
    cta: 'প্রবেশ করুন',
    shownToday: 0,
  },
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

  for (const [key, val] of [
    ['config', DEFAULT_CONFIG],
    ['ads', DEFAULT_ADS],
    ['topics', DEFAULT_TOPICS],
    ['users', DEFAULT_USERS],
  ]) {
    await pool.query(
      `INSERT INTO app_state (state_key, state_value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (state_key) DO NOTHING`,
      [key, JSON.stringify(val)]
    );
  }

  console.log('PostgreSQL tables ready');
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

app.get('/', (req, res) => {
  res.json({ ok: true, service: 'Prabhupadamrita API' });
});

app.get('/api/bootstrap', async (req, res) => {
  try {
    const postsRes = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
    const [config, ads, topics, users] = await Promise.all([
      getState('config', DEFAULT_CONFIG),
      getState('ads', DEFAULT_ADS),
      getState('topics', DEFAULT_TOPICS),
      getState('users', DEFAULT_USERS),
    ]);
    res.json({
      posts: postsRes.rows.map(mapRowToPost),
      config,
      ads,
      topics,
      users,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Bootstrap error' });
  }
});

app.get('/api/posts', async (req, res) => {
  try {
    const postsRes = await pool.query('SELECT * FROM posts ORDER BY created_at DESC');
    res.json(postsRes.rows.map(mapRowToPost));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Posts fetch error' });
  }
});

app.post('/api/posts', async (req, res) => {
  try {
    const p = req.body;
    const id = p.id || `p_${Date.now()}`;
    const result = await pool.query(
      `INSERT INTO posts (
        id, title, content, topic_id, reference, author, tags, theme, thumbnail_url, post_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        content = EXCLUDED.content,
        topic_id = EXCLUDED.topic_id,
        reference = EXCLUDED.reference,
        author = EXCLUDED.author,
        tags = EXCLUDED.tags,
        theme = EXCLUDED.theme,
        thumbnail_url = EXCLUDED.thumbnail_url,
        post_date = EXCLUDED.post_date
      RETURNING *`,
      [
        id,
        p.title || 'অমৃতবাণী',
        p.content || '',
        p.topicId || 't1',
        p.reference || 'শ্রীল প্রভুপাদ',
        p.author || 'শ্রীল প্রভুপাদ',
        JSON.stringify(Array.isArray(p.tags) ? p.tags : ['ভক্তিযোগ']),
        p.theme || 'gold',
        p.thumbnailUrl || '',
        p.date || '১৪ ডিসেম্বর, ২০২৬',
      ]
    );
    res.status(201).json(mapRowToPost(result.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Post save error' });
  }
});

app.delete('/api/posts/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Post delete error' });
  }
});

app.put('/api/config', async (req, res) => {
  try {
    await setState('config', req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Config save error' });
  }
});

app.put('/api/ads', async (req, res) => {
  try {
    await setState('ads', req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ads save error' });
  }
});

app.put('/api/topics', async (req, res) => {
  try {
    await setState('topics', req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Topics save error' });
  }
});

app.put('/api/users', async (req, res) => {
  try {
    await setState('users', req.body);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Users save error' });
  }
});

initDb().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});