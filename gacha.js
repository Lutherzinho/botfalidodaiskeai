// ============================================================
//  gacha.js — sistema de sorteio por peso
// ============================================================

// ── Tabelas de peso ──────────────────────────────────────────
// Normal:  common 73.3% | rare 22.0% | sr 3.7% | ur 1.0% | secret 0.06%
// Básico:  common 46.8% | rare 39.0% | sr 10.9% | ur 3.1% | secret 0.23%
function buildTable(weights) {
  let acc = 0;
  const table = weights.map(({ rarity, w }) => { acc += w; return { rarity, top: acc }; });
  return { table, total: acc };
}

const TABLES = {
  normal: buildTable([
    { rarity:'common', w:6000 },
    { rarity:'rare',   w:1800 },
    { rarity:'sr',     w:300  },
    { rarity:'ur',     w:80   },
    { rarity:'secret', w:5    },
  ]),
  basic: buildTable([
    { rarity:'common', w:3000 },
    { rarity:'rare',   w:2500 },
    { rarity:'sr',     w:700  },
    { rarity:'ur',     w:200  },
    { rarity:'secret', w:15   },
  ]),
};

const RARITY_ORDER = ['secret','ur','sr','rare','common'];

// Sorteia uma raridade usando a tabela de pesos
function rollRarity(tableKey='normal') {
  const { table, total } = TABLES[tableKey];
  const roll = Math.floor(Math.random() * total);
  for (const { rarity, top } of table) if (roll < top) return rarity;
  return 'common';
}

// Sorteia 1 carta de um array de cartas
// forceRarity: se passado, garante aquela raridade (bilhetes)
function drawOne(cards, tableKey='normal', forceRarity=null) {
  if (!cards || !cards.length) return null;
  const target = forceRarity || rollRarity(tableKey);
  let pool = cards.filter(c => c.rarity === target);

  // Fallback: raridade abaixo caso não exista no pool
  if (!pool.length) {
    let idx = RARITY_ORDER.indexOf(target);
    while (!pool.length && idx < RARITY_ORDER.length - 1) {
      idx++;
      pool = cards.filter(c => c.rarity === RARITY_ORDER[idx]);
    }
  }
  if (!pool.length) pool = cards;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Sorteia N cartas (para abertura de pacote)
function drawMany(cards, n=5, tableKey='normal') {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    const c = drawOne(cards, tableKey);
    if (c) drawn.push(c);
  }
  return drawn;
}

// ── Constantes de apresentação ───────────────────────────────
const EMOJI  = { common:'⚪', rare:'🔵', sr:'⭐', ur:'💎', secret:'🌟' };
const LABEL  = { common:'Comum', rare:'Rara', sr:'Super Rara', ur:'Ultra Rara', secret:'Secreta' };
const BADGE  = { common:'C', rare:'R', sr:'SR', ur:'UR', secret:'SEC' };
const COLOR  = { common:0x888888, rare:0x4499ff, sr:0xffcc00, ur:0xff44cc, secret:0xff1144 };

module.exports = { rollRarity, drawOne, drawMany, EMOJI, LABEL, BADGE, COLOR, RARITY_ORDER };
