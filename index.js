// ============================================================
//  index.js — bot principal
// ============================================================

const {
  Client, GatewayIntentBits, Collection,
  REST, Routes, Events,
} = require('discord.js');
const fs     = require('fs');
const path   = require('path');
const config = require('./config.json');

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// ── Carrega todos os arquivos de comando ─────────────────────
client.commands = new Collection();
const commandsDir = path.join(__dirname, 'commands');
const cmdFiles    = fs.readdirSync(commandsDir).filter(f => f.endsWith('.js'));

const slashData = [];
for (const file of cmdFiles) {
  const mod  = require(path.join(commandsDir, file));
  const list = Array.isArray(mod) ? mod : [mod];
  for (const cmd of list) {
    if (cmd?.data?.name) {
      client.commands.set(cmd.data.name, cmd);
      slashData.push(cmd.data.toJSON());
    }
  }
}

// ── Bot pronto ───────────────────────────────────────────────
client.once(Events.ClientReady, async () => {
  console.log(`✅ Bot online: ${client.user.tag}`);
  console.log(`📋 ${slashData.length} comandos carregados`);

  const rest = new REST({ version: '10' }).setToken(config.token);
  try {
    await rest.put(Routes.applicationCommands(client.user.id), { body: slashData });
    console.log('✅ Comandos slash registrados!');
  } catch (err) {
    console.error('❌ Erro ao registrar comandos:', err);
  }
});

// ── Responde a interações ────────────────────────────────────
client.on(Events.InteractionCreate, async interaction => {

  // ── Comando slash ──
  if (interaction.isChatInputCommand()) {
    const cmd = client.commands.get(interaction.commandName);
    if (!cmd) return;
    try {
      await cmd.execute(interaction);
    } catch (err) {
      console.error(`❌ Erro em /${interaction.commandName}:`, err);
      const msg = { content: '❌ Erro ao executar o comando.', flags: 64 };
      if (interaction.replied || interaction.deferred) interaction.followUp(msg).catch(() => {});
      else interaction.reply(msg).catch(() => {});
    }
  }

  // ── Select menu ──
  // customId formato: "nomeComando:tipo:..." (ex: "roll:pack", "pack:select", "useticket:sr")
  if (interaction.isStringSelectMenu()) {
    const cmdName = interaction.customId.split(':')[0];
    const cmd     = client.commands.get(cmdName);
    if (cmd?.handleSelect) {
      try { await cmd.handleSelect(interaction); }
      catch (err) {
        console.error('❌ Erro no select:', err);
        interaction.update({ content: '❌ Erro interno.', components: [] }).catch(() => {});
      }
    }
  }

  // ── Botões ──
  // customId formato: "nomeComando:acao:..." (ex: "colecao:next:123:2")
  if (interaction.isButton()) {
    const cmdName = interaction.customId.split(':')[0];
    const cmd     = client.commands.get(cmdName);
    if (cmd?.handleButton) {
      try { await cmd.handleButton(interaction); }
      catch (err) {
        console.error('❌ Erro no botão:', err);
        interaction.update({ content: '❌ Erro interno.', components: [] }).catch(() => {});
      }
    }
  }
});

client.login(config.token);
