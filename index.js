require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Events,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ChannelType,
  ActivityType,
  StringSelectMenuBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const fs = require('fs');
const cron = require('node-cron');
const http = require('http');

const BOT_DEVS = (process.env.BOT_DEVS || '').split(',').map(id => id.trim()).filter(Boolean);
const SUPPORT_GUILD_ID = (process.env.SUPPORT_GUILD_ID || '').trim() || null;
const EMOJIS = {
  win: '<:cipher_win:1580687292798992544>',
  play: '<:cipher_play:1580687290928341204>',
  crown: '<:cipher_crown:1580687284204998837>',
  leaderboard: '<:cipher_leaderboard:1580687286734036992>',
  logo: '<:cipher_logo:1580687288818733236>'
};
const BOT_STATUSES = [
  '🎮 Cracking ciphers...',
  '🧩 Thinking of a word...',
  '❄️ Feeling a bit wintery',
  '🔐 Every word is a code',
  '💭 Lost in thought...',
  '🎯 Waiting for your next guess',
  '📦 Wondering what\'s in the next box',
  '⭐ Counting stars and streaks',
  '🌙 Late night ciphering',
  '⚡ Boosting the signal',
  '🧠 Learning new words',
  '🎲 Random thought: guess faster',
  '🎄 Winter Holidays are here',
  '🏆 Chasing the leaderboard',
  '👀 Watching your guesses'
];

const ACHIEVEMENTS = [
  { id: 'first_play', name: 'First Steps', desc: 'Play your first game', emoji: '🎮', type: 'gamesPlayed', target: 1, title: null },
  { id: 'play_10', name: 'Getting Started', desc: 'Play 10 games', emoji: '🎯', type: 'gamesPlayed', target: 10, title: null },
  { id: 'play_50', name: 'Regular', desc: 'Play 50 games', emoji: '🕹️', type: 'gamesPlayed', target: 50, title: null },
  { id: 'play_100', name: 'Dedicated', desc: 'Play 100 games', emoji: '🎲', type: 'gamesPlayed', target: 100, title: 'Century Player' },
  { id: 'play_500', name: 'Legend', desc: 'Play 500 games', emoji: '👑', type: 'gamesPlayed', target: 500, title: 'Game Legend' },
  { id: 'first_win', name: 'First Win', desc: 'Win your first game', emoji: '✅', type: 'wins', target: 1, title: null },
  { id: 'win_10', name: 'Winner', desc: 'Win 10 games', emoji: '🏆', type: 'wins', target: 10, title: null },
  { id: 'win_50', name: 'Champion', desc: 'Win 50 games', emoji: '🥇', type: 'wins', target: 50, title: 'Champion' },
  { id: 'win_100', name: 'Dominator', desc: 'Win 100 games', emoji: '💪', type: 'wins', target: 100, title: 'Dominator' },
  { id: 'win_500', name: 'Conqueror', desc: 'Win 500 games', emoji: '👑', type: 'wins', target: 500, title: 'Conqueror' },
  { id: 'first_guess_1', name: 'Sharp Eye', desc: 'Win on the first guess', emoji: '🎯', type: 'firstGuessWins', target: 1, title: null },
  { id: 'first_guess_10', name: 'Sharpshooter', desc: 'Win 10 games on the first guess', emoji: '🎪', type: 'firstGuessWins', target: 10, title: null },
  { id: 'first_guess_50', name: 'Perfect Aim', desc: 'Win 50 games on the first guess', emoji: '🎖️', type: 'firstGuessWins', target: 50, title: 'Perfect Aim' },
  { id: 'streak_3', name: 'Hot Streak', desc: 'Win 3 games in a row', emoji: '🔥', type: 'winStreak', target: 3, title: null },
  { id: 'streak_10', name: 'Blazing', desc: 'Win 10 games in a row', emoji: '⚡', type: 'winStreak', target: 10, title: 'Blazing' },
  { id: 'streak_20', name: 'Unstoppable', desc: 'Win 20 games in a row', emoji: '🚀', type: 'winStreak', target: 20, title: 'Unstoppable' },
  { id: 'points_100', name: 'First Coins', desc: 'Collect 100 points', emoji: '💵', type: 'totalPoints', target: 100, title: null },
  { id: 'points_1000', name: 'Collector', desc: 'Collect 1,000 points', emoji: '🏦', type: 'totalPoints', target: 1000, title: null },
  { id: 'points_5000', name: 'Wealthy', desc: 'Collect 5,000 points', emoji: '💎', type: 'totalPoints', target: 5000, title: 'Wealthy' },
  { id: 'points_10000', name: 'Tycoon', desc: 'Collect 10,000 points', emoji: '👑', type: 'totalPoints', target: 10000, title: 'Tycoon' },
  { id: 'first_box', name: 'First Box', desc: 'Open your first box', emoji: '📦', type: 'boxesOpened', target: 1, title: null },
  { id: 'boxes_50', name: 'Box Opener', desc: 'Open 50 boxes', emoji: '🎁', type: 'boxesOpened', target: 50, title: 'Box Opener' },
  { id: 'boxes_100', name: 'Box Factory', desc: 'Open 100 boxes', emoji: '🏭', type: 'boxesOpened', target: 100, title: 'Box Factory' },
  { id: 'first_boost', name: 'First Boost', desc: 'Use a boost for the first time', emoji: '⚡', type: 'boostsUsed', target: 1, title: null },
  { id: 'boosts_50', name: 'Boost Addict', desc: 'Use 50 boosts', emoji: '🎰', type: 'boostsUsed', target: 50, title: 'Boost Addict' },
  { id: 'level_5', name: 'Level 5', desc: 'Reach level 5', emoji: '⭐', type: 'level', target: 5, title: null },
  { id: 'level_10', name: 'Level 10', desc: 'Reach level 10', emoji: '🌟', type: 'level', target: 10, title: 'Level 10' },
  { id: 'level_25', name: 'Level 25', desc: 'Reach level 25', emoji: '💫', type: 'level', target: 25, title: 'Level 25' },
  { id: 'level_50', name: 'Level 50', desc: 'Reach level 50', emoji: '✨', type: 'level', target: 50, title: 'Level 50' },
  { id: 'title_5', name: 'Title Collector', desc: 'Collect 5 different titles', emoji: '🎖️', type: 'titlesCount', target: 5, title: null },
  { id: 'title_10', name: 'Title Master', desc: 'Collect 10 different titles', emoji: '🏅', type: 'titlesCount', target: 10, title: null },
  { id: 'feedback_1', name: 'Feedback Giver', desc: 'Send feedback for the first time', emoji: '💬', type: 'feedbackSent', target: 1, title: null },
  { id: 'play_1000', name: 'Grandmaster', desc: 'Play 1,000 games', emoji: '🌟', type: 'gamesPlayed', target: 1000, title: 'Grandmaster' },
  { id: 'play_2500', name: 'Timeless', desc: 'Play 2,500 games', emoji: '⏳', type: 'gamesPlayed', target: 2500, title: 'Timeless' },
  { id: 'play_5000', name: 'Eternal', desc: 'Play 5,000 games', emoji: '♾️', type: 'gamesPlayed', target: 5000, title: 'Eternal' },
  { id: 'win_1000', name: 'Ascended', desc: 'Win 1,000 games', emoji: '🌠', type: 'wins', target: 1000, title: 'Ascended' },
  { id: 'win_2500', name: 'Immortal', desc: 'Win 2,500 games', emoji: '👑', type: 'wins', target: 2500, title: 'Immortal' },
  { id: 'first_guess_100', name: 'Flawless', desc: 'Win 100 games on the first guess', emoji: '💎', type: 'firstGuessWins', target: 100, title: 'Flawless' },
  { id: 'first_guess_250', name: 'Psychic', desc: 'Win 250 games on the first guess', emoji: '🔮', type: 'firstGuessWins', target: 250, title: 'Psychic' },
  { id: 'streak_30', name: 'Invincible', desc: 'Win 30 games in a row', emoji: '👑', type: 'winStreak', target: 30, title: 'Invincible' },
  { id: 'streak_50', name: 'Unbeatable', desc: 'Win 50 games in a row', emoji: '🛡️', type: 'winStreak', target: 50, title: 'Unbeatable' },
  { id: 'points_50000', name: 'Millionaire', desc: 'Collect 50,000 points', emoji: '💰', type: 'totalPoints', target: 50000, title: 'Millionaire' },
  { id: 'points_100000', name: 'Legendary', desc: 'Collect 100,000 points', emoji: '🏆', type: 'totalPoints', target: 100000, title: 'Legendary' },
  { id: 'points_250000', name: 'Tycoon Supreme', desc: 'Collect 250,000 points', emoji: '👑', type: 'totalPoints', target: 250000, title: 'Tycoon Supreme' },
  { id: 'boxes_250', name: 'Box Master', desc: 'Open 250 boxes', emoji: '📚', type: 'boxesOpened', target: 250, title: 'Box Master' },
  { id: 'boxes_500', name: 'Box Legend', desc: 'Open 500 boxes', emoji: '🏭', type: 'boxesOpened', target: 500, title: 'Box Legend' },
  { id: 'bronze_10', name: 'Bronze Collector', desc: 'Open 10 Bronze Boxes', emoji: '🥉', type: 'bronzeBoxes', target: 10, title: 'Bronze Collector' },
  { id: 'diamond_10', name: 'Diamond Collector', desc: 'Open 10 Diamond Boxes', emoji: '💎', type: 'diamondBoxes', target: 10, title: 'Diamond Collector' },
  { id: 'wordy_10', name: 'Wordy Collector', desc: 'Open 10 Wordy Boxes', emoji: '📖', type: 'wordyBoxes', target: 10, title: 'Wordy Collector' },
  { id: 'slash_5', name: 'Slash Collector', desc: 'Open 5 Slash Boxes', emoji: '⚔️', type: 'slashBoxes', target: 5, title: 'Slash Collector' },
  { id: 'boosts_100', name: 'Boost Legend', desc: 'Use 100 boosts', emoji: '🎰', type: 'boostsUsed', target: 100, title: 'Boost Legend' },
  { id: 'boosts_250', name: 'Boost Master', desc: 'Use 250 boosts', emoji: '⚡', type: 'boostsUsed', target: 250, title: 'Boost Master' },
  { id: 'use_2x_50', name: 'Double Trouble', desc: 'Use 50 2x boosts', emoji: '✖️', type: 'use2x', target: 50, title: 'Double Trouble' },
  { id: 'use_hints_50', name: 'Hint Master', desc: 'Use 50 3-hints boosts', emoji: '🔍', type: 'useHints', target: 50, title: 'Hint Master' },
  { id: 'level_75', name: 'Level 75', desc: 'Reach level 75', emoji: '✨', type: 'level', target: 75, title: 'Level 75' },
  { id: 'level_100', name: 'Level 100', desc: 'Reach level 100', emoji: '👑', type: 'level', target: 100, title: 'Level 100' },
  { id: 'level_150', name: 'Level 150', desc: 'Reach level 150', emoji: '🌟', type: 'level', target: 150, title: 'Level 150' },
  { id: 'title_15', name: 'Title Hoarder', desc: 'Collect 15 different titles', emoji: '🎖️', type: 'titlesCount', target: 15, title: null },
  { id: 'title_20', name: 'Title Legend', desc: 'Collect 20 different titles', emoji: '🏅', type: 'titlesCount', target: 20, title: null },
  { id: 'specials_enter', name: 'Explorer', desc: 'Enter your first Cipher Special destination', emoji: '🌍', type: 'specialsEntered', target: 1, title: 'Explorer' },
  { id: 'specials_craft_1', name: 'Crafter', desc: 'Craft your first Special reward', emoji: '🔨', type: 'specialsCrafted', target: 1, title: 'Crafter' },
  { id: 'specials_craft_5', name: 'Master Crafter', desc: 'Craft 5 Special rewards', emoji: '⚒️', type: 'specialsCrafted', target: 5, title: 'Master Crafter' },
  { id: 'specials_craft_10', name: 'Legendary Crafter', desc: 'Craft 10 Special rewards', emoji: '🏆', type: 'specialsCrafted', target: 10, title: 'Legendary Crafter' },
  { id: 'feedback_5', name: 'Feedback Enthusiast', desc: 'Send 5 feedbacks', emoji: '💬', type: 'feedbackSent', target: 5, title: 'Feedback Enthusiast' },
  { id: 'feedback_10', name: 'Feedback Legend', desc: 'Send 10 feedbacks', emoji: '📣', type: 'feedbackSent', target: 10, title: 'Feedback Legend' },
  { id: 'night_owl', name: 'Night Owl', desc: 'Play a game between 00:00 and 04:00 UTC', emoji: '🕐', type: 'nightOwl', target: 1, title: 'Night Owl' },
  { id: 'early_bird', name: 'Early Bird', desc: 'Play a game between 05:00 and 07:00 UTC', emoji: '🌅', type: 'earlyBird', target: 1, title: 'Early Bird' },
  { id: 'weekend_warrior', name: 'Weekend Warrior', desc: 'Play 10 games on a weekend', emoji: '🎉', type: 'weekendGames', target: 10, title: 'Weekend Warrior' },
  { id: 'first_friend', name: 'First Friend', desc: 'Play in 2 different servers', emoji: '🤝', type: 'serversPlayed', target: 2, title: 'First Friend' },
  { id: 'global_player', name: 'Global Player', desc: 'Play in 5 different servers', emoji: '🌍', type: 'serversPlayed', target: 5, title: 'Global Player' },
  { id: 'first_loss', name: 'First Loss', desc: 'Lose your first game (it happens!)', emoji: '💔', type: 'losses', target: 1, title: 'First Loss' },
  { id: 'losses_50', name: 'Persistent', desc: 'Lose 50 games and keep going', emoji: '💪', type: 'losses', target: 50, title: 'Persistent' },
  { id: 'losses_100', name: 'Unbreakable', desc: 'Lose 100 games and still play', emoji: '🛡️', type: 'losses', target: 100, title: 'Unbreakable' },
  { id: 'timeout_1', name: 'Slowpoke', desc: 'Let a game time out once', emoji: '⏰', type: 'timeouts', target: 1, title: 'Slowpoke' },
  { id: 'timeout_10', name: 'Procrastinator', desc: 'Let 10 games time out', emoji: '🕰️', type: 'timeouts', target: 10, title: 'Procrastinator' }
];

const USER_COUNTER_STATS = [
  'wins', 'firstGuessWins', 'boxesOpened', 'boostsUsed', 'feedbackSent',
  'bronzeBoxes', 'diamondBoxes', 'wordyBoxes', 'slashBoxes', 'use2x', 'useHints',
  'specialsEntered', 'specialsCrafted', 'nightOwl', 'earlyBird', 'weekendGames',
  'losses', 'timeouts'
];

const ACHIEVEMENT_CATEGORIES = [
  { id: 'all', name: 'All Achievements', emoji: '🏆' },
  { id: 'gamesPlayed', name: 'Games Played', emoji: '🎮' },
  { id: 'wins', name: 'Wins', emoji: '🏆' },
  { id: 'firstGuessWins', name: 'First-Guess Wins', emoji: '🎯' },
  { id: 'winStreak', name: 'Win Streaks', emoji: '🔥' },
  { id: 'totalPoints', name: 'Points', emoji: '💰' },
  { id: 'boxesOpened', name: 'Boxes', emoji: '📦' },
  { id: 'boostsUsed', name: 'Boosts', emoji: '⚡' },
  { id: 'level', name: 'Level', emoji: '⭐' },
  { id: 'titlesCount', name: 'Titles', emoji: '🏅' },
  { id: 'specials', name: 'Specials', emoji: '🌍' },
  { id: 'other', name: 'Other', emoji: '📋' }
];

const SPECIALS_DESTINATIONS = {
  hawaii: {
    name: 'Hawaii',
    emoji: '🌴',
    description: 'A tropical paradise. Collect shells, flowers, and rare pearls to craft exclusive rewards.',
    items: {
      shell: { name: 'Shell', emoji: '🐚', rarity: 'common' },
      tropical_flower: { name: 'Tropical Flower', emoji: '🌺', rarity: 'common' },
      rare_pearl: { name: 'Rare Pearl', emoji: '🦪', rarity: 'rare' }
    },
    recipes: [
      {
        id: 'slash_box',
        name: 'Slash Box',
        emoji: '📦',
        requires: { shell: 3, tropical_flower: 2, rare_pearl: 1 },
        reward: { type: 'box', box: 'slash' }
      },
      {
        id: 'island_explorer',
        name: 'Island Explorer Title',
        emoji: '🏅',
        requires: { shell: 5, tropical_flower: 5 },
        reward: { type: 'title', title: 'Island Explorer' }
      }
    ]
  }
};

const SPECIALS_ACTIVE = 'hawaii';
const SPECIALS_DURATION_DAYS = 30;

function getSpecialsData(data) {
  if (!data.specials || !data.specials.active) {
    const now = new Date();
    const end = new Date(now.getTime() + SPECIALS_DURATION_DAYS * 24 * 60 * 60 * 1000);
    data.specials = {
      active: SPECIALS_ACTIVE,
      startDate: now.toISOString(),
      endDate: end.toISOString()
    };
  }
  return data.specials;
}

