const express = require('express');
const path = require('path');

let Database;
try {
  Database = require('better-sqlite3');
} catch (e) {
  console.error('better-sqlite3 未安装，请执行: npm install');
  process.exit(1);
}

const app = express();
const dataDir = process.env.DATA_DIR || __dirname;
const dbPath = path.join(dataDir, 'habits.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
  CREATE TABLE IF NOT EXISTS completions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
    UNIQUE(habit_id, date)
  );
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getToday() {
  return new Date().toLocaleDateString('en-CA');
}

app.get('/api/habits', (req, res) => {
  const today = getToday();
  const habits = db.prepare(`
    SELECT
      h.id, h.name, h.created_at,
      CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END as completed_today,
      (SELECT COUNT(*) FROM completions WHERE habit_id = h.id) as total_count
    FROM habits h
    LEFT JOIN completions c ON c.habit_id = h.id AND c.date = ?
    ORDER BY h.id ASC
  `).all(today);
  res.json(habits);
});

app.post('/api/habits', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: '习惯名称不能为空' });
  }
  const result = db.prepare('INSERT INTO habits (name) VALUES (?)').run(name.trim());
  const habit = db.prepare('SELECT * FROM habits WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...habit, completed_today: 0, total_count: 0 });
});

app.delete('/api/habits/:id', (req, res) => {
  const { id } = req.params;
  const deleteCompletions = db.prepare('DELETE FROM completions WHERE habit_id = ?');
  const deleteHabit = db.prepare('DELETE FROM habits WHERE id = ?');
  const transaction = db.transaction(() => {
    deleteCompletions.run(id);
    deleteHabit.run(id);
  });
  transaction();
  res.json({ success: true });
});

app.post('/api/habits/:id/toggle', (req, res) => {
  const { id } = req.params;
  const today = getToday();
  const existing = db.prepare('SELECT id FROM completions WHERE habit_id = ? AND date = ?').get(id, today);
  if (existing) {
    db.prepare('DELETE FROM completions WHERE id = ?').run(existing.id);
    res.json({ completed: false });
  } else {
    db.prepare('INSERT INTO completions (habit_id, date) VALUES (?, ?)').run(id, today);
    res.json({ completed: true });
  }
});

app.get('/api/completions', (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - days + 1);
  const startStr = start.toLocaleDateString('en-CA');
  const completions = db.prepare(`
    SELECT c.habit_id, c.date
    FROM completions c
    JOIN habits h ON h.id = c.habit_id
    WHERE c.date >= ?
    ORDER BY c.habit_id, c.date
  `).all(startStr);
  res.json(completions);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('✅ 习惯打卡已启动，端口: ' + PORT);
});
