// ============================================================
//  database.js — banco de dados SQLite unificado
// ============================================================
const Database = require('better-sqlite3');
const path     = require('path');

const db = new Database(path.join(__dirname, 'ygo.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Cria tabelas ─────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS packs (
    id             TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    image_url      TEXT DEFAULT '',
    cards_per_pack INTEGER DEFAULT 5
  );

  CREATE TABLE IF NOT EXISTS cards (
    id          TEXT PRIMARY KEY,
    pack_id     TEXT NOT NULL REFERENCES packs(id) ON DELETE CASCADE,
    name        TEXT NOT NULL,
    image_url   TEXT DEFAULT '',
    rarity      TEXT NOT NULL CHECK(rarity IN ('common','rare','sr','ur','secret')),
    description TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS collection (
    user_id  TEXT NOT NULL,
    card_id  TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
    quantity INTEGER DEFAULT 1,
    PRIMARY KEY (user_id, card_id)
  );

  CREATE TABLE IF NOT EXISTS tickets (
    user_id  TEXT NOT NULL,
    type     TEXT NOT NULL,
    quantity INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, type)
  );
`);

// ── Popula banco vazio com pacote de exemplo ─────────────────
if (db.prepare('SELECT COUNT(*) as n FROM packs').get().n === 0) {
  db.prepare('INSERT INTO packs(id,name,image_url,cards_per_pack) VALUES(?,?,?,?)')
    .run('classic','Duel Monsters Classic','',5);

  const ins = db.prepare('INSERT INTO cards(id,pack_id,name,image_url,rarity,description) VALUES(?,?,?,?,?,?)');
  [
    ['dm_blueyes', 'classic','Blue-Eyes White Dragon',   '','ur',    'O mais poderoso dragão de batalha.'],
    ['dm_darkmag', 'classic','Dark Magician',            '','ur',    'O mago supremo em ataque e defesa.'],
    ['dm_exodia',  'classic','Exodia, o Proibido',       '','secret','Vitória imediata ao reunir as 5 peças.'],
    ['dm_skull',   'classic','Summoned Skull',           '','sr',    'Um demônio devastador.'],
    ['dm_redeyes', 'classic','Red-Eyes Black Dragon',    '','sr',    'Um dragão de enorme potencial.'],
    ['dm_reborn',  'classic','Monster Reborn',           '','rare',  'Especial Summon: ressuscite um monstro.'],
    ['dm_darkhole','classic','Dark Hole',                '','rare',  'Destrói todos os monstros em campo.'],
    ['dm_change',  'classic','Change of Heart',          '','rare',  'Controle 1 monstro do oponente.'],
    ['dm_celtic',  'classic','Celtic Guardian',          '','common','Guerreiro élfico de espada afiada.'],
    ['dm_kuriboh', 'classic','Kuriboh',                  '','common','Cancela o dano de batalha uma vez.'],
    ['dm_beaver',  'classic','Beaver Warrior',           '','common','Lutador das planícies.'],
    ['dm_giant',   'classic','Giant Soldier of Stone',   '','common','Defensor de pedra inabalável.'],
    ['dm_dragon1', 'classic','Winged Dragon, Guardian',  '','common','Dragão alado guardião.'],
  ].forEach(r => ins.run(...r));
  console.log('🃏 Banco populado com pacote de exemplo!');
}

// ── PACOTES ──────────────────────────────────────────────────
const getPacks     = ()   => db.prepare('SELECT * FROM packs').all();
const getPack      = id   => db.prepare('SELECT * FROM packs WHERE id=?').get(id);
const getPackCards = pid  => db.prepare('SELECT * FROM cards WHERE pack_id=? ORDER BY CASE rarity WHEN \'secret\' THEN 1 WHEN \'ur\' THEN 2 WHEN \'sr\' THEN 3 WHEN \'rare\' THEN 4 ELSE 5 END, name').all(pid);

function upsertPack({ id, name, imageUrl, cardsPerPack }) {
  db.prepare(`
    INSERT INTO packs(id,name,image_url,cards_per_pack) VALUES(?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, image_url=excluded.image_url, cards_per_pack=excluded.cards_per_pack
  `).run(id, name, imageUrl||'', cardsPerPack||5);
}

const deletePack = id => db.prepare('DELETE FROM packs WHERE id=?').run(id);

// ── CARTAS ───────────────────────────────────────────────────
const getCard = id => db.prepare('SELECT * FROM cards WHERE id=?').get(id);

const getAllCards = () => db.prepare(`
  SELECT c.*, p.name as pack_name FROM cards c JOIN packs p ON p.id=c.pack_id
  ORDER BY CASE c.rarity WHEN 'secret' THEN 1 WHEN 'ur' THEN 2 WHEN 'sr' THEN 3 WHEN 'rare' THEN 4 ELSE 5 END, c.name
`).all();

function upsertCard({ id, packId, name, imageUrl, rarity, description }) {
  db.prepare(`
    INSERT INTO cards(id,pack_id,name,image_url,rarity,description) VALUES(?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name, pack_id=excluded.pack_id, image_url=excluded.image_url,
      rarity=excluded.rarity, description=excluded.description
  `).run(id, packId, name, imageUrl||'', rarity, description||'');
}

const deleteCard = id => db.prepare('DELETE FROM cards WHERE id=?').run(id);

// ── COLEÇÃO ──────────────────────────────────────────────────
// Retorna lista de cartas que o usuário possui com campo "quantity"
const getUserCollection = uid => db.prepare(`
  SELECT c.*, col.quantity FROM collection col
  JOIN cards c ON c.id=col.card_id WHERE col.user_id=?
  ORDER BY CASE c.rarity WHEN 'secret' THEN 1 WHEN 'ur' THEN 2 WHEN 'sr' THEN 3 WHEN 'rare' THEN 4 ELSE 5 END, c.name
`).all(uid);

const getCollectionByRarity = (uid, rarity) => db.prepare(`
  SELECT c.*, col.quantity FROM collection col
  JOIN cards c ON c.id=col.card_id WHERE col.user_id=? AND c.rarity=? ORDER BY c.name
`).all(uid, rarity);

// Retorna {rarity, uniq, total} por raridade
const getCollectionStats = uid => db.prepare(`
  SELECT c.rarity,
    COUNT(DISTINCT c.id) as uniq,
    SUM(col.quantity) as total
  FROM collection col JOIN cards c ON c.id=col.card_id
  WHERE col.user_id=? GROUP BY c.rarity
`).all(uid);

const addToCollection = (uid, cardId) => db.prepare(`
  INSERT INTO collection(user_id,card_id,quantity) VALUES(?,?,1)
  ON CONFLICT(user_id,card_id) DO UPDATE SET quantity=quantity+1
`).run(uid, cardId);

// ── BILHETES ─────────────────────────────────────────────────
function getTickets(uid) {
  const rows = db.prepare('SELECT type,quantity FROM tickets WHERE user_id=?').all(uid);
  const map  = { basic:0, common:0, rare:0, sr:0, ur:0, secret:0, full:0 };
  rows.forEach(r => { map[r.type] = r.quantity; });
  return map;
}

const getTicket = (uid, type) => {
  const r = db.prepare('SELECT quantity FROM tickets WHERE user_id=? AND type=?').get(uid, type);
  return r ? r.quantity : 0;
};

const addTicket = (uid, type, amount=1) => db.prepare(`
  INSERT INTO tickets(user_id,type,quantity) VALUES(?,?,?)
  ON CONFLICT(user_id,type) DO UPDATE SET quantity=quantity+?
`).run(uid, type, amount, amount);

function consumeTicket(uid, type) {
  const r = db.prepare('SELECT quantity FROM tickets WHERE user_id=? AND type=?').get(uid, type);
  if (!r || r.quantity <= 0) return false;
  db.prepare('UPDATE tickets SET quantity=quantity-1 WHERE user_id=? AND type=?').run(uid, type);
  return true;
}

module.exports = {
  // Pacotes
  getPacks, getPack, getPackCards, upsertPack, deletePack,
  // Cartas
  getCard, getAllCards, upsertCard, deleteCard,
  // Coleção
  getUserCollection, getCollectionByRarity, getCollectionStats, addToCollection,
  // Bilhetes
  getTickets, getTicket, addTicket, consumeTicket,
};

// ── GESTÃO DE COLEÇÃO (admin) ────────────────────────────────

// Remove 1 cópia de uma carta específica de um usuário
// Retorna 'removed' | 'zeroed' (quantidade chegou a 0) | 'notfound'
function removeCardFromUser(userId, cardId, amount = 1) {
  const row = db.prepare(
    'SELECT quantity FROM collection WHERE user_id=? AND card_id=?'
  ).get(userId, cardId);
  if (!row) return 'notfound';
  if (row.quantity <= amount) {
    db.prepare('DELETE FROM collection WHERE user_id=? AND card_id=?').run(userId, cardId);
    return 'zeroed';
  }
  db.prepare('UPDATE collection SET quantity=quantity-? WHERE user_id=? AND card_id=?')
    .run(amount, userId, cardId);
  return 'removed';
}

// Reseta toda a coleção de um usuário
const resetUserCollection = userId =>
  db.prepare('DELETE FROM collection WHERE user_id=?').run(userId);

// Reseta todos os bilhetes de um usuário
const resetUserTickets = userId =>
  db.prepare('DELETE FROM tickets WHERE user_id=?').run(userId);

// Dá uma carta específica a um usuário (N cópias)
const giveCardToUser = (userId, cardId, amount = 1) =>
  db.prepare(`
    INSERT INTO collection(user_id,card_id,quantity) VALUES(?,?,?)
    ON CONFLICT(user_id,card_id) DO UPDATE SET quantity=quantity+?
  `).run(userId, cardId, amount, amount);

// Retorna quantas cópias um usuário tem de uma carta específica
const getUserCardCount = (userId, cardId) => {
  const r = db.prepare(
    'SELECT quantity FROM collection WHERE user_id=? AND card_id=?'
  ).get(userId, cardId);
  return r ? r.quantity : 0;
};

// ── RANKING DE COLEÇÃO (para /top) ───────────────────────────
// Valor em pontos por raridade (define quem tem coleção "mais valiosa")
const RARITY_POINTS = { common: 1, rare: 5, sr: 20, ur: 100, secret: 1000 };

// Retorna o ranking dos N usuários com mais pontos na coleção
// Retorna array de { user_id, points, total_cards, unique_cards }
function getCollectionRanking(limit = 10) {
  // Calcula pontos dinamicamente para cada usuário
  const rows = db.prepare(`
    SELECT
      col.user_id,
      SUM(col.quantity) AS total_cards,
      COUNT(DISTINCT col.card_id) AS unique_cards,
      SUM(col.quantity * CASE c.rarity
        WHEN 'secret' THEN 1000
        WHEN 'ur'     THEN 100
        WHEN 'sr'     THEN 20
        WHEN 'rare'   THEN 5
        ELSE 1
      END) AS points
    FROM collection col
    JOIN cards c ON c.id = col.card_id
    GROUP BY col.user_id
    ORDER BY points DESC
    LIMIT ?
  `).all(limit);
  return rows;
}

// Retorna a posição de um usuário específico no ranking
function getUserRankPosition(userId) {
  const all = db.prepare(`
    SELECT user_id,
      SUM(quantity * CASE (SELECT rarity FROM cards WHERE id=card_id)
        WHEN 'secret' THEN 1000 WHEN 'ur' THEN 100 WHEN 'sr' THEN 20 WHEN 'rare' THEN 5 ELSE 1
      END) AS points
    FROM collection GROUP BY user_id ORDER BY points DESC
  `).all();
  const idx = all.findIndex(r => r.user_id === userId);
  return idx >= 0 ? { position: idx + 1, points: all[idx].points, total: all.length } : null;
}

// Adiciona as novas funções ao module.exports
Object.assign(module.exports, {
  removeCardFromUser,
  resetUserCollection,
  resetUserTickets,
  giveCardToUser,
  getUserCardCount,
  getCollectionRanking,
  getUserRankPosition,
  RARITY_POINTS,
});

// Remove TODOS os bilhetes de um tipo específico de um usuário
const removeAllTicketsOfType = (userId, type) =>
  db.prepare('UPDATE tickets SET quantity=0 WHERE user_id=? AND type=?').run(userId, type);

Object.assign(module.exports, { removeAllTicketsOfType });