function getUserSpecials(user, destination) {
  if (!user.specials) user.specials = {};
  if (!user.specials[destination]) {
    user.specials[destination] = { items: {}, crafted: [] };
  }
  const specials = user.specials[destination];
  if (!specials.items) specials.items = {};
  if (!Array.isArray(specials.crafted)) specials.crafted = [];
  return specials;
}

function rollSpecialsItem() {
  const r = Math.random() * 100;
  if (r < 5) return 'rare_pearl';
  if (r < 20) return Math.random() < 0.5 ? 'shell' : 'tropical_flower';
  return null;
}

function setRandomStatus() {
  const status = BOT_STATUSES[Math.floor(Math.random() * BOT_STATUSES.length)];
  client.user.setPresence({
    status: 'online',
    activities: [{
      name: 'Cipher',
      type: ActivityType.Custom,
      state: status
    }]
  });
}

const TEAM_ROLES = {
  owner: { name: 'Owner', emoji: '👑' },
  designer: { name: 'Designer', emoji: '🎨' },
  tester: { name: 'Tester', emoji: '🧪' }
};
function isBotDev(userId) {
  const data = loadData();
  return BOT_DEVS.includes(userId) || data.botDevs.includes(userId);
}

function getBanInfo(data, userId) {
  const ban = data.bans[userId];
  if (!ban) return null;

  if (ban.expiresAt) {
    const expiresAt = Date.parse(ban.expiresAt);
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      delete data.bans[userId];
      return null;
    }
  }
  return ban;
}

function isBanned(data, userId) {
  return getBanInfo(data, userId) !== null;
}

function isPermanentlyBanned(data, userId, now = new Date()) {
  const ban = data.bans && data.bans[userId];
  if (!ban) return false;
  if (ban.expiresAt && new Date(ban.expiresAt) < now) return false;
  return ban.expiresAt === null;
}

async function sendLog(data, message) {
  if (!data.logChannel) return;
  try {
    const channel = await client.channels.fetch(data.logChannel);
    if (!channel || !channel.isTextBased() || typeof channel.send !== 'function') {
      console.error(`Configured log channel ${data.logChannel} is not a text channel.`);
      return;
    }
    await channel.send({ content: message, allowedMentions: { parse: [] } });
  } catch (error) {
    console.error('Failed to send a bot log:', error);
  }
}

const feedbackCooldowns = new Map();

async function handleFeedback(interaction) {
  const type = interaction.options.getString('type');
  const message = interaction.options.getString('message');
  const userId = interaction.user.id;

  const last = feedbackCooldowns.get(userId) || 0;
  const elapsed = Date.now() - last;
  if (elapsed < 5 * 60 * 1000) {
    const remaining = Math.ceil((5 * 60 * 1000 - elapsed) / 1000);
    return interaction.reply({
      content: `⏳ You can send feedback again in **${remaining}s**.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const data = loadData();
  if (!data.feedbackChannel) {
    return interaction.reply({
      content: 'Feedback is not configured yet. Please contact a developer.',
      flags: MessageFlags.Ephemeral
    });
  }

  const typeLabel = type === 'suggestion' ? '💡 Suggestion' : type === 'bug' ? '🐛 Bug Report' : '📝 Other';
  const embed = new EmbedBuilder()
    .setTitle(typeLabel)
    .setDescription(message)
    .addFields(
      { name: 'User', value: `${interaction.user} (${interaction.user.tag})`, inline: true },
      { name: 'Server', value: interaction.guild ? interaction.guild.name : 'DM', inline: true },
      { name: 'User ID', value: interaction.user.id, inline: true }
    )
    .setColor(type === 'bug' ? 0xf87171 : type === 'suggestion' ? 0x4ade80 : 0x6c7bff)
    .setThumbnail(interaction.user.displayAvatarURL({ extension: 'png', size: 128 }))
    .setTimestamp();

  try {
    const channel = await client.channels.fetch(data.feedbackChannel);
    if (!channel || !channel.isTextBased() || typeof channel.send !== 'function') {
      throw new Error(`Configured feedback channel ${data.feedbackChannel} is not a text channel.`);
    }
    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error('[Feedback] Error:', error);
    return interaction.reply({
      content: 'Could not send feedback. Please try again later.',
      flags: MessageFlags.Ephemeral
    });
  }

  const user = getUser(data, userId);
  user.stats.feedbackSent += 1;
  const unlockedAchievements = checkAchievements(user);
  saveData(data);
  feedbackCooldowns.set(userId, Date.now());
  return interaction.reply({
    content: `✅ Thank you for your feedback! The team will review it.${unlockedAchievements.length
      ? `\n\n🏆 Achievement unlocked: ${unlockedAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
      : ''}`,
    flags: MessageFlags.Ephemeral
  });
}

const testingChannels = new Set();
const recentErrors = [];

const DATA_FILE = './data.json';
const DAILY_POINTS_CAP = 500;
const LIMITS = {
  cooldown: { min: 0, max: 3600 },
  pointsFirst: { min: 1, max: 100 },
  pointsLater: { min: 1, max: 50 },
  gameTimeout: { min: 30, max: 600 }
};

const BOX_DROP_RATES = { bronze: 5, diamond: 3, wordy: 3 };

const BOX_REWARDS = {
  bronze: { points: [50, 150], boosts: ['2x', '3hints'], boostTurns: 1 },
  diamond: { points: [200, 500], boosts: ['2x', '3hints'], boostTurns: 3 },
  wordy: { points: [300, 800], boosts: ['2x', '3hints'], boostTurns: 5, title: 'Wordy Master' },
  slash: { points: [300, 600], boosts: ['2x', '3hints'], boostTurns: 3, title: 'Slash Box' }
};
const BOX_EMOJIS = { bronze: '🥉', diamond: '💎', wordy: '📖', slash: '📦' };

const EVENT_DURATION_DAYS = 20;

const EVENT_TASKS = [
  { id: 'win_5', stage: 1, desc: 'Win 5 games', type: 'wins', target: 5, reward: 50 },
  { id: 'play_10', stage: 1, desc: 'Play 10 games', type: 'plays', target: 10, reward: 30 },
  { id: 'collect_500', stage: 1, desc: 'Collect 500 points', type: 'points', target: 500, reward: 50 },
  { id: 'first_guess_3', stage: 2, desc: 'Win 3 games on the first guess', type: 'firstGuessWins', target: 3, reward: 75 },
  { id: 'open_3_boxes', stage: 2, desc: 'Open 3 boxes', type: 'boxesOpened', target: 3, reward: 75 },
  { id: 'use_2x', stage: 2, desc: 'Use a 2x boost once', type: 'use2x', target: 1, reward: 50 },
  { id: 'win_15', stage: 3, desc: 'Win 15 games', type: 'wins', target: 15, reward: 100 },
  { id: 'collect_1500', stage: 3, desc: 'Collect 1500 points', type: 'points', target: 1500, reward: 100 },
  { id: 'use_hints', stage: 3, desc: 'Use a 3-hints boost once', type: 'useHints', target: 1, reward: 75 },
  { id: 'first_guess_8', stage: 4, desc: 'Win 8 games on the first guess', type: 'firstGuessWins', target: 8, reward: 150 },
  { id: 'open_wordy', stage: 4, desc: 'Find a Wordy Box', type: 'wordyBoxes', target: 1, reward: 150 },
  { id: 'win_streak_3', stage: 4, desc: 'Win 3 games in a row', type: 'winStreak', target: 3, reward: 120 },
  { id: 'win_30', stage: 5, desc: 'Win 30 games', type: 'wins', target: 30, reward: 200 },
  { id: 'collect_3000', stage: 5, desc: 'Collect 3000 points', type: 'points', target: 3000, reward: 200 },
  { id: 'first_guess_15', stage: 5, desc: 'Win 15 games on the first guess', type: 'firstGuessWins', target: 15, reward: 250 }
];

const STAGE_REWARDS = {
  1: { points: 100, box: 'bronze' },
  2: { points: 150, box: 'bronze' },
  3: { points: 200, box: 'diamond' },
  4: { points: 300, box: 'diamond' },
  5: { points: 500, box: 'wordy', title: 'Winter Champion' }
};

const WORDS = [
  'apple','brave','crane','drove','eagle','flame','grape','house','input','joker',
  'knife','lemon','music','night','ocean','piano','queen','radio','stone','tiger',
  'unity','voice','water','youth','zebra','adore','baker','cabin','daisy','ember',
  'fable','giant','honey','ivory','jelly','karma','lunar','magic','noble','opera',
  'pearl','quilt','raven','sugar','tulip','ultra','vivid','waltz','xenon','yacht',
  'zesty','amber','bloom','crisp','dwell','elbow','frost','glide','haste','inbox',
  'jumbo','kneel','latch','mirth','nudge','olive','prism','quest','roast','spine',
  'trace','usher','vapor','wheat','yield','zippy','adopt','brisk','charm','dizzy',
  'eager','flick','gloom','hinge','igloo','jolly','kiosk','lyric','mango','novel',
  'otter','pouch','quirk','rally','swirl','thorn','udder','vixen','witty','yearn',
  'abide','acorn','agent','aisle','alarm','album','alert','alien','align','alley',
  'alloy','aloft','alone','amass','amaze','amble','amend','amiss','amuse','angel',
  'anger','angle','ankle','annex','antic','anvil','aorta','apart','aphid','apron',
  'arbor','arena','argue','arise','armor','aroma','arose','array','arrow','arson',
  'ashen','aside','asset','atlas','attic','audio','audit','avail','avert','avoid',
  'await','awake','award','aware','awash','awful','awoke','axial','axiom','azure',
  'bacon','badge','badly','bagel','baler','balmy','banal','banjo','barge','baron',
  'basal','basic','basil','basin','basis','baste','batch','bathe','baton','beach',
  'beady','beard','beast','beech','beefy','befit','began','begat','beget','begin',
  'begun','being','belch','belie','belle','belly','below','bench','beret','berry',
  'berth','beset','betel','bevel','bezel','bible','bicep','biddy','bigot','bilge',
  'binge','bingo','biome','birch','birth','bison','bitty','black','blade','blame',
  'bland','blank','blare','blast','blaze','bleak','bleat','bleed','bleep','blend',
  'bless','blimp','blind','blink','bliss','blitz','bloat','block','bloke','blond',
  'blood','blown','bluer','bluff','blunt','blurb','blurt','blush','board','boast',
  'bobby','boney','bongo','bonus','booby','boost','booth','booty','booze','boozy',
  'borax','borne','bosom','bossy','botch','bough','boule','bound','bowel','boxer',
  'brace','braid','brain','brake','brand','brash','brass','bravo','brawl','brawn',
  'bread','break','breed','briar','bribe','brick','bride','brief','brine','bring',
  'brink','briny','broad','broil','broke','brood','brook','broom','broth','brown',
  'brunt','brush','brute','buddy','budge','buggy','bugle','build','built','bulge',
  'bulky','bully','bunch','bunny','burly','burnt','burst','bused','bushy','butch',
  'butte','buxom','buyer','bylaw','cabal','cabby','cable','cacao','cache','cacti',
  'caddy','cadet','cagey','cairn','camel','cameo','canal','candy','canny','canoe',
  'canon','caper','caput','carat','cargo','carol','carry','carve','caste','catch',
  'cater','catty','caulk','cause','cavil','cease','cedar','cello','chafe','chaff',
  'chain','chair','chalk','champ','chant','chaos','chard','chart','chase','chasm',
  'cheap','cheat','check','cheek','cheer','chess','chest','chick','chide','chief',
  'child','chili','chill','chime','china','chirp','chock','choir','choke','chord',
  'chore','chose','chuck','chump','chunk','churn','chute','cider','cigar','cinch',
  'circa','civic','civil','clack','claim','clamp','clang','clank','clash','clasp',
  'class','clean','clear','cleat','cleft','clerk','click','cliff','climb','cling',
  'clink','cloak','clock','clone','close','cloth','cloud','clout','clove','clown',
  'cluck','clued','clump','clung','coach','coast','cobra','cocoa','colon','color',
  'comet','comfy','comic','comma','conch','condo','conic','copse','coral','corer',
  'corny','couch','cough','could','count','coupe','court','coven','cover','covet',
  'covey','cower','coyly','crack','craft','cramp','crank','crash','crass','crate',
  'crave','crawl','craze','crazy','creak','cream','credo','creed','creek','creep',
  'creme','crepe','crept','cress','crest','crick','cried','crier','crime','crimp',
  'croak','crock','crone','crony','crook','cross','croup','crowd','crown','crude',
  'cruel','crumb','crump','crush','crust','crypt','cubic','cumin','curio','curly',
  'curry','curse','curve','curvy','cutie','cyber','cycle','cynic','daddy','daily',
  'dairy','dally','dance','dandy','datum','daunt','dealt','death','debar','debit',
  'debug','debut','decal','decay','decor','decoy','decry','defer','deign','deity',
  'delay','delta','delve','demon','demur','denim','dense','depot','depth','derby',
  'deter','detox','deuce','devil','diary','dicey','digit','dilly','dimly','diner',
  'dingo','dingy','diode','dirge','dirty','disco','ditch','ditto','ditty','diver',
  'dodge','dodgy','dogma','doing','dolly','donor','donut','dopey','doubt','dough',
  'dowdy','dowel','downy','dowry','dozen','draft','drain','drake','drama','drank',
  'drape','drawl','drawn','dread','dream','dress','dried','drier','drift','drill',
  'drink','drive','droit','droll','drone','drool','droop','dross','drown','druid',
  'drunk','dryer','dryly','duchy','dully','dummy','dumpy','dunce','dusky','dusty',
  'dutch','duvet','dwarf','dwelt','dying','early','earth','easel','eaten','eater',
  'ebony','eclat','edict','edify','eerie','egret','eight','eject','eking','elate',
  'elder','elect','elegy','elfin','elide','elite','elope','elude','email','embed',
  'emcee','empty','enact','endow','enema','enemy','enjoy','ennui','ensue','enter',
  'entry','envoy','epoch','epoxy','equal','equip','erase','erect','erode','error',
  'erupt','essay','ester','ether','ethic','ethos','etude','evade','event','every',
  'evict','evoke','exact','exalt','excel','exert','exile','exist','expel','extol',
  'extra','exult','eying','facet','faint','fairy','faith','false','fancy','fanny',
  'farce','fatal','fatty','fault','fauna','favor','feast','fecal','feign','fella',
  'felon','femme','femur','fence','feral','ferry','fetal','fetch','fetid','fetus',
  'fever','fewer','fiber','fibre','ficus','field','fiend','fiery','fifth','fifty',
  'fight','filer','filet','filly','filmy','filth','final','finch','finer','first',
  'fishy','fixer','fizzy','fjord','flack','flail','flair','flake','flaky','flank',
  'flare','flash','flask','fleck','fleet','flesh','flier','fling','flint','flirt',
  'float','flock','flood','floor','flora','floss','flour','flout','flown','fluff',
  'fluid','fluke','flume','flung','flunk','flush','flute','flyer','foamy','focal',
  'focus','foggy','foist','folio','folly','foray','force','forge','forgo','forte',
  'forth','forty','forum','found','foyer','frail','frame','frank','fraud','freak',
  'freed','freer','fresh','friar','fried','frill','frisk','fritz','frock','frond',
  'front','froth','frown','froze','fruit','fudge','fugue','fully','fungi','funky',
  'funny','furor','furry','fussy','fuzzy','gaffe','gaily','gamer','gamma','gamut',
  'gassy','gaudy','gauge','gaunt','gauze','gavel','gawky','gayer','gayly','gazer',
  'gecko','geeky','geese','genie','genre','ghost','ghoul','giddy','gipsy','girly',
  'girth','given','giver','glade','gland','glare','glass','glaze','gleam','glean',
  'glint','gloat','globe','glory','gloss','glove','glyph','gnash','gnome','godly',
  'going','golem','golly','gonad','goner','goody','gooey','goofy','goose','gorge',
  'gouge','gourd','grace','grade','graft','grail','grain','grand','grant','graph',
  'grasp','grass','grate','grave','gravy','graze','great','greed','green','greet',
  'grief','grill','grime','grimy','grind','gripe','groan','groin','groom','grope',
  'gross','group','grout','grove','growl','grown','gruel','gruff','grunt','guard',
  'guava','guess','guest','guide','guild','guile','guilt','guise','gulch','gully',
  'gumbo','gummy','guppy','gusto','gusty','gypsy','habit','hairy','halve','handy',
  'happy','hardy','harem','harpy','harry','harsh','hasty','hatch','hater','haunt',
  'haute','haven','havoc','hazel','heady','heard','heart','heath','heave','heavy',
  'hedge','hefty','heist','helix','hello','hence','heron','hilly','hippo','hippy',
  'hitch','hoard','hobby','hoist','holly','homer','honor','horde','horny','horse',
  'hotel','hotly','hound','hovel','hover','howdy','human','humid','humor','humph',
  'humus','hunch','hunky','hurry','husky','hussy','hutch','hydro','hyena','hymen',
  'hyper','icily','icing','ideal','idiom','idiot','idler','idyll','iliac','image',
  'imbue','impel','imply','inane','inapt','incur','index','inept','inert','infer',
  'ingot','inlay','inlet','inner','inter','intro','ionic','irate','irony','islet',
  'issue','itchy','jaunt','jazzy','jerky','jetty','jewel','jiffy','joint','joist',
  'joust','judge','juice','juicy','jumpy','junta','junto','juror','kappa','kayak',
  'kebab','khaki','kinky','kitty','knack','knave','knead','kneed','knelt','knock',
  'knoll','known','koala','krill','label','labor','laden','ladle','lager','lance',
  'lanky','lapel','lapse','large','larva','lasso','later','lathe','latte','laugh',
  'layer','leach','leafy','leaky','leant','leapt','learn','lease','leash','least',
  'leave','ledge','leech','leery','lefty','legal','leggy','lemur','leper','level',
  'lever','libel','liege','light','liken','lilac','limbo','limit','linen','liner',
  'lingo','lipid','lithe','liver','livid','llama','loamy','loath','lobby','local',
  'locus','lodge','lofty','logic','login','loopy','loose','lorry','loser','louse',
  'lousy','lover','lower','lowly','loyal','lucid','lucky','lumen','lumpy','lunch',
  'lunge','lupus','lurch','lurid','lusty','lying','lymph','lynch','macaw','macho',
  'macro','madam','madly','mafia','magma','maize','major','maker','mambo','mamma',
  'mammy','manga','mange','mangy','mania','manic','manly','manor','maple','march',
  'marry','marsh','mason','masse','match','matey','mauve','maxim','maybe','mayor',
  'mealy','meant','meaty','mecca','medal','media','medic','melee','melon','mercy',
  'merge','merit','merry','metal','meter','metro','micro','midge','midst','might',
  'milky','mimic','mince','miner','minim','minor','minty','minus','miser','missy',
  'mocha','modal','model','modem','mogul','moist','molar','moldy','money','month',
  'moody','moose','moral','moron','morph','mossy','motel','motif','motor','motto',
  'moult','mound','mount','mourn','mouse','mouth','mover','movie','mower','mucky',
  'mucus','muddy','mulch','mummy','munch','mural','murky','mushy','musky','musty',
  'myrrh','nadir','naive','nanny','nasal','nasty','natal','naval','navel','needy',
  'neigh','nerdy','nerve','never','newer','newly','nicer','niche','niece','ninja',
  'ninny','ninth','nobly','noise','noisy','nomad','noose','north','nosey','notch',
  'nurse','nutty','nylon','nymph','oaken','obese','occur','octal','octet','odder',
  'oddly','offal','offer','often','olden','older','ombre','omega','onion','onset',
  'opine','opium','optic','orbit','order','organ','other','ought','ounce','outdo',
  'outer','outgo','ovary','ovate','overt','ovine','ovoid','owing','owner','oxide',
  'ozone','paddy','pagan','paint','paler','palsy','panel','panic','pansy','papal',
  'paper','parer','parka','parry','parse','party','pasta','paste','pasty','patch',
  'patio','patsy','patty','pause','payee','payer','peace','peach','pecan','pedal',
  'penal','pence','penne','penny','perch','peril','perky','pesky','pesto','petal',
  'petty','phase','phone','phony','photo','picky','piece','piety','piggy','pilot',
  'pinch','piney','pinky','pinto','piper','pique','pitch','pithy','pivot','pixel',
  'pixie','pizza','place','plaid','plain','plait','plane','plank','plant','plate',
  'plaza','plead','pleat','plied','plier','pluck','plumb','plume','plump','plunk',
  'plush','poesy','point','poise','poker','polar','polka','polyp','pooch','poppy',
  'porch','poser','posit','posse','pound','pouty','power','prank','prawn','preen',
  'press','price','prick','pride','pried','prime','primo','print','prior','privy',
  'prize','probe','prone','prong','proof','prose','proud','prove','prowl','proxy',
  'prude','prune','psalm','pubic','pudgy','puffy','pulpy','pulse','punch','pupal',
  'pupil','puppy','puree','purer','purge','purse','pushy','putty','pygmy','quack',
  'quail','quake','qualm','quark','quart','quash','quasi','queer','quell','query',
  'queue','quick','quiet','quill','quite','quota','quote','quoth','rabbi','rabid',
  'racer','radar','radii','rainy','raise','rajah','ralph','ramen','ranch','randy',
  'range','rapid','rarer','raspy','ratio','ratty','rayon','razor','reach','react',
  'ready','realm','rearm','rebar','rebel','rebus','rebut','recap','recur','recut',
  'reedy','refer','refit','regal','rehab','reign','relax','relay','relic','remit',
  'renal','renew','repay','repel','reply','rerun','reset','resin','retch','retro',
  'retry','reuse','revel','revue','rhino','rhyme','rider','ridge','rifle','right',
  'rigid','rigor','rinse','ripen','riper','risen','riser','risky','rival','river',
  'rivet','roach','robin','robot','rocky','rodeo','roger','rogue','roomy','roost',
  'rotor','rouge','rough','round','rouse','route','rover','rowdy','rower','royal',
  'ruddy','ruder','rugby','ruler','rumba','rumor','rupee','rural','rusty','sadly',
  'safer','saint','salad','sally','salon','salsa','salty','salve','salvo','sandy',
  'saner','sappy','sassy','satin','satyr','sauce','saucy','sauna','saute','savor',
  'savoy','savvy','scald','scale','scalp','scaly','scamp','scant','scare','scarf',
  'scary','scene','scent','scion','scoff','scold','scone','scoop','scope','score',
  'scorn','scour','scout','scowl','scram','scrap','scree','screw','scrub','scrum',
  'scuba','sedan','seedy','segue','seize','semen','sense','sepia','serif','serum',
  'serve','setup','seven','sever','sewer','shack','shade','shady','shaft','shake',
  'shaky','shale','shall','shalt','shame','shank','shape','shard','share','shark',
  'sharp','shave','shawl','shear','sheen','sheep','sheer','sheet','sheik','shelf',
  'shell','shied','shift','shine','shiny','shire','shirk','shirt','shoal','shock',
  'shone','shook','shoot','shore','shorn','short','shout','shove','shown','showy',
  'shrew','shrub','shrug','shuck','shunt','shush','shyly','siege','sieve','sight',
  'sigma','silky','silly','since','sinew','singe','siren','sissy','sixth','sixty',
  'skate','skier','skiff','skill','skimp','skirt','skulk','skull','skunk','slack',
  'slain','slang','slant','slash','slate','slave','sleek','sleep','sleet','slept',
  'slice','slick','slide','slime','slimy','sling','slink','sloop','slope','slosh',
  'sloth','slump','slung','slunk','slurp','slush','slyly','smack','small','smart',
  'smash','smear','smell','smelt','smile','smirk','smite','smith','smock','smoke',
  'smoky','smote','snack','snail','snake','snaky','snare','snarl','sneak','sneer',
  'snide','sniff','snipe','snoop','snore','snort','snout','snowy','snuck','snuff',
  'soapy','sober','soggy','solar','solid','solve','sonar','sonic','sooth','sooty',
  'sorry','sound','south','sower','space','spade','spank','spare','spark','spasm',
  'spawn','speak','spear','speck','speed','spell','spelt','spend','spent','sperm',
  'spice','spicy','spied','spiel','spike','spiky','spill','spilt','spiny','spire',
  'spite','splat','split','spoil','spoke','spoof','spook','spool','spoon','spore',
  'sport','spout','spray','spree','sprig','spunk','spurn','spurt','squad','squat',
  'squib','stack','staff','stage','staid','stain','stair','stake','stale','stalk',
  'stall','stamp','stand','stank','stare','stark','start','stash','state','stave',
  'stead','steak','steal','steam','steed','steel','steep','steer','stein','stern',
  'stick','stiff','still','stilt','sting','stink','stint','stock','stoic','stoke',
  'stole','stomp','stony','stood','stool','stoop','store','stork','storm','story',
  'stout','stove','strap','straw','stray','strip','strut','stuck','study','stuff',
  'stump','stung','stunk','stunt','style','suave','suing','suite','sulky','sunny',
  'super','surer','surge','surly','sushi','swami','swamp','swarm','swash','swath',
  'swear','sweat','sweep','sweet','swell','swept','swift','swill','swine','swing',
  'swish','swoon','swoop','sword','swore','sworn','swung','synod','syrup','tabby',
  'table','taboo','tacit','tacky','taffy','taint','taken','taker','tally','talon',
  'tamer','tango','tangy','taper','tapir','tardy','tarot','taste','tasty','tatty',
  'taunt','tawny','teach','teary','tease','teddy','teeth','tempo','tenet','tenor',
  'tense','tenth','tepee','tepid','terra','terse','testy','thank','theft','their',
  'theme','there','these','theta','thick','thief','thigh','thing','think','third',
  'thong','those','three','threw','throb','throw','thrum','thumb','thump','thyme',
  'tiara','tibia','tidal','tight','tilde','timer','timid','tipsy','titan','tithe',
  'title','toast','today','toddy','token','tonal','tonga','tonic','tooth','topaz',
  'topic','torch','torso','torus','total','totem','touch','tough','towel','tower',
  'toxic','toxin','track','tract','trade','trail','train','trait','tramp','trash',
  'trawl','tread','treat','trend','triad','trial','tribe','trice','trick','tried',
  'tripe','trite','troll','troop','trope','trout','trove','truce','truck','truer',
  'truly','trump','trunk','truss','trust','truth','tryst','tubal','tuber','tulle',
  'tumor','tunic','turbo','tutor','twang','tweak','tweed','tweet','twice','twine',
  'twirl','twist','twixt','tying','ulcer','umbra','uncle','uncut','under','undid',
  'undue','unfed','unfit','unify','union','unite','unlit','unmet','unset','untie',
  'until','unwed','unzip','upper','upset','urban','urine','usage','using','usual',
  'usurp','utile','utter','vague','valet','valid','valor','value','valve','vapid',
  'vault','vaunt','vegan','venom','venue','verge','verse','verso','verve','vicar',
  'video','vigil','vigor','villa','vinyl','viola','viper','viral','virus','visit',
  'visor','vista','vital','vocal','vodka','vogue','voila','vomit','voter','vouch',
  'vowel','vying','wacky','wafer','wager','wagon','waist','waive','warty','waste',
  'watch','waver','waxen','weary','weave','wedge','weedy','weigh','weird','welch',
  'welsh','wench','whack','whale','wharf','wheel','whelp','where','which','whiff',
  'while','whine','whiny','whirl','whisk','white','whole','whoop','whose','widen',
  'wider','widow','width','wield','wight','willy','wimpy','wince','winch','windy',
  'wiser','wispy','witch','woken','woman','women','woody','wooer','wooly','woozy',
  'wordy','world','worry','worse','worst','worth','would','wound','woven','wrack',
  'wrath','wreak','wreck','wrest','wring','wrist','write','wrong','wrote','wrung',
  'wryly','yeast','young','zonal'
];

const DAILY_TIPS = [
  'Use your 3 Hints boost when you are stuck — it reveals an extra letter.',
  'Save your 2x boost for a round where you feel confident.',
  'Open your boxes as soon as you get them — boosts help you climb faster.',
  'The weekly leaderboard resets every Sunday at 00:00 UTC. Play before the reset!',
  'First-guess wins give 50 points. Take your time before guessing.',
  'Check `/event` daily to track your event progress.',
  'Event tasks update automatically after each `/play` round.',
  'You can ignore channels you do not want Cipher to respond in with `/channel ignore`.',
  'Admins can set a weekly champion role with `/settings weekly_role`.',
  'The daily points cap only applies to round points — boxes and event rewards are not capped.',
  'Try to win 3 games in a row for the win streak event task.',
  'Wordy Boxes are rare (3% drop rate) but give the best rewards.',
  'Diamond Boxes give 3-turn boosts — great for long sessions.',
  'Bronze Boxes are common (5%) and still give useful points.',
  'Use `/inventory` to see all your boxes, boosts, and titles.',
  'Titles are permanent — collect them all!',
  'The Winter Champion title is exclusive to the Winter Holidays event.',
  'Complete all 5 event stages for the final reward.',
  'Event tasks are about wins, points, boxes, boosts, and streaks.',
  'You can play even after reaching the daily points cap — event tasks still progress.',
  'Check your cooldown with `/play` — the bot will tell you how long is left.',
  'Cooldowns are per user, not per channel.',
  'The main channel is where Cipher works. Ask an admin to set it with `/channel setup`.',
  'Use `/leaderboard` to see the top 10 players of the week.',
  'The weekly champion gets a Wordy Box and a special title.',
  'Don\'t forget to open your boxes — they sit in your inventory until you use `/box open`.',
  '2x boosts double the points from a winning round.',
  '3 Hints boosts reveal 3 letters instead of 2.',
  'Boosts are consumed when you start a round, even if you lose. Plan ahead.',
  'Play daily to build your weekly points.',
  'The daily points cap resets at midnight UTC.',
  'Try different guess strategies — start with common letters like E, A, R, I, O.',
  'Avoid repeating letters in your first guess.',
  'Use the revealed letters to narrow down possibilities.',
  'If you are stuck, look at the word length and common patterns.',
  'Event stages get harder — save your boosts for later stages.',
  'You can earn boxes from any win, not just first-guess wins.',
  'The more you play, the more boxes you collect.',
  'Titles show up in your `/inventory` — they are a badge of honor.',
  'Check `/event` to see how many days are left in the current event.',
  'Weekly leaderboard resets mean everyone has a fresh start every week.',
  'Use `/settings view` as an admin to see the current server configuration.',
  'Admins can set a cooldown between 0 and 3600 seconds.',
  'Admins can set first-guess points between 1 and 100.',
  'Admins can set later-guess points between 1 and 50.',
  'Admins can set game timeout between 30 and 600 seconds.',
  'You can ignore channels you don\'t want Cipher in.',
  'If you find a bug, report it in the support server.',
  'Join the support server for updates and help.',
  'Good luck, and have fun cracking the cipher!'
];

const DEFAULT_SETTINGS = {
  cooldown: 300,
  pointsFirst: 50,
  pointsLater: 25,
  gameTimeout: 120,
  weeklyRole: null
};

const TICKET_FAQ = [
  { keywords: ['how', 'play', 'start', 'game'], answer: 'Use `/play` in the main channel. If it doesn\'t work, ask an admin to run `/channel setup`.' },
  { keywords: ['cooldown', 'wait', 'time'], answer: 'Cooldowns are set by admins with `/settings cooldown`. The default is 300 seconds (5 minutes).' },
  { keywords: ['box', 'open', 'reward'], answer: 'Boxes drop from wins. Open them with `/box open type:<bronze|diamond|wordy>`. View your boxes with `/inventory`.' },
  { keywords: ['boost', '2x', 'hint', '3hints'], answer: 'Boosts are activated with `/play 2x:true` or `/play 3hints:true`. They are consumed when the round starts.' },
  { keywords: ['leaderboard', 'rank', 'top'], answer: 'Use `/leaderboard` to see the weekly top 10 in your server. The global leaderboard is on our website.' },
  { keywords: ['event', 'winter', 'holiday', 'stage'], answer: 'Use `/event` to view the active seasonal event. Complete tasks to earn rewards.' },
  { keywords: ['ban', 'banned', 'unban'], answer: 'If you believe you were banned unfairly, a developer will review your case. Please wait for a staff member.' },
  { keywords: ['point', 'score', 'daily', 'cap'], answer: 'Round points stop counting after the daily cap (default 500). Boxes and event rewards are not capped.' },
  { keywords: ['help', 'command', 'guide'], answer: 'Use `/help` for a full guide, or `/help topic:<play|boxes|boosts|events|leaderboard>` for details.' },
  { keywords: ['bug', 'error', 'broken', 'crash'], answer: 'Thanks for reporting! A staff member will look into it. Please describe what happened.' },
  { keywords: ['invite', 'add', 'server'], answer: 'You can add Cipher to your server using the invite link on our website.' },
  { keywords: ['website', 'site', 'link'], answer: 'Our official website has the global leaderboard, rules, and more.' }
];

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initial = {
      botDevs: [],
      logChannel: null,
      feedbackChannel: null,
      bans: {},
      guilds: {},
      users: {},
      weekly: { lastReset: null, leader: null },
      dmEnabled: [],
      welcome: { enabled: false, channel: null },
      ticket: { enabled: false, channel: null },
      teamMembers: {},
      specials: {}
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (!Array.isArray(data.botDevs)) data.botDevs = [];
    if (typeof data.logChannel !== 'string') data.logChannel = null;
    if (typeof data.feedbackChannel !== 'string') data.feedbackChannel = null;
    if (!data.bans || typeof data.bans !== 'object' || Array.isArray(data.bans)) data.bans = {};
    if (!Array.isArray(data.dmEnabled)) data.dmEnabled = [];
    if (!data.welcome || typeof data.welcome !== 'object') data.welcome = { enabled: false, channel: null };
    if (!data.ticket || typeof data.ticket !== 'object') data.ticket = { enabled: false, channel: null };
    if (!data.teamMembers || typeof data.teamMembers !== 'object' || Array.isArray(data.teamMembers)) data.teamMembers = {};
    return data;
  } catch {
    return {
      botDevs: [],
      logChannel: null,
      feedbackChannel: null,
      bans: {},
      guilds: {},
      users: {},
      weekly: { lastReset: null, leader: null },
      dmEnabled: [],
      welcome: { enabled: false, channel: null },
      ticket: { enabled: false, channel: null },
      teamMembers: {},
      specials: {}
    };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function clampSettings(settings) {
  settings.cooldown = Math.min(Math.max(settings.cooldown, LIMITS.cooldown.min), LIMITS.cooldown.max);
  settings.pointsFirst = Math.min(Math.max(settings.pointsFirst, LIMITS.pointsFirst.min), LIMITS.pointsFirst.max);
  settings.pointsLater = Math.min(Math.max(settings.pointsLater, LIMITS.pointsLater.min), LIMITS.pointsLater.max);
  settings.gameTimeout = Math.min(Math.max(settings.gameTimeout, LIMITS.gameTimeout.min), LIMITS.gameTimeout.max);

  if (settings.pointsLater > settings.pointsFirst) {
    settings.pointsLater = settings.pointsFirst;
  }

  return settings;
}

function getGuildSettings(data, guildId) {
  if (!data.guilds[guildId]) {
    data.guilds[guildId] = {
      mainChannel: null,
      ignoredChannels: [],
      settings: { ...DEFAULT_SETTINGS }
    };
  }
  if (!data.guilds[guildId].settings) {
    data.guilds[guildId].settings = { ...DEFAULT_SETTINGS };
  }
  clampSettings(data.guilds[guildId].settings);
  return data.guilds[guildId];
}

function getUser(data, userId) {
  if (!data.users[userId]) {
    data.users[userId] = {
      totalPoints: 0,
      weeklyPoints: 0,
      guildPoints: {},
      lastPlayed: 0,
      dailyCount: 0,
      dailyPoints: 0,
      gamesPlayed: 0,
      winStreak: 0,
      bestWinStreak: 0,
      lastDailyReset: new Date().toISOString().slice(0, 10),
      level: { xp: 0, level: 1, totalXp: 0 },
      achievements: {},
      stats: {
        wins: 0,
        firstGuessWins: 0,
        boxesOpened: 0,
        boostsUsed: 0,
        feedbackSent: 0,
        bronzeBoxes: 0,
        diamondBoxes: 0,
        wordyBoxes: 0,
        slashBoxes: 0,
        use2x: 0,
        useHints: 0,
        specialsEntered: 0,
        specialsCrafted: 0,
        nightOwl: 0,
        earlyBird: 0,
        weekendGames: 0,
        serversPlayed: [],
        losses: 0,
        timeouts: 0
      },
      inventory: {
        boxes: { bronze: 0, diamond: 0, wordy: 0, slash: 0 },
        boosts: { '2x': 0, '3hints': 0 },
        titles: []
      },
      specials: {}
    };
  }
  if (!data.users[userId].inventory) {
    data.users[userId].inventory = {
      boxes: { bronze: 0, diamond: 0, wordy: 0, slash: 0 },
      boosts: { '2x': 0, '3hints': 0 },
      titles: []
    };
  }
  const user = data.users[userId];
  if (!user.specials) user.specials = {};
  if (!user.achievements || typeof user.achievements !== 'object' || Array.isArray(user.achievements)) {
    user.achievements = {};
  }
  if (!user.stats || typeof user.stats !== 'object' || Array.isArray(user.stats)) {
    user.stats = { serversPlayed: [] };
  }
  for (const stat of USER_COUNTER_STATS) {
    user.stats[stat] = user.stats[stat] || 0;
  }
  if (!Array.isArray(user.stats.serversPlayed)) user.stats.serversPlayed = [];
  if (!user.level || typeof user.level !== 'object' || Array.isArray(user.level)) {
    user.level = { xp: 0, level: 1, totalXp: 0 };
  }
  user.level.xp = user.level.xp || 0;
  user.level.level = user.level.level || 1;
  user.level.totalXp = user.level.totalXp || 0;
  if (user.weeklyPoints === undefined) user.weeklyPoints = 0;
  if (!user.guildPoints) user.guildPoints = {};
  if (user.dailyPoints === undefined) user.dailyPoints = 0;
  user.winStreak = user.winStreak || 0;
  user.bestWinStreak = user.bestWinStreak || 0;
  if (!user.inventory.boxes) user.inventory.boxes = { bronze: 0, diamond: 0, wordy: 0, slash: 0 };
  if (!user.inventory.boosts) user.inventory.boosts = { '2x': 0, '3hints': 0 };
  if (!Array.isArray(user.inventory.titles)) user.inventory.titles = [];
  if (user.inventory.selectedTitle === undefined) user.inventory.selectedTitle = null;
  for (const box of ['bronze', 'diamond', 'wordy', 'slash']) {
    if (user.inventory.boxes[box] === undefined) user.inventory.boxes[box] = 0;
  }
  for (const boost of ['2x', '3hints']) {
    if (user.inventory.boosts[boost] === undefined) user.inventory.boosts[boost] = 0;
  }
  return data.users[userId];
}

function getUserGuildPoints(user, guildId) {
  if (!user.guildPoints) user.guildPoints = {};
  if (!user.guildPoints[guildId]) {
    user.guildPoints[guildId] = { weekly: 0, total: 0 };
  }
  return user.guildPoints[guildId];
}

function getAchievementProgress(user, achievement) {
  const stats = user.stats || {};
  switch (achievement.type) {
    case 'gamesPlayed': return user.gamesPlayed || 0;
    case 'wins': return stats.wins || 0;
    case 'firstGuessWins': return stats.firstGuessWins || 0;
    case 'winStreak': return user.bestWinStreak || 0;
    case 'totalPoints': return user.totalPoints || 0;
    case 'boxesOpened': return stats.boxesOpened || 0;
    case 'boostsUsed': return stats.boostsUsed || 0;
    case 'level': return user.level?.level || 1;
    case 'titlesCount': return (user.inventory?.titles || []).length;
    case 'feedbackSent': return stats.feedbackSent || 0;
    case 'bronzeBoxes': return stats.bronzeBoxes || 0;
    case 'diamondBoxes': return stats.diamondBoxes || 0;
    case 'wordyBoxes': return stats.wordyBoxes || 0;
    case 'slashBoxes': return stats.slashBoxes || 0;
    case 'use2x': return stats.use2x || 0;
    case 'useHints': return stats.useHints || 0;
    case 'specialsEntered': return stats.specialsEntered || 0;
    case 'specialsCrafted': return stats.specialsCrafted || 0;
    case 'nightOwl': return stats.nightOwl || 0;
    case 'earlyBird': return stats.earlyBird || 0;
    case 'weekendGames': return stats.weekendGames || 0;
    case 'serversPlayed': return Array.isArray(stats.serversPlayed) ? stats.serversPlayed.length : 0;
    case 'losses': return stats.losses || 0;
    case 'timeouts': return stats.timeouts || 0;
    default: return 0;
  }
}

function checkAchievements(user) {
  if (!user.achievements || typeof user.achievements !== 'object' || Array.isArray(user.achievements)) {
    user.achievements = {};
  }
  if (!user.inventory) user.inventory = { titles: [] };
  if (!Array.isArray(user.inventory.titles)) user.inventory.titles = [];

  const unlocked = [];
  for (const achievement of ACHIEVEMENTS) {
    if (user.achievements[achievement.id]) continue;
    if (getAchievementProgress(user, achievement) < achievement.target) continue;

    user.achievements[achievement.id] = new Date().toISOString();
    unlocked.push(achievement);
    if (achievement.title && !user.inventory.titles.includes(achievement.title)) {
      user.inventory.titles.push(achievement.title);
    }
  }
  return unlocked;
}

function addXp(user, amount) {
  if (!user.level) user.level = { xp: 0, level: 1, totalXp: 0 };
  user.level.xp += amount;
  user.level.totalXp += amount;

  let leveledUp = false;
  let newLevel = user.level.level;
  while (user.level.xp >= newLevel * 100) {
    user.level.xp -= newLevel * 100;
    newLevel += 1;
    leveledUp = true;
  }
  user.level.level = newLevel;

  const unlockedAchievements = leveledUp ? checkAchievements(user) : [];
  return leveledUp
    ? { leveledUp: true, newLevel, unlockedAchievements }
    : { leveledUp: false, unlockedAchievements };
}

function getLevelReward(level) {
  const rewards = {
    2: { points: 100, box: 'bronze' },
    3: { points: 150, boosts: 1 },
    5: { points: 300, box: 'diamond' },
    10: { points: 500, box: 'wordy', title: 'Level 10' },
    15: { points: 750, boosts: 2 },
    20: { points: 1000, box: 'wordy', title: 'Level 20' },
    25: { points: 1500, boosts: 3 },
    30: { points: 2000, box: 'wordy', title: 'Level 30' },
    40: { points: 3000, title: 'Level 40' },
    50: { points: 5000, box: 'wordy', title: 'Level 50' },
    75: { points: 7500, title: 'Level 75' },
    100: { points: 10000, box: 'wordy', title: 'Level 100' }
  };
  if (rewards[level]) return rewards[level];
  return { points: 50 * level };
}

function applyLevelReward(user, level, guildId) {
  const reward = getLevelReward(level);
  if (reward.points) {
    user.totalPoints += reward.points;
    user.weeklyPoints += reward.points;
    if (guildId) {
      const gp = getUserGuildPoints(user, guildId);
      gp.weekly += reward.points;
      gp.total += reward.points;
    }
  }
  if (reward.box) {
    user.inventory.boxes[reward.box] = (user.inventory.boxes[reward.box] || 0) + 1;
  }
  if (reward.boosts) {
    const boostType = Math.random() < 0.5 ? '2x' : '3hints';
    user.inventory.boosts[boostType] = (user.inventory.boosts[boostType] || 0) + reward.boosts;
  }
  if (reward.title && !user.inventory.titles.includes(reward.title)) {
    user.inventory.titles.push(reward.title);
  }
  return reward;
}

function formatLevelUpMessage(level, reward) {
  const rewardParts = [];
  if (reward.points) rewardParts.push(`${reward.points} pts`);
  if (reward.box) rewardParts.push(`${reward.box.charAt(0).toUpperCase() + reward.box.slice(1)} Box`);
  if (reward.boosts) rewardParts.push(`${reward.boosts} boost(s)`);
  if (reward.title) rewardParts.push(`**${reward.title}** title`);

  return `\n\n🎉 **Level Up!** You reached **Level ${level}**!\nReward: ${rewardParts.join(' + ')}`;
}

function getGuildPoints(data, userId, guildId) {
  return getUserGuildPoints(getUser(data, userId), guildId);
}

function resetDailyIfNeeded(user) {
  const today = new Date().toISOString().slice(0, 10);
  if (user.lastDailyReset !== today) {
    user.dailyCount = 0;
    user.dailyPoints = 0;
    user.lastDailyReset = today;
  }
}

let lastWord = null;

function pickWord() {
  let word;
  do {
    word = WORDS[Math.floor(Math.random() * WORDS.length)];
  } while (word === lastWord && WORDS.length > 1);
  lastWord = word;
  return word;
}

function rollBox() {
  const r = Math.random() * 100;
  if (r < BOX_DROP_RATES.wordy) return 'wordy';
  if (r < BOX_DROP_RATES.wordy + BOX_DROP_RATES.diamond) return 'diamond';
  if (r < BOX_DROP_RATES.wordy + BOX_DROP_RATES.diamond + BOX_DROP_RATES.bronze) return 'bronze';
  return null;
}

function openBox(user, boxType, guildId) {
  const reward = BOX_REWARDS[boxType];
  const pts = Math.floor(Math.random() * (reward.points[1] - reward.points[0] + 1)) + reward.points[0];
  user.totalPoints += pts;
  user.weeklyPoints += pts;
  if (guildId) {
    const guildPoints = getUserGuildPoints(user, guildId);
    guildPoints.weekly += pts;
    guildPoints.total += pts;
  }

  const boostType = reward.boosts[Math.floor(Math.random() * reward.boosts.length)];
  user.inventory.boosts[boostType] = (user.inventory.boosts[boostType] || 0) + reward.boostTurns;

  let title = null;
  if (reward.title && !user.inventory.titles.includes(reward.title)) {
    user.inventory.titles.push(reward.title);
    title = reward.title;
  }

  return { pts, boostType, boostTurns: reward.boostTurns, title };
}

function createWinterEvent(progressKey = 'winter_holidays') {
  const now = new Date();
  const end = new Date(now.getTime() + EVENT_DURATION_DAYS * 24 * 60 * 60 * 1000);
  return {
    name: 'Winter Holidays',
    startDate: now.toISOString(),
    endDate: end.toISOString(),
    active: true,
    endAnnounced: false,
    progressKey
  };
}

function getActiveEvent(data) {
  if (!data.events) data.events = {};
  if (!data.events.winter_holidays) {
    data.events.winter_holidays = createWinterEvent();
  }

  const event = data.events.winter_holidays;
  if (!event.progressKey) event.progressKey = 'winter_holidays';
  if (event.active && new Date(event.endDate) < new Date()) {
    event.active = false;
  }
  return event;
}

function getUserEventProgress(user, eventKey) {
  if (!user.eventProgress) user.eventProgress = {};
  if (!user.eventProgress[eventKey]) {
    user.eventProgress[eventKey] = {
      stage: 1,
      tasks: {},
      completedStages: [],
      finalRewardClaimed: false
    };
  }

  const progress = user.eventProgress[eventKey];
  if (!progress.tasks) progress.tasks = {};
  if (!Array.isArray(progress.completedStages)) progress.completedStages = [];
  if (!progress.stage) progress.stage = 1;
  for (const task of EVENT_TASKS) {
    if (!progress.tasks[task.id]) {
      progress.tasks[task.id] = { progress: 0, completed: false };
    }
  }
  return progress;
}

function updateEventProgress(user, eventKey, updates, guildId, event) {
  if (!event.active) return [];

  const progress = getUserEventProgress(user, eventKey);
  if (progress.finalRewardClaimed) return [];

  const completedNow = [];
  for (const task of EVENT_TASKS) {
    const taskProgress = progress.tasks[task.id];
    if (taskProgress.completed || task.stage !== progress.stage) continue;

    if (updates[task.type] !== undefined) {
      if (task.type === 'winStreak') {
        taskProgress.progress = Math.max(taskProgress.progress, updates[task.type]);
      } else {
        taskProgress.progress += updates[task.type];
      }
      if (taskProgress.progress >= task.target) {
        taskProgress.completed = true;
        completedNow.push(task);
      }
    }
  }

  const stageTasks = EVENT_TASKS.filter(task => task.stage === progress.stage);
  const allDone = stageTasks.every(task => progress.tasks[task.id].completed);
  if (allDone && !progress.completedStages.includes(progress.stage)) {
    const completedStage = progress.stage;
    progress.completedStages.push(completedStage);
    const reward = STAGE_REWARDS[completedStage];
    if (reward) {
      user.totalPoints += reward.points;
      user.weeklyPoints += reward.points;
      if (guildId) {
        const guildPoints = getUserGuildPoints(user, guildId);
        guildPoints.weekly += reward.points;
        guildPoints.total += reward.points;
      }
      if (reward.box) {
        user.inventory.boxes[reward.box] = (user.inventory.boxes[reward.box] || 0) + 1;
      }
      if (reward.title && !user.inventory.titles.includes(reward.title)) {
        user.inventory.titles.push(reward.title);
      }
    }
    if (completedStage < 5) {
      progress.stage += 1;
    } else {
      progress.finalRewardClaimed = true;
    }
  }

  return completedNow;
}

function maskWord(word, hintCount = 2) {
  const letters = word.split('');
  const visibleIndices = new Set();
  const count = Math.max(1, Math.min(hintCount, word.length));
  while (visibleIndices.size < count) {
    visibleIndices.add(Math.floor(Math.random() * word.length));
  }
  return letters.map((ch, i) => (visibleIndices.has(i) ? ch : '▢')).join(' ');
}

const activeGames = new Map();
const cooldowns = new Map(); // userId -> { lastPlay, timeout }

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent
  ]
});

const apiServer = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.url === '/api/leaderboard') {
    try {
      const data = loadData();
      if (!data.bans) data.bans = {};

      const now = new Date();
      const sorted = Object.entries(data.users)
        .filter(([id]) => !isPermanentlyBanned(data, id, now))
        .map(([id, u]) => ({
          id,
          totalPoints: u.totalPoints || 0,
          weeklyPoints: u.weeklyPoints || 0,
          gamesPlayed: u.gamesPlayed || 0
        }))
        .filter(u => u.totalPoints > 0)
        .sort((a, b) => b.totalPoints - a.totalPoints)
        .slice(0, 100);

      const enriched = await Promise.all(sorted.map(async (u) => {
        const cached = client.users.cache.get(u.id);
        const user = cached || await client.users.fetch(u.id).catch(() => null);
        return {
          ...u,
          username: user ? user.username : 'Unknown',
          avatar: user ? user.displayAvatarURL({ extension: 'png', size: 128 }) : null
        };
      }));

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ leaderboard: enriched, updatedAt: new Date().toISOString() }));
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Failed to load leaderboard' }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

const apiPort = Number(process.env.SERVER_PORT || process.env.PORT || 3000);
apiServer.on('error', (err) => {
  console.error('Leaderboard API server error:', err);
});
apiServer.listen(apiPort, '0.0.0.0', () => {
  console.log(`Leaderboard API listening on 0.0.0.0:${apiPort}`);
});

client.once(Events.ClientReady, (c) => {
  console.log(`Cipher is online as ${c.user.tag}`);
  setRandomStatus();
  setInterval(setRandomStatus, 3 * 60 * 60 * 1000);
  startWeeklyCron();
  startDailyTipsCron();
  startEventCron();
});

client.on(Events.GuildMemberAdd, async (member) => {
  const data = loadData();
  if (!data.welcome.enabled || !data.welcome.channel) return;
  try {
    const channel = await client.channels.fetch(data.welcome.channel);
    if (!channel || !channel.isTextBased() || typeof channel.send !== 'function') return;
    const embed = new EmbedBuilder()
      .setTitle('👋 Welcome to the server!')
      .setDescription(`Hey ${member}, welcome!\n\nTry \`/play\` to start playing **Cipher** — the word-guessing game.\nUse \`/help\` to learn how to play.`)
      .setColor(0x6c7bff)
      .setThumbnail(member.user.displayAvatarURL({ extension: 'png', size: 128 }));
    await channel.send({ embeds: [embed] });
  } catch (error) {
    console.error('[Welcome] Error:', error);
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;

  const data = loadData();
  if (!data.ticket.enabled || !data.ticket.channel) return;
  if (message.channelId !== data.ticket.channel) return;

  try {
    const thread = await message.channel.threads.create({
      name: `ticket-${message.author.username}`.slice(0, 100),
      type: ChannelType.PrivateThread,
      invitable: false
    });
    await thread.members.add(message.author.id);
    await thread.send(`👋 Hello ${message.author}, a staff member will be with you shortly.\n\nWhile you wait, tell me your question and I'll try to answer it.`);

    const lower = message.content.toLowerCase();
    const match = TICKET_FAQ.find(faq => faq.keywords.some(keyword => lower.includes(keyword)));
    if (match) {
      await thread.send(`💡 **Possible answer:** ${match.answer}`);
    } else {
      await thread.send(`🤔 I don't know the answer to that. A staff member will help you soon.`);
    }
    await sendLog(data, `🎫 **${message.author.tag}** opened a ticket: ${thread}`);
  } catch (error) {
    console.error('[Ticket] Error:', error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isAutocomplete()) {
    if (interaction.commandName === 'title') {
      try {
        const data = loadData();
        const user = getUser(data, interaction.user.id);
        const titles = ['None', ...user.inventory.titles];
        const focused = interaction.options.getFocused().toLowerCase();
        const filtered = titles.filter(title => title.toLowerCase().includes(focused)).slice(0, 25);
        await interaction.respond(filtered.map(title => ({ name: title, value: title })));
      } catch (error) {
        console.error('[Title] Autocomplete failed:', error);
      }
    }
    return;
  }

  const isAchievementSelect = interaction.isStringSelectMenu() && interaction.customId === 'ach_select';
  const isAchievementButton = interaction.isButton() && /^ach_(prev|next|all):/.test(interaction.customId);
  if (isAchievementSelect || isAchievementButton) {
    try {
      await handleAchievementComponent(interaction);
    } catch (error) {
      console.error('[Achievements] Component interaction failed:', error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: 'Could not update the achievements view. Please try again.',
          flags: MessageFlags.Ephemeral
        });
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;
  console.log(`[DEBUG] Command: ${interaction.commandName}`);
  try {
    if (interaction.commandName === 'play') await handlePlay(interaction);
    else if (interaction.commandName === 'specials') await handleSpecials(interaction);
    else if (interaction.commandName === 'leaderboard') await handleLeaderboard(interaction);
    else if (interaction.commandName === 'inventory') await handleInventory(interaction);
    else if (interaction.commandName === 'title') await handleTitle(interaction);
    else if (interaction.commandName === 'achievements') await handleAchievements(interaction);
    else if (interaction.commandName === 'help') await handleHelp(interaction);
    else if (interaction.commandName === 'box') await handleBox(interaction);
    else if (interaction.commandName === 'event') await handleEvent(interaction);
    else if (interaction.commandName === 'notifyme') await handleNotifyMe(interaction);
    else if (interaction.commandName === 'feedback') await handleFeedback(interaction);
    else if (interaction.commandName === 'settings') await handleSettings(interaction);
    else if (interaction.commandName === 'channel') await handleChannel(interaction);
    else if (interaction.commandName === 'bot') await handleBot(interaction);
    else if (interaction.commandName === 'set' || interaction.commandName === 'ban' || interaction.commandName === 'unban') await handleBot(interaction);
    else if (interaction.commandName === 'fakeban') await handleFakeBan(interaction);
    else if (interaction.commandName === 'welcome') await handleWelcome(interaction);
    else if (interaction.commandName === 'ticket') await handleTicket(interaction);
  } catch (err) {
    console.error(err);
    recentErrors.push(`${new Date().toISOString()}: ${err.message}`);
    if (recentErrors.length > 20) recentErrors.shift();
    const msg = `Error: ${err.message}`.slice(0, 1900);
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
    } else {
      await interaction.reply({ content: msg, flags: MessageFlags.Ephemeral }).catch(() => {});
    }
  }
});

async function handleAchievements(interaction) {
  const data = loadData();
  const user = getUser(data, interaction.user.id);
  checkAchievements(user);
  saveData(data);

  await interaction.reply({
    embeds: [buildAchievementsEmbed(user, 'all', 0)],
    components: buildAchievementsComponents('all', 0),
    flags: MessageFlags.Ephemeral
  });
}

function getAchievementsByCategory(categoryId) {
  if (categoryId === 'all') return ACHIEVEMENTS;
  if (categoryId === 'specials') {
    return ACHIEVEMENTS.filter(achievement => achievement.type.startsWith('specials'));
  }

  const categoryIds = new Set(['all', 'specials', 'other']);
  const knownTypes = new Set(ACHIEVEMENT_CATEGORIES
    .filter(category => !categoryIds.has(category.id))
    .map(category => category.id));
  if (categoryId === 'other') {
    return ACHIEVEMENTS.filter(achievement =>
      !knownTypes.has(achievement.type) && !achievement.type.startsWith('specials'));
  }
  return ACHIEVEMENTS.filter(achievement => achievement.type === categoryId);
}

function buildAchievementsEmbed(user, categoryId, page) {
  const category = ACHIEVEMENT_CATEGORIES.find(item => item.id === categoryId) || ACHIEVEMENT_CATEGORIES[0];
  const filtered = getAchievementsByCategory(category.id);
  const totalPages = Math.max(1, Math.ceil(filtered.length / 20));
  const currentPage = Math.min(Math.max(page, 0), totalPages - 1);
  const unlocked = ACHIEVEMENTS.filter(achievement => user.achievements[achievement.id]);
  const unlockedInCategory = filtered.filter(achievement => user.achievements[achievement.id]).length;
  const percent = Math.round((unlocked.length / ACHIEVEMENTS.length) * 100);
  const lines = filtered
    .slice(currentPage * 20, currentPage * 20 + 20)
    .map(achievement => {
      const done = user.achievements[achievement.id] ? '✅' : '🔒';
      const progress = getAchievementProgress(user, achievement);
      const progressText = user.achievements[achievement.id] ? '' : ` (${progress}/${achievement.target})`;
      return `${done} ${achievement.emoji} **${achievement.name}** — ${achievement.desc}${progressText}`;
    })
    .join('\n') || 'No achievements in this category.';

  return new EmbedBuilder()
    .setTitle(`🏆 Achievements — ${category.emoji} ${category.name}`)
    .setDescription(`**${unlocked.length}/${ACHIEVEMENTS.length}** unlocked (${percent}%)\n**${unlockedInCategory}/${filtered.length}** in this category · Page ${currentPage + 1}/${totalPages}\n\n${lines}`)
    .setColor(0xfbbf24)
    .setFooter({ text: 'Use the dropdown to filter achievements; buttons change pages' });
}

function buildAchievementsComponents(categoryId, page) {
  const category = ACHIEVEMENT_CATEGORIES.find(item => item.id === categoryId) || ACHIEVEMENT_CATEGORIES[0];
  const totalPages = Math.max(1, Math.ceil(getAchievementsByCategory(category.id).length / 20));
  const currentPage = Math.min(Math.max(page, 0), totalPages - 1);
  const select = new StringSelectMenuBuilder()
    .setCustomId('ach_select')
    .setPlaceholder('Choose a category...')
    .addOptions(ACHIEVEMENT_CATEGORIES.map(item => ({
      label: item.name,
      value: item.id,
      emoji: item.emoji,
      default: item.id === category.id
    })));
  const selectRow = new ActionRowBuilder().addComponents(select);
  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`ach_prev:${category.id}:${currentPage}`)
      .setLabel('◀ Previous')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(totalPages <= 1),
    new ButtonBuilder()
      .setCustomId(`ach_next:${category.id}:${currentPage}`)
      .setLabel('Next ▶')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(totalPages <= 1),
    new ButtonBuilder()
      .setCustomId('ach_all:all:0')
      .setLabel('🏆 All')
      .setStyle(ButtonStyle.Primary)
  );
  return [selectRow, buttonRow];
}

async function handleAchievementComponent(interaction) {
  let categoryId = 'all';
  let page = 0;
  if (interaction.isStringSelectMenu()) {
    const selected = ACHIEVEMENT_CATEGORIES.find(category => category.id === interaction.values[0]);
    if (selected) categoryId = selected.id;
  } else {
    const [action, selectedCategory, selectedPage] = interaction.customId.split(':');
    const selected = ACHIEVEMENT_CATEGORIES.find(category => category.id === selectedCategory);
    if (!selected) {
      return interaction.reply({ content: 'That achievements category is no longer available.', flags: MessageFlags.Ephemeral });
    }
    categoryId = selected.id;
    const previousPage = Number.parseInt(selectedPage, 10);
    const totalPages = Math.max(1, Math.ceil(getAchievementsByCategory(categoryId).length / 20));
    if (Number.isInteger(previousPage) && totalPages > 1) {
      if (action === 'ach_prev') page = (previousPage - 1 + totalPages) % totalPages;
      else if (action === 'ach_next') page = (previousPage + 1) % totalPages;
    }
    if (action === 'ach_all') {
      categoryId = 'all';
      page = 0;
    }
  }

  const data = loadData();
  const user = getUser(data, interaction.user.id);
  checkAchievements(user);
  saveData(data);
  await interaction.update({
    embeds: [buildAchievementsEmbed(user, categoryId, page)],
    components: buildAchievementsComponents(categoryId, page)
  });
}

async function handlePlay(interaction) {
  const data = loadData();
  const guildId = interaction.guildId;
  const channelId = interaction.channelId;
  const guild = getGuildSettings(data, guildId);

  if (!guild.mainChannel) {
    return interaction.reply({
      content: 'Cipher is not set up in this server. An admin must run `/channel setup` first.',
      flags: MessageFlags.Ephemeral
    });
  }

  if (channelId !== guild.mainChannel) {
    return interaction.reply({
      content: `Cipher only works in <#${guild.mainChannel}>.`,
      flags: MessageFlags.Ephemeral
    });
  }

  if (guild.ignoredChannels.includes(channelId)) {
    return interaction.reply({ content: 'This channel is ignored.', flags: MessageFlags.Ephemeral });
  }

  if (activeGames.has(channelId)) {
    return interaction.reply({ content: 'A game is already running in this channel.', flags: MessageFlags.Ephemeral });
  }

  const user = getUser(data, interaction.user.id);
  if (isBanned(data, interaction.user.id)) {
    const banInfo = getBanInfo(data, interaction.user.id);
    const expires = banInfo.expiresAt
      ? `until ${new Date(banInfo.expiresAt).toLocaleString()}`
      : 'permanently';
    return interaction.reply({
      content: `🚫 You are banned from playing Cipher ${expires}.\n\nReason: ${banInfo.reason || 'No reason provided.'}`,
      flags: MessageFlags.Ephemeral
    });
  }

  resetDailyIfNeeded(user);
  const overCap = (user.dailyPoints || 0) >= DAILY_POINTS_CAP;

  const want2x = interaction.options.getBoolean('2x') || false;
  const wantHints = interaction.options.getBoolean('3hints') || false;

  let use2x = false;
  let useHints = 2;
  if (want2x) {
    if (overCap) {
      return interaction.reply({
        content: '⚠️ You have reached today\'s points cap. Using a 2x boost now would be wasted — points won\'t be counted until tomorrow.',
        flags: MessageFlags.Ephemeral
      });
    }
    if ((user.inventory.boosts['2x'] || 0) <= 0) {
      return interaction.reply({ content: 'You don\'t have any **2x** boosts.', flags: MessageFlags.Ephemeral });
    }
    use2x = true;
    user.inventory.boosts['2x'] -= 1;
  }

  if (wantHints) {
    if ((user.inventory.boosts['3hints'] || 0) <= 0) {
      return interaction.reply({ content: 'You don\'t have any **3 hints** boosts.', flags: MessageFlags.Ephemeral });
    }
    useHints = 3;
    user.inventory.boosts['3hints'] -= 1;
  }
  const boostNote = [];
  if (use2x) boostNote.push('2x boost active');
  if (useHints === 3) boostNote.push('3 hints boost active');
  const boostText = boostNote.length > 0 ? `\n\n⚡ **Boosts:** ${boostNote.join(', ')}` : '';

  const now = Date.now();
  const cdEntry = cooldowns.get(interaction.user.id);
  const lastPlay = cdEntry ? cdEntry.lastPlay : 0;
  const elapsed = Math.floor((now - lastPlay) / 1000);
  if (elapsed < guild.settings.cooldown) {
    const remaining = guild.settings.cooldown - elapsed;
    return interaction.reply({
      content: `Cooldown active. Try again in **${remaining}s**.`,
      flags: MessageFlags.Ephemeral
    });
  }

  const event = getActiveEvent(data);
  const isTestingAtStart = testingChannels.has(channelId);
  let eventStartMsg = '';
  let eventStartStageLog = null;
  if (event.active && !isTestingAtStart) {
    const progress = getUserEventProgress(user, event.progressKey);
    const previousStage = progress.stage;
    const stageWasCompleted = progress.completedStages.includes(previousStage);
    const eventStartUpdates = { plays: 1 };
    if (use2x) eventStartUpdates.use2x = 1;
    if (useHints === 3) eventStartUpdates.useHints = 1;
    const completedTasks = updateEventProgress(user, event.progressKey, eventStartUpdates, interaction.guildId, event);
    if (completedTasks.length > 0) {
      eventStartMsg = `\n\n🎄 Event tasks completed: ${completedTasks.map(task => task.desc).join(', ')}.`;
    }
    if (!stageWasCompleted && progress.completedStages.includes(previousStage)) {
      eventStartStageLog = `🎄 **${interaction.user.tag}** completed event stage **${previousStage}** in **${interaction.guild?.name || 'Unknown server'}**.`;
      const reward = STAGE_REWARDS[previousStage];
      const stageReward = `${reward.points} points${reward.box ? ` and a ${reward.box.charAt(0).toUpperCase() + reward.box.slice(1)} Box` : ''}${reward.title ? ` and the ${reward.title} title` : ''}`;
      eventStartMsg += `\n🏆 Stage ${previousStage} complete! Reward: ${stageReward}.`;
    }
  }

  const word = pickWord();
  const masked = maskWord(word, useHints);
  activeGames.set(channelId, { word, attempts: 0, userId: interaction.user.id });
  const showHelpHint = (user.gamesPlayed || 0) < 3;
  user.dailyCount += 1;
  user.gamesPlayed = (user.gamesPlayed || 0) + 1;
  if (!isTestingAtStart) {
    if (use2x || useHints === 3) user.stats.boostsUsed += 1;
    if (use2x) user.stats.use2x += 1;
    if (useHints === 3) user.stats.useHints += 1;
    const playedAt = new Date();
    const hour = playedAt.getUTCHours();
    const day = playedAt.getUTCDay();
    if (hour < 4) user.stats.nightOwl += 1;
    if (hour >= 5 && hour < 7) user.stats.earlyBird += 1;
    if (day === 0 || day === 6) user.stats.weekendGames += 1;
    if (guildId && !user.stats.serversPlayed.includes(guildId)) {
      user.stats.serversPlayed.push(guildId);
    }
  }
  let startUnlockedAchievements = [];
  let startLevelMsg = '';
  if (!isTestingAtStart) {
    const startXp = addXp(user, 10);
    if (startXp.leveledUp) {
      startUnlockedAchievements.push(...startXp.unlockedAchievements);
      const reward = applyLevelReward(user, startXp.newLevel, guildId);
      startLevelMsg = formatLevelUpMessage(startXp.newLevel, reward);
    }
  }
  startUnlockedAchievements.push(...checkAchievements(user));
  const startAchievementMsg = startUnlockedAchievements.length
    ? `\n\n🏆 Achievement unlocked: ${startUnlockedAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
    : '';
  if (cdEntry && cdEntry.timeout) clearTimeout(cdEntry.timeout);
  const timeout = setTimeout(async () => {
    try {
      const cooldownUser = await client.users.fetch(interaction.user.id);
      await cooldownUser.send({
        content: `⏰ Your Cipher cooldown has ended! You can play again in <#${interaction.channelId}>.`
      });
    } catch (err) {
      console.warn(`Failed to send cooldown-ended DM to user ${interaction.user.id}:`, err);
    }
    cooldowns.delete(interaction.user.id);
  }, guild.settings.cooldown * 1000);
  cooldowns.set(interaction.user.id, { lastPlay: now, timeout });
  saveData(data);
  if (eventStartStageLog) void sendLog(data, eventStartStageLog);

  const embed = new EmbedBuilder()
    .setTitle(`${EMOJIS.play} Cipher`)
    .setDescription(`Guess the word: **${masked}**\n\nType your guess in this channel.${showHelpHint ? '\n\n💡 New here? Type `/help` to learn how to play.' : ''}${overCap ? '\n\n⚠️ You have reached today\'s points cap. You can still play for event tasks, but points won\'t be counted until tomorrow.' : ''}${boostText}${eventStartMsg}${startLevelMsg}${startAchievementMsg}`)
    .setColor(0x5865F2)
    .setFooter({ text: `First guess = ${guild.settings.pointsFirst} pts | Later = ${guild.settings.pointsLater} pts` });

  await interaction.reply({ embeds: [embed] });

  const filter = (msg) => msg.author.id === interaction.user.id && msg.content.length > 0;
  const collector = interaction.channel.createMessageCollector({ filter, time: guild.settings.gameTimeout * 1000 });

  collector.on('collect', async (msg) => {
    const guess = msg.content.trim().toLowerCase();
    const game = activeGames.get(channelId);
    if (!game) return;
    game.attempts += 1;

    if (guess === word) {
      collector.stop('correct');
      activeGames.delete(channelId);
      const isTestingNow = testingChannels.has(channelId);
      const d = loadData();
      const u = getUser(d, interaction.user.id);
      const event = getActiveEvent(d);
      resetDailyIfNeeded(u);
      const pts = game.attempts === 1 ? guild.settings.pointsFirst : guild.settings.pointsLater;
      let finalPts = pts;
      if (use2x) finalPts *= 2;
      const cappedPts = overCap ? 0 : finalPts;
      let levelMsg = '';
      let unlockedAchievements = [];

      if (!isTestingNow) {
        u.totalPoints += cappedPts;
        u.weeklyPoints += cappedPts;
        const gp = getGuildPoints(d, interaction.user.id, guildId);
        gp.weekly += cappedPts;
        gp.total += cappedPts;
        u.dailyPoints = (u.dailyPoints || 0) + cappedPts;
        u.winStreak += 1;
        if (u.winStreak > u.bestWinStreak) u.bestWinStreak = u.winStreak;
        u.stats.wins += 1;
        if (game.attempts === 1) u.stats.firstGuessWins += 1;
        let xpGained = 25;
        if (game.attempts === 1) xpGained += 15;
        const xpResult = addXp(u, xpGained);
        if (xpResult.leveledUp) {
          unlockedAchievements.push(...xpResult.unlockedAchievements);
          const reward = applyLevelReward(u, xpResult.newLevel, guildId);
          levelMsg = formatLevelUpMessage(xpResult.newLevel, reward);
        }
      }

      let boxMsg = '';
      if (!isTestingNow) {
        const dropped = rollBox();
        if (dropped) {
          u.inventory.boxes[dropped] = (u.inventory.boxes[dropped] || 0) + 1;
          boxMsg = `\n\n${BOX_EMOJIS[dropped]} You found a **${dropped.charAt(0).toUpperCase() + dropped.slice(1)} Box**! Open it with \`/box open\`.`;
        }
        const specials = getSpecialsData(d);
        const destination = SPECIALS_DESTINATIONS[specials.active];
        const droppedItem = destination && rollSpecialsItem();
        if (droppedItem) {
          const userSpecials = getUserSpecials(u, specials.active);
          userSpecials.items[droppedItem] = (userSpecials.items[droppedItem] || 0) + 1;
          const itemInfo = destination.items[droppedItem];
          boxMsg += `\n\n${itemInfo.emoji} You found a **${itemInfo.name}**! (${itemInfo.rarity})`;
        }
      }

      let eventMsg = '';
      let completedStageLog = null;
      if (!isTestingNow && event.active) {
        const progress = getUserEventProgress(u, event.progressKey);
        const previousStage = progress.stage;
        const stageWasCompleted = progress.completedStages.includes(previousStage);
        const eventUpdates = {
          wins: 1,
          points: cappedPts,
          firstGuessWins: game.attempts === 1 ? 1 : 0,
          winStreak: u.winStreak
        };

        const completedTasks = updateEventProgress(u, event.progressKey, eventUpdates, interaction.guildId, event);
        if (completedTasks.length > 0) {
          eventMsg = `\n\n🎄 Event tasks completed: ${completedTasks.map(task => task.desc).join(', ')}.`;
        }
        if (!stageWasCompleted && progress.completedStages.includes(previousStage)) {
          completedStageLog = `🎄 **${interaction.user.tag}** completed event stage **${previousStage}** in **${interaction.guild?.name || 'Unknown server'}**.`;
          const reward = STAGE_REWARDS[previousStage];
          const stageReward = `${reward.points} points${reward.box ? ` and a ${reward.box.charAt(0).toUpperCase() + reward.box.slice(1)} Box` : ''}${reward.title ? ` and the ${reward.title} title` : ''}`;
          eventMsg += `\n🏆 Stage ${previousStage} complete! Reward: ${stageReward}.`;
        }
      }
      unlockedAchievements.push(...checkAchievements(u));
      const achievementMsg = unlockedAchievements.length
        ? `\n\n🏆 Achievement unlocked: ${unlockedAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
        : '';
      saveData(d);
      if (!isTestingNow) {
        if (completedStageLog) void sendLog(d, completedStageLog);
        void sendLog(d, `🏆 **${interaction.user.tag}** won a round in **${interaction.guild?.name || 'Unknown server'}** (+${cappedPts} pts).`);
      }

      const winEmbed = new EmbedBuilder()
        .setTitle(`${EMOJIS.win} Correct!`)
        .setDescription(`The word was **${word}**.\n${isTestingNow ? '🧪 Testing mode — no points saved.' : overCap ? '⚠️ Daily points cap reached — **0 points** counted. You can still play for event tasks.' : `You earned **${finalPts}** points.${use2x ? ' (2x boost applied)' : ''}`}${boxMsg}${levelMsg}${eventMsg}${achievementMsg}`)
        .setColor(0x57F287);
      await msg.reply({ embeds: [winEmbed] });
    } else {
      await msg.reply(`Wrong guess. The word is still: **${maskWord(word)}**`);
    }
  });

  collector.on('end', (collected, reason) => {
    if (reason === 'time') {
      activeGames.delete(channelId);
      let timeoutAchievements = [];
      if (!testingChannels.has(channelId)) {
        const data = loadData();
        const user = getUser(data, interaction.user.id);
        user.winStreak = 0;
        user.stats.losses += 1;
        user.stats.timeouts += 1;
        timeoutAchievements = checkAchievements(user);
        saveData(data);
      }
      const achievementMsg = timeoutAchievements.length
        ? `\n\n🏆 Achievement unlocked: ${timeoutAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
        : '';
      interaction.followUp(`Time is up. The word was **${word}**.${achievementMsg}`);
    }
  });
}

async function handleLeaderboard(interaction) {
  console.log('[Leaderboard] Command received');
  await interaction.deferReply();
  console.log('[Leaderboard] Deferred');

  const data = loadData();
  const guildId = interaction.guildId;
  const now = new Date();

  let memberIds = new Set();
  try {
    const guild = client.guilds.cache.get(guildId) || await client.guilds.fetch(guildId);
    let members;
    if (guild.members.cache.size >= guild.memberCount) {
      members = guild.members.cache;
    } else {
      members = await Promise.race([
          guild.members.fetch(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 5000))
        ]).catch(() => guild.members.cache);
    }
    memberIds = new Set(members.map(member => member.id));
    console.log(`[Leaderboard] Members found: ${memberIds.size}`);
  } catch (err) {
    console.error('[Leaderboard] members fetch error:', err);
  }

  const sorted = Object.entries(data.users)
    .filter(([id]) => memberIds.has(id) && !isPermanentlyBanned(data, id, now))
    .map(([id, user]) => [id, user.guildPoints?.[guildId]?.weekly || 0])
    .filter(([, pts]) => pts > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  if (sorted.length === 0) {
    return interaction.editReply({ content: 'No scores yet this week in this server.' });
  }

  const lines = sorted.map(([id, pts], i) => {
    const title = data.users[id]?.inventory?.selectedTitle;
    const teamRole = data.teamMembers?.[id];
    const badge = teamRole && TEAM_ROLES[teamRole] ? `${TEAM_ROLES[teamRole].emoji} ` : '';
    const roleText = teamRole && TEAM_ROLES[teamRole] ? ` *(${TEAM_ROLES[teamRole].name})*` : '';
    const titleText = title ? ` *(${title})*` : '';
    return `${i + 1}. ${badge}<@${id}>${roleText}${titleText} — **${pts}** points`;
  });
  const embed = new EmbedBuilder()
    .setTitle(`${EMOJIS.leaderboard} Cipher Weekly Leaderboard`)
    .setDescription(lines.join('\n'))
    .setColor(0xFEE75C)
    .setFooter({ text: `${interaction.guild.name} · Resets every Sunday at 00:00 UTC` });

  await interaction.editReply({ embeds: [embed] });
}

async function handleInventory(interaction) {
  const data = loadData();
  const user = getUser(data, interaction.user.id);
  const inv = user.inventory;
  const gp = user.guildPoints?.[interaction.guildId] || { weekly: 0, total: 0 };
  const lvl = user.level;
  const xpNeeded = lvl.level * 100;
  const filledXp = Math.min(10, Math.max(0, Math.round((lvl.xp / xpNeeded) * 10)));
  const xpBar = '█'.repeat(filledXp) + '░'.repeat(10 - filledXp);

  const embed = new EmbedBuilder()
    .setTitle('🎒 Your Inventory')
    .setColor(0x6c7bff)
    .setThumbnail(interaction.user.displayAvatarURL({ extension: 'png', size: 128 }))
    .addFields(
      {
        name: '📊 Points',
        value: `**Total:** ${user.totalPoints}\n**This Server:** ${gp.total}\n**Weekly:** ${gp.weekly}\n**Daily:** ${user.dailyPoints || 0} / ${DAILY_POINTS_CAP}`,
        inline: true
      },
      {
        name: '⭐ Level',
        value: `**Level:** ${lvl.level}\n**XP:** ${lvl.xp} / ${xpNeeded}\n\`${xpBar}\`\n**Total XP:** ${lvl.totalXp}`,
        inline: true
      },
      {
        name: '🎮 Stats',
        value: `**Games:** ${user.gamesPlayed || 0}\n**Win Streak:** ${user.winStreak || 0}\n**Best Streak:** ${user.bestWinStreak || 0}`,
        inline: true
      },
      {
        name: '📦 Boxes',
        value: `🥉 Bronze: **${inv.boxes.bronze}**\n💎 Diamond: **${inv.boxes.diamond}**\n📖 Wordy: **${inv.boxes.wordy}**\n📦 Slash: **${inv.boxes.slash}**`,
        inline: true
      },
      {
        name: '⚡ Boosts',
        value: `**2x:** ${inv.boosts['2x']} turns\n**3 Hints:** ${inv.boosts['3hints']} turns`,
        inline: true
      },
      {
        name: '🏅 Title',
        value: inv.selectedTitle ? `**${inv.selectedTitle}**` : 'None',
        inline: true
      },
      {
        name: '💡 Quick Actions',
        value: '`/box open` — Open a box\n`/play` — Start a game\n`/event` — View event',
        inline: true
      }
    )
    .setFooter({ text: 'Cipher · Use /help for the full guide' });

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function handleTitle(interaction) {
  const data = loadData();
  const user = getUser(data, interaction.user.id);
  const sub = interaction.options.getSubcommand();

  if (sub === 'list') {
    if (user.inventory.titles.length === 0) {
      return interaction.reply({ content: 'You have no titles yet.', flags: MessageFlags.Ephemeral });
    }
    const lines = user.inventory.titles.map(title => `• ${title}${title === user.inventory.selectedTitle ? ' *(equipped)*' : ''}`);
    const embed = new EmbedBuilder()
      .setTitle('🏅 Your Titles')
      .setDescription(lines.join('\n'))
      .setColor(0x6c7bff);
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }

  if (sub === 'change') {
    const chosen = interaction.options.getString('title');
    if (chosen === 'None') {
      user.inventory.selectedTitle = null;
      saveData(data);
      return interaction.reply({ content: 'Title unequipped.', flags: MessageFlags.Ephemeral });
    }
    if (!user.inventory.titles.includes(chosen)) {
      return interaction.reply({ content: 'You don\'t own that title.', flags: MessageFlags.Ephemeral });
    }
    user.inventory.selectedTitle = chosen;
    saveData(data);
    return interaction.reply({ content: `Equipped title: **${chosen}**`, flags: MessageFlags.Ephemeral });
  }
}

async function handleHelp(interaction) {
  const topic = interaction.options.getString('topic');

  if (!topic) {
    const embed = new EmbedBuilder()
      .setTitle('🎮 Cipher — Quick Help')
      .setDescription('Welcome to Cipher! Here is everything you need to get started.')
      .addFields(
        { name: '🎯 How to Play', value: 'Use `/play` to start a round.\nGuess the hidden word in the channel.\n**First guess = 50 pts** · **Later = 25 pts**\n\nUse `/play 2x:true` or `/play 3hints:true` to activate boosts.', inline: false },
        { name: '📦 Boxes & Rewards', value: 'Win a round → chance to drop a box.\nUse `/box open type:<bronze|diamond|wordy>` to open.\nUse `/inventory` to view your items.', inline: false },
        { name: '🏆 Achievements', value: 'Use `/achievements` to track your progress and unlock titles.', inline: false },
        { name: '⭐ Level & XP', value: 'Earn XP by starting and winning rounds. Level up to earn points, boxes, boosts, or titles. View progress with `/inventory`.', inline: false },
        { name: '⚡ Boosts', value: '**2x** — Doubles points from a winning round.\n**3 Hints** — Reveals 3 letters instead of 2.\nActivate with `/play 2x:true` and/or `/play 3hints:true`.', inline: false },
        { name: '🏆 Leaderboard', value: 'Use `/leaderboard` to see the weekly top 10 in your server.\nResets every Sunday at 00:00 UTC.', inline: false },
        { name: '🎄 Events', value: 'Use `/event` to view the active seasonal event.\nComplete tasks to earn exclusive rewards.', inline: false },
        { name: '🔔 Notifications', value: 'Use `/notifyme on` to receive daily tips and reminders via DM.\nUse `/notifyme off` to disable.', inline: false },
        { name: '💡 Tip', value: 'Use `/help topic:<name>` for detailed help on a specific topic.', inline: false }
      )
      .setColor(0x6c7bff)
      .setFooter({ text: 'Cipher · Use /help topic:<name> for more details' });

    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }

  const topics = {
    play: {
      title: '🎯 How to Play',
      desc: '**Start a round:** `/play`\n**Guess the word:** Type your guess in the same channel.\n**Scoring:** First guess = 50 pts · Later = 25 pts.\n**Cooldown:** Wait between rounds (default 300s).\n**Daily cap:** Round points stop counting after 500/day.\n\n**Boosts:** `/play 2x:true` (double points) or `/play 3hints:true` (extra letters).\n**Tip:** Use `/help topic:boosts` for more on boosts.'
    },
    boxes: {
      title: '📦 Boxes & Rewards',
      desc: '**Drop rates:** Bronze 5% · Diamond 3% · Wordy 3%.\n**Bronze:** 50–150 pts + 1-turn boost.\n**Diamond:** 200–500 pts + 3-turn boost.\n**Wordy:** 300–800 pts + 5-turn boost + Wordy Master title.\n**Slash:** 300–600 pts + 3-turn boost + Slash Box title.\n\n**Open boxes:** `/box open type:<bronze|diamond|wordy|slash>`\n**View inventory:** `/inventory`'
    },
    boosts: {
      title: '⚡ Boosts',
      desc: '**2x Multiplier:** Doubles points from a winning round.\n**3 Hints:** Reveals 3 letters instead of 2.\n\n**Activate:** `/play 2x:true` and/or `/play 3hints:true`.\n**Note:** Boosts are consumed when the round starts, even if you lose.\n**View boosts:** `/inventory`'
    },
    events: {
      title: '🎄 Seasonal Events',
      desc: '**Duration:** 20 days per event.\n**Stages:** 5 stages, 3 tasks each.\n**Rewards:** Stage rewards + final reward.\n**Current event:** Winter Holidays.\n\n**View event:** `/event`\n**Track progress:** Tasks update automatically after each round.'
    },
    leaderboard: {
      title: '🏆 Leaderboard',
      desc: '**Weekly leaderboard:** `/leaderboard` shows the top 10 in your server.\n**Resets:** Every Sunday at 00:00 UTC.\n**Weekly champion:** Top player gets a Wordy Box + title.\n**Global leaderboard:** Visit our website for the all-time top 100.'
    },
    achievements: {
      title: '🏆 Achievements',
      desc: '**Achievements** are permanent goals you unlock by playing.\n\n**Examples:**\n• Play 10 games → **Getting Started**\n• Win 50 games → **Champion**\n• Win 10 first-guess → **Sharpshooter**\n• Open 100 boxes → **Box Factory**\n• Reach Level 10 → **Level 10**\n\n**View achievements:** `/achievements`\n**Titles:** Some achievements unlock titles you can equip with `/title change`.'
    },
    level: {
      title: '⭐ Level & XP',
      desc: '**XP:** Earned from playing rounds (`/play`).\n**Level:** Increases when you collect enough XP.\n**Rewards:** Each level gives a small reward (points, boxes, boosts, titles).\n**View level:** `/inventory`\n\n**XP sources:** Play a round (+10), win (+25), first-guess win (+15 extra).'
    },
    tickets: {
      title: '🎫 Support Tickets',
      desc: '**For support server only.**\n**Open a ticket:** Type your question in the ticket channel.\n**Bot answers:** It tries to answer from FAQ.\n**If no answer:** A staff member will help you soon.\n**Close ticket:** `/ticket close` (inside the thread).\n\n**Configure:** `/ticket #channel on` or `/ticket off` (Manage Server required).'
    },
    welcome: {
      title: '👋 Welcome Messages',
      desc: '**Enable:** `/welcome on`\n**Set channel:** `/welcome channel #channel`\n**Disable:** `/welcome off`\n\nWhen a new member joins, Cipher sends a welcome message with instructions to play.\n**Requires:** Manage Server permission.'
    }
  };

  const t = topics[topic];
  if (!t) {
    return interaction.reply({ content: 'Unknown topic. Use `/help` to see available topics.', flags: MessageFlags.Ephemeral });
  }

  const embed = new EmbedBuilder()
    .setTitle(t.title)
    .setDescription(t.desc)
    .setColor(0x6c7bff)
    .setFooter({ text: 'Cipher · Use /help for the full guide' });

  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function handleBox(interaction) {
  if (!interaction.memberPermissions) {
    return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
  }

  const data = loadData();
  const user = getUser(data, interaction.user.id);
  const type = interaction.options.getString('type');
  if (!Object.prototype.hasOwnProperty.call(BOX_REWARDS, type)) {
    return interaction.reply({ content: 'Unknown box type.', flags: MessageFlags.Ephemeral });
  }

  if ((user.inventory.boxes[type] || 0) <= 0) {
    return interaction.reply({
      content: `You don't have any **${type}** boxes.`,
      flags: MessageFlags.Ephemeral
    });
  }

  user.inventory.boxes[type] -= 1;
  user.stats.boxesOpened += 1;
  if (type === 'bronze') user.stats.bronzeBoxes += 1;
  if (type === 'diamond') user.stats.diamondBoxes += 1;
  if (type === 'wordy') user.stats.wordyBoxes += 1;
  if (type === 'slash') user.stats.slashBoxes += 1;
  const reward = openBox(user, type, interaction.guildId);
  let eventMsg = '';
  let completedStageLog = null;
  if (data.events && data.events.winter_holidays) {
    const event = getActiveEvent(data);
    if (event.active) {
      const progress = getUserEventProgress(user, event.progressKey);
      const previousStage = progress.stage;
      const stageWasCompleted = progress.completedStages.includes(previousStage);
      const updates = { boxesOpened: 1 };
      if (type === 'wordy') updates.wordyBoxes = 1;
      const completedTasks = updateEventProgress(user, event.progressKey, updates, interaction.guildId, event);
      if (completedTasks.length > 0) {
        eventMsg = `\n\n🎄 Event tasks completed: ${completedTasks.map(task => task.desc).join(', ')}.`;
      }
      if (!stageWasCompleted && progress.completedStages.includes(previousStage)) {
        completedStageLog = `🎄 **${interaction.user.tag}** completed event stage **${previousStage}** in **${interaction.guild?.name || 'Unknown server'}**.`;
        const stageReward = STAGE_REWARDS[previousStage];
        const rewardText = `${stageReward.points} points${stageReward.box ? ` and a ${stageReward.box.charAt(0).toUpperCase() + stageReward.box.slice(1)} Box` : ''}${stageReward.title ? ` and the ${stageReward.title} title` : ''}`;
        eventMsg += `\n🏆 Stage ${previousStage} complete! Reward: ${rewardText}.`;
      }
    }
  }
  const unlockedAchievements = checkAchievements(user);
  const achievementMsg = unlockedAchievements.length
    ? `\n\n🏆 Achievement unlocked: ${unlockedAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
    : '';
  saveData(data);
  if (completedStageLog) void sendLog(data, completedStageLog);
  void sendLog(data, `📦 **${interaction.user.tag}** opened a **${type}** box in **${interaction.guild?.name || 'Unknown server'}** (+${reward.pts} pts).`);

  const embed = new EmbedBuilder()
    .setTitle(`${BOX_EMOJIS[type]} ${type.charAt(0).toUpperCase() + type.slice(1)} Box Opened!`)
    .setDescription(`You received:\n\n**+${reward.pts} points**\n**${reward.boostType}** x${reward.boostTurns} turns${reward.title ? `\nNew title: **${reward.title}**` : ''}${eventMsg}${achievementMsg}`)
    .setColor(type === 'bronze' ? 0xcd7f32 : type === 'diamond' ? 0x38bdf8 : 0x8b5cf6);

  return interaction.reply({ embeds: [embed] });
}

async function handleSpecials(interaction) {
  const data = loadData();
  const specials = getSpecialsData(data);
  const destination = SPECIALS_DESTINATIONS[specials.active];
  if (!destination) {
    return interaction.reply({ content: 'No active destination right now.', flags: MessageFlags.Ephemeral });
  }

  const user = getUser(data, interaction.user.id);
  const userSpecials = getUserSpecials(user, specials.active);
  const subcommand = interaction.options.getSubcommand();
  let entryAchievements = [];
  if (!userSpecials.entered) {
    userSpecials.entered = true;
    user.stats.specialsEntered += 1;
    entryAchievements = checkAchievements(user);
  }
  const entryAchievementMsg = entryAchievements.length
    ? `\n\n🏆 Achievement unlocked: ${entryAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
    : '';
  saveData(data);

  if (subcommand === 'view') {
    const now = new Date();
    const end = new Date(specials.endDate);
    const daysLeft = Math.max(0, Math.ceil((end - now) / 86400000));
    const itemLines = Object.entries(destination.items).map(([key, item]) => {
      const count = userSpecials.items[key] || 0;
      return `${item.emoji} **${item.name}** (${item.rarity}) — **${count}**`;
    }).join('\n');
    const recipeLines = destination.recipes.map(recipe => {
      const requirements = Object.entries(recipe.requires)
        .map(([key, count]) => `${destination.items[key].emoji} ${count}x ${destination.items[key].name}`)
        .join(' + ');
      const crafted = userSpecials.crafted.includes(recipe.id) ? ' ✅' : '';
      return `${recipe.emoji} **${recipe.name}**${crafted}\n└ ${requirements}`;
    }).join('\n\n');

    const embed = new EmbedBuilder()
      .setTitle(`${destination.emoji} ${destination.name} — Cipher Specials`)
      .setDescription(`${destination.description}\n\n⏳ **Ends in ${daysLeft} days**${entryAchievementMsg}`)
      .addFields(
        { name: '🎒 Your Items', value: itemLines || 'None yet', inline: false },
        { name: '📜 Recipes', value: recipeLines || 'None', inline: false }
      )
      .setColor(0x6c7bff)
      .setFooter({ text: 'Use /specials craft <recipe> to craft a reward' });

    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }

  if (subcommand === 'items') {
    const itemLines = Object.entries(destination.items).map(([key, item]) => {
      const count = userSpecials.items[key] || 0;
      return `${item.emoji} **${item.name}** (${item.rarity}) — **${count}**`;
    }).join('\n');
    const embed = new EmbedBuilder()
      .setTitle(`${destination.emoji} ${destination.name} — Your Items`)
      .setDescription(`${itemLines || 'You have no items yet.'}${entryAchievementMsg}`)
      .setColor(0x6c7bff);

    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }

  if (subcommand === 'craft') {
    const recipeId = interaction.options.getString('recipe');
    const recipe = destination.recipes.find(candidate => candidate.id === recipeId);
    if (!recipe) {
      return interaction.reply({
        content: `Unknown recipe. Use \`/specials view\` to see available recipes.${entryAchievementMsg}`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (userSpecials.crafted.includes(recipe.id)) {
      return interaction.reply({
        content: `You already crafted **${recipe.name}**.${entryAchievementMsg}`,
        flags: MessageFlags.Ephemeral
      });
    }

    for (const [key, needed] of Object.entries(recipe.requires)) {
      if ((userSpecials.items[key] || 0) < needed) {
        return interaction.reply({
          content: `You don't have enough items for **${recipe.name}**.${entryAchievementMsg}`,
          flags: MessageFlags.Ephemeral
        });
      }
    }

    for (const [key, needed] of Object.entries(recipe.requires)) {
      userSpecials.items[key] -= needed;
    }

    if (recipe.reward.type === 'box') {
      user.inventory.boxes[recipe.reward.box] = (user.inventory.boxes[recipe.reward.box] || 0) + 1;
    } else if (recipe.reward.type === 'title' && !user.inventory.titles.includes(recipe.reward.title)) {
      user.inventory.titles.push(recipe.reward.title);
    }

    userSpecials.crafted.push(recipe.id);
    user.stats.specialsCrafted += 1;
    const craftAchievements = checkAchievements(user);
    const craftAchievementMsg = craftAchievements.length
      ? `\n\n🏆 Achievement unlocked: ${craftAchievements.map(achievement => `**${achievement.name}**`).join(', ')}`
      : '';
    saveData(data);
    const embed = new EmbedBuilder()
      .setTitle(`${recipe.emoji} Crafted: ${recipe.name}`)
      .setDescription(`You successfully crafted **${recipe.name}**!${entryAchievementMsg}${craftAchievementMsg}`)
      .setColor(0x4ade80);

    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
}

async function handleEvent(interaction) {
  const data = loadData();
  const event = getActiveEvent(data);

  if (!event.active) {
    saveData(data);
    return interaction.reply({
      content: '🎄 **Seasonal events are no longer supported.**\n\nPlease use `/specials` to explore the current Cipher Special destination.',
      flags: MessageFlags.Ephemeral
    });
  }

  const user = getUser(data, interaction.user.id);
  const progress = getUserEventProgress(user, event.progressKey);
  const now = new Date();
  const end = new Date(event.endDate);
  const diffMs = end - now;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const stageTasks = EVENT_TASKS.filter(task => task.stage === progress.stage);
  const taskLines = stageTasks.map(task => {
    const taskProgress = progress.tasks[task.id];
    const mark = taskProgress.completed ? '✅' : '⬜';
    return `${mark} ${task.desc} (${taskProgress.progress}/${task.target})`;
  });
  const stageReward = STAGE_REWARDS[progress.stage];

  const embed = new EmbedBuilder()
    .setTitle(`🎄 ${event.name}`)
    .setDescription(`⏳ Ends in **${days}d ${hours}h**\n\n📍 **Stage ${progress.stage} / 5**\n\n📋 **Tasks:**\n${taskLines.join('\n')}`)
    .addFields({
      name: '🎁 Stage Reward',
      value: `${stageReward.points} points + ${stageReward.box.charAt(0).toUpperCase() + stageReward.box.slice(1)} Box${stageReward.title ? ` + **${stageReward.title}** title` : ''}`,
      inline: false
    })
    .setColor(0x6c7bff)
    .setFooter({ text: 'Complete all 5 stages for the final reward!' });

  if (progress.finalRewardClaimed) {
    embed.setDescription(`🏆 **Event Completed!**\n\nYou have finished all 5 stages of ${event.name}. Congratulations!`);
  }

  saveData(data);
  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function handleNotifyMe(interaction) {
  const state = interaction.options.getString('state');
  const data = loadData();
  const userId = interaction.user.id;

  if (state === 'on') {
    if (!data.dmEnabled.includes(userId)) data.dmEnabled.push(userId);
    saveData(data);
    return interaction.reply({
      content: '✅ DM notifications enabled. You will receive daily tips and reminders.',
      flags: MessageFlags.Ephemeral
    });
  }

  data.dmEnabled = data.dmEnabled.filter(id => id !== userId);
  saveData(data);
  return interaction.reply({ content: '🔕 DM notifications disabled.', flags: MessageFlags.Ephemeral });
}

async function handleSettings(interaction) {
  if (!interaction.memberPermissions) {
    return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
  }
  if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({ content: 'You need Manage Server permission.', flags: MessageFlags.Ephemeral });
  }

  const data = loadData();
  const guild = getGuildSettings(data, interaction.guildId);
  const sub = interaction.options.getSubcommand();

  if (sub === 'view') {
    const s = guild.settings;
    const embed = new EmbedBuilder()
      .setTitle('Cipher Settings')
      .addFields(
        { name: 'Cooldown', value: `${s.cooldown}s (max ${LIMITS.cooldown.max})`, inline: true },
        { name: 'First Guess Points', value: `${s.pointsFirst} (max ${LIMITS.pointsFirst.max})`, inline: true },
        { name: 'Later Guess Points', value: `${s.pointsLater} (max ${LIMITS.pointsLater.max})`, inline: true },
        { name: 'Game Timeout', value: `${s.gameTimeout}s (max ${LIMITS.gameTimeout.max})`, inline: true },
        { name: 'Main Channel', value: guild.mainChannel ? `<#${guild.mainChannel}>` : 'Not set', inline: true },
        { name: 'Weekly Role', value: s.weeklyRole ? `<@&${s.weeklyRole}>` : 'Not set', inline: true }
      )
      .setColor(0x5865F2);
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }

  if (sub === 'cooldown') {
    const val = interaction.options.getInteger('seconds');
    if (val > LIMITS.cooldown.max) {
      return interaction.reply({ content: `Cooldown cannot exceed ${LIMITS.cooldown.max} seconds (1 hour).`, flags: MessageFlags.Ephemeral });
    }
    guild.settings.cooldown = val;
  }
  else if (sub === 'points_first') {
    const val = interaction.options.getInteger('points');
    if (val > LIMITS.pointsFirst.max) {
      return interaction.reply({ content: `First-guess points cannot exceed ${LIMITS.pointsFirst.max}.`, flags: MessageFlags.Ephemeral });
    }
    guild.settings.pointsFirst = val;
    if (guild.settings.pointsLater > val) {
      guild.settings.pointsLater = val;
    }
  }
  else if (sub === 'points_later') {
    const val = interaction.options.getInteger('points');
    if (val > LIMITS.pointsLater.max) {
      return interaction.reply({ content: `Later-guess points cannot exceed ${LIMITS.pointsLater.max}.`, flags: MessageFlags.Ephemeral });
    }
    if (val > guild.settings.pointsFirst) {
      return interaction.reply({ content: `Later-guess points cannot exceed first-guess points (${guild.settings.pointsFirst}).`, flags: MessageFlags.Ephemeral });
    }
    guild.settings.pointsLater = val;
  }
  else if (sub === 'game_timeout') {
    const val = interaction.options.getInteger('seconds');
    if (val > LIMITS.gameTimeout.max) {
      return interaction.reply({ content: `Game timeout cannot exceed ${LIMITS.gameTimeout.max} seconds (10 minutes).`, flags: MessageFlags.Ephemeral });
    }
    guild.settings.gameTimeout = val;
  }
  else if (sub === 'weekly_role') {
    const role = interaction.options.getRole('role');
    if (!role) return interaction.reply({ content: 'Role not found.', flags: MessageFlags.Ephemeral });
    guild.settings.weeklyRole = role.id;
  }

  clampSettings(guild.settings);
  saveData(data);
  await interaction.reply({ content: `Updated **${sub}** successfully.`, flags: MessageFlags.Ephemeral });
}

async function handleChannel(interaction) {
  if (!interaction.memberPermissions) {
    return interaction.reply({ content: 'This command can only be used in a server.', flags: MessageFlags.Ephemeral });
  }
  if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageChannels)) {
    return interaction.reply({ content: 'You need Manage Channels permission.', flags: MessageFlags.Ephemeral });
  }

  const data = loadData();
  const guild = getGuildSettings(data, interaction.guildId);
  const sub = interaction.options.getSubcommand();
  const channel = interaction.options.getChannel('channel');

  if (!channel) {
    return interaction.reply({ content: 'Channel not found.', flags: MessageFlags.Ephemeral });
  }

  if (sub === 'setup') {
    guild.mainChannel = channel.id;
    guild.ignoredChannels = guild.ignoredChannels.filter(id => id !== channel.id);
    saveData(data);
    return interaction.reply({ content: `Main channel set to ${channel}.`, flags: MessageFlags.Ephemeral });
  }

  if (sub === 'ignore') {
    if (guild.mainChannel === channel.id) {
      return interaction.reply({ content: 'Cannot ignore the main channel.', flags: MessageFlags.Ephemeral });
    }
    if (!guild.ignoredChannels.includes(channel.id)) {
      guild.ignoredChannels.push(channel.id);
      saveData(data);
    }
    return interaction.reply({ content: `${channel} is now ignored.`, flags: MessageFlags.Ephemeral });
  }

  if (sub === 'remove') {
    guild.ignoredChannels = guild.ignoredChannels.filter(id => id !== channel.id);
    saveData(data);
    return interaction.reply({ content: `${channel} removed from ignore list.`, flags: MessageFlags.Ephemeral });
  }
}

function startWeeklyCron() {
  cron.schedule('0 0 * * 0', async () => {
    const data = loadData();
    const now = new Date();
    for (const [guildId, guild] of client.guilds.cache) {
      try {
        const members = guild.members.cache.size > 0
          ? guild.members.cache
          : await guild.members.fetch();
        const memberIds = new Set(members.map(member => member.id));

        const sorted = Object.entries(data.users)
          .filter(([id]) => memberIds.has(id) && !isPermanentlyBanned(data, id, now))
          .map(([id, user]) => [id, user.guildPoints?.[guildId]?.weekly || 0])
          .filter(([, pts]) => pts > 0)
          .sort((a, b) => b[1] - a[1]);

        if (sorted.length === 0) continue;

        const [winnerId, winnerPoints] = sorted[0];
        const winner = getUser(data, winnerId);
        winner.totalPoints += 100;
        winner.inventory.boxes.wordy = (winner.inventory.boxes.wordy || 0) + 1;
        if (!winner.inventory.titles.includes('Weekly Champion')) {
          winner.inventory.titles.push('Weekly Champion');
        }

        const guildSettings = data.guilds[guildId]?.settings;
        if (guildSettings?.weeklyRole) {
          const role = await guild.roles.fetch(guildSettings.weeklyRole).catch(() => null);
          const member = await guild.members.fetch(winnerId).catch(() => null);
          if (role && member) await member.roles.add(role).catch(() => {});
        }

        if (data.guilds[guildId]?.mainChannel) {
          const channel = await guild.channels.fetch(data.guilds[guildId].mainChannel).catch(() => null);
          if (channel) {
            channel.send(`🏆 Weekly winner in **${guild.name}**: <@${winnerId}> with **${winnerPoints}** points! They received a **Wordy Box** and the **Weekly Champion** title.`);
          }
        }
      } catch (e) {
        console.error(`Weekly cron failed for guild ${guildId}:`, e);
      }
    }

    for (const user of Object.values(data.users)) {
      user.weeklyPoints = 0;
      if (user.guildPoints) {
        for (const guildPoints of Object.values(user.guildPoints)) {
          guildPoints.weekly = 0;
        }
      }
    }
    data.weekly.lastReset = new Date().toISOString();
    saveData(data);
  });
}

function startDailyTipsCron() {
  cron.schedule('0 12 * * *', async () => {
    try {
      const data = loadData();
      const enabledUsers = data.dmEnabled;
      if (enabledUsers.length === 0) return;

      for (const userId of enabledUsers) {
        try {
          const user = await client.users.fetch(userId);
          const userData = data.users[userId];
          if (!userData) continue;

          const lastIndex = userData.lastTipIndex ?? -1;
          const nextIndex = (lastIndex + 1) % DAILY_TIPS.length;
          userData.lastTipIndex = nextIndex;

          await user.send({ content: `💡 **Daily Cipher Tip:** ${DAILY_TIPS[nextIndex]}` });
        } catch (err) {
          console.warn(`Failed to send daily Cipher tip to user ${userId}:`, err);
        }
      }

      saveData(data);
    } catch (err) {
      console.error('Failed to send daily Cipher tips:', err);
    }
  });
}

function startEventCron() {
  cron.schedule('0 * * * *', async () => {
    try {
      const data = loadData();
      const event = data.events && data.events.winter_holidays;
      if (!event || event.endAnnounced || new Date(event.endDate) >= new Date()) return;

      event.active = false;
      event.endAnnounced = true;
      saveData(data);

      const channelIds = [...new Set(
        Object.values(data.guilds || {})
          .map(guild => guild.mainChannel)
          .filter(Boolean)
      )];
      if (channelIds.length === 0) {
        console.warn('Winter event ended, but no main channels are configured for the announcement.');
      }

      for (const channelId of channelIds) {
        try {
          const channel = await client.channels.fetch(channelId);
          if (!channel || !channel.isTextBased()) {
            console.warn(`Cannot announce the end of the winter event in channel ${channelId}.`);
            continue;
          }
          await channel.send(`🎄 **${event.name} has ended!** Thanks for taking part in the event.`);
        } catch (error) {
          console.error(`Failed to announce the end of the winter event in channel ${channelId}:`, error);
        }
      }
    } catch (error) {
      console.error('Failed to check whether the winter event has ended:', error);
    }
  });
}

async function handleWelcome(interaction) {
  if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({ content: 'You need Manage Server permission.', flags: MessageFlags.Ephemeral });
  }

  const data = loadData();
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'on') {
    data.welcome.enabled = true;
    saveData(data);
    return interaction.reply({ content: '✅ Welcome messages enabled.', flags: MessageFlags.Ephemeral });
  }
  if (subcommand === 'off') {
    data.welcome.enabled = false;
    saveData(data);
    return interaction.reply({ content: '🔕 Welcome messages disabled.', flags: MessageFlags.Ephemeral });
  }
  if (subcommand === 'channel') {
    const channel = interaction.options.getChannel('channel');
    data.welcome.channel = channel.id;
    saveData(data);
    return interaction.reply({ content: `Welcome channel set to ${channel}.`, flags: MessageFlags.Ephemeral });
  }
}

async function handleTicket(interaction) {
  if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({ content: 'You need Manage Server permission.', flags: MessageFlags.Ephemeral });
  }

  const data = loadData();
  const subcommand = interaction.options.getSubcommand();

  if (SUPPORT_GUILD_ID && interaction.guildId !== SUPPORT_GUILD_ID) {
    return interaction.reply({ content: 'Tickets can only be configured in the support server.', flags: MessageFlags.Ephemeral });
  }

  if (subcommand === 'on') {
    const channel = interaction.options.getChannel('channel');
    data.ticket.enabled = true;
    data.ticket.channel = channel.id;
    saveData(data);
    return interaction.reply({ content: `✅ Ticket system enabled in ${channel}.`, flags: MessageFlags.Ephemeral });
  }
  if (subcommand === 'off') {
    data.ticket.enabled = false;
    saveData(data);
    return interaction.reply({ content: '🔕 Ticket system disabled.', flags: MessageFlags.Ephemeral });
  }
  if (subcommand === 'close') {
    if (!interaction.channel.isThread()) {
      return interaction.reply({ content: 'This command can only be used inside a ticket thread.', flags: MessageFlags.Ephemeral });
    }
    await interaction.reply({ content: '🔒 Closing ticket...', flags: MessageFlags.Ephemeral });
    setTimeout(() => interaction.channel.setArchived(true).catch(() => {}), 2000);
  }
}

async function handleBot(interaction) {
  if (!isBotDev(interaction.user.id)) {
    return interaction.reply({ content: 'You do not have permission to use this command.', flags: MessageFlags.Ephemeral });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const sub = interaction.commandName === 'bot' || interaction.commandName === 'set'
    ? interaction.options.getSubcommand()
    : interaction.commandName;

  if (sub === 'admin') {
    const data = loadData();
    const target = interaction.options.getUser('user');
    if (data.botDevs.includes(target.id)) {
      return interaction.editReply({ content: `${target} is already a bot developer.` });
    }
    data.botDevs.push(target.id);
    saveData(data);
    await sendLog(data, `🛡️ **${interaction.user.tag}** granted bot developer permissions to **${target.tag}**.`);
    return interaction.editReply({ content: `Granted bot developer to ${target}.` });
  }

  if (sub === 'logs') {
    const data = loadData();
    const channel = interaction.options.getChannel('channel');
    data.logChannel = channel.id;
    saveData(data);
    return interaction.editReply({ content: `Log channel set to ${channel}.` });
  }

  if (sub === 'feedback') {
    const data = loadData();
    const channel = interaction.options.getChannel('channel');
    data.feedbackChannel = channel.id;
    saveData(data);
    return interaction.editReply({ content: `Feedback channel set to ${channel}.` });
  }

  if (sub === 'ban') {
    const target = interaction.options.getUser('user');
    const duration = interaction.options.getString('duration').trim().toLowerCase();
    let expiresAt = null;
    if (duration !== 'permanent') {
      const match = duration.match(/^(\d+)([hdm])$/);
      const amount = match ? Number(match[1]) : 0;
      if (!match || !Number.isSafeInteger(amount) || amount < 1) {
        return interaction.editReply({ content: 'Invalid duration. Use e.g. 1h, 1d, 7d, or permanent.' });
      }
      const unit = match[2];
      const milliseconds = unit === 'h' ? amount * 3600000 : unit === 'd' ? amount * 86400000 : amount * 60000;
      const expiry = new Date(Date.now() + milliseconds);
      if (!Number.isFinite(expiry.getTime())) {
        return interaction.editReply({ content: 'Invalid duration. Choose a shorter ban duration.' });
      }
      expiresAt = expiry.toISOString();
    }

    const data = loadData();
    data.bans[target.id] = {
      reason: 'Banned by developer',
      expiresAt,
      bannedBy: interaction.user.id,
      bannedAt: new Date().toISOString()
    };
    saveData(data);
    await sendLog(data, `🔨 **${interaction.user.tag}** banned **${target.tag}** (${duration}).`);
    return interaction.editReply({ content: `Banned ${target} (${duration}).` });
  }

  if (sub === 'unban') {
    const target = interaction.options.getUser('user');
    const data = loadData();
    if (!data.bans[target.id]) {
      return interaction.editReply({ content: `${target} is not banned.` });
    }
    delete data.bans[target.id];
    saveData(data);
    await sendLog(data, `✅ **${interaction.user.tag}** unbanned **${target.tag}**.`);
    return interaction.editReply({ content: `Unbanned ${target}.` });
  }

  if (sub === 'team') {
    const data = loadData();
    const target = interaction.options.getUser('user');
    const role = interaction.options.getString('role');

    if (role === 'remove') {
      if (!data.teamMembers[target.id]) {
        return interaction.editReply({ content: `${target} is not a team member.` });
      }
      delete data.teamMembers[target.id];
      saveData(data);
      await sendLog(data, `👥 **${interaction.user.tag}** removed **${target.tag}** from the team.`);
      return interaction.editReply({ content: `Removed ${target} from the team.` });
    }

    data.teamMembers[target.id] = role;
    saveData(data);
    await sendLog(data, `👥 **${interaction.user.tag}** assigned **${target.tag}** as **${TEAM_ROLES[role].name}**.`);
    return interaction.editReply({ content: `Assigned ${target} as ${TEAM_ROLES[role].name}.` });
  }

  if (sub === 'stats') {
    const data = loadData();
    const totalUsers = Object.keys(data.users).length;
    const totalGames = Object.values(data.users).reduce((sum, u) => sum + (u.gamesPlayed || 0), 0);
    const uptime = Math.floor(client.uptime / 1000);
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const mem = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);

    const embed = new EmbedBuilder()
      .setTitle(`${EMOJIS.logo} Cipher Bot Statistics`)
      .addFields(
        { name: 'Servers', value: `${client.guilds.cache.size}`, inline: true },
        { name: 'Tracked Users', value: `${totalUsers}`, inline: true },
        { name: 'Total Games Played', value: `${totalGames}`, inline: true },
        { name: 'Uptime', value: `${hours}h ${minutes}m`, inline: true },
        { name: 'Memory Usage', value: `${mem} MB`, inline: true },
        { name: 'Version', value: '1.2.0', inline: true },
        { name: 'Active Games', value: `${activeGames.size}`, inline: true },
        { name: 'Testing Channels', value: `${testingChannels.size}`, inline: true }
      )
      .setColor(0x5865F2);
    return interaction.editReply({ embeds: [embed] });
  }

  if (sub === 'event_reset') {
    if (!interaction.options.getBoolean('confirm')) {
      return interaction.editReply({ content: 'Event reset cancelled. Set confirm to true to start a new event cycle.' });
    }
    const data = loadData();
    if (!data.events) data.events = {};
    data.events.winter_holidays = createWinterEvent(`winter_holidays_${Date.now()}`);
    saveData(data);
    return interaction.editReply({ content: 'A new Winter Holidays event cycle has started. Previous player progress is preserved.' });
  }

  if (sub === 'testing') {
    const channel = interaction.options.getChannel('channel');
    const mode = interaction.options.getString('mode');
    if (mode === 'enable') {
      testingChannels.add(channel.id);
      return interaction.editReply({ content: `Testing mode **enabled** for ${channel}. Games here won't save points.` });
    }
    testingChannels.delete(channel.id);
    return interaction.editReply({ content: `Testing mode **disabled** for ${channel}.` });
  }

  if (sub === 'reset') {
    const user = interaction.options.getUser('user');
    const data = loadData();
    if (!data.users[user.id]) {
      return interaction.editReply({ content: `User ${user} has no data.` });
    }
    data.users[user.id].totalPoints = 0;
    data.users[user.id].weeklyPoints = 0;
    data.users[user.id].dailyCount = 0;
    saveData(data);
    return interaction.editReply({ content: `Reset points for ${user}.` });
  }

  if (sub === 'givepoints') {
    const user = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');
    const data = loadData();
    const u = getUser(data, user.id);
    u.totalPoints += amount;
    u.weeklyPoints += amount;
    saveData(data);
    return interaction.editReply({ content: `Gave **${amount}** points to ${user}.` });
  }

  if (sub === 'broadcast') {
    const channel = interaction.options.getChannel('channel');
    const message = interaction.options.getString('message');
    try {
      await channel.send({ content: message });
      return interaction.editReply({ content: `Message sent to ${channel}.` });
    } catch (e) {
      return interaction.editReply({ content: `Failed to send: ${e.message}` });
    }
  }

  if (sub === 'reload') {
    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return interaction.editReply({ content: `Data file reloaded and validated (${Object.keys(data.users || {}).length} tracked users).` });
    } catch (e) {
      return interaction.editReply({ content: `Reload failed: ${e.message}` });
    }
  }

  if (sub === 'debug') {
    const errs = recentErrors.slice(-5).map(e => `• ${e}`).join('\n') || 'No recent errors.';
    const embed = new EmbedBuilder()
      .setTitle('Debug Info')
      .addFields(
        { name: 'Active Games', value: `${activeGames.size}`, inline: true },
        { name: 'Cooldowns', value: `${cooldowns.size}`, inline: true },
        { name: 'Testing Channels', value: `${testingChannels.size}`, inline: true },
        { name: 'Recent Errors', value: errs.slice(0, 1024) }
      )
      .setColor(0xFEE75C);
    return interaction.editReply({ embeds: [embed] });
  }
}

async function handleFakeBan(interaction) {
  if (!isBotDev(interaction.user.id)) {
    return interaction.reply({ content: 'You do not have permission to use this command.', flags: MessageFlags.Ephemeral });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const target = interaction.options.getUser('user');
  try {
    await target.send({
      embeds: [new EmbedBuilder()
        .setTitle('🔨 You have been banned')
        .setDescription('You have been banned from Cipher.\n\n**Reason:** Testing\n**Duration:** Permanent\n\nThis is a test. You are not actually banned.')
        .setColor(0xf87171)]
    });
    return interaction.editReply({ content: `Fake ban message sent to ${target}.` });
  } catch (error) {
    console.warn(`Failed to send fake ban DM to ${target.id}:`, error);
    return interaction.editReply({ content: `Could not send a DM to ${target}.` });
  }
}

client.login(process.env.DISCORD_TOKEN);