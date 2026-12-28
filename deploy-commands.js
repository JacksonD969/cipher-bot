require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, ChannelType, PermissionFlagsBits } = require('discord.js');

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
const commands = [
  new SlashCommandBuilder()
    .setName('play')
    .setDescription('Start a new Cipher game')
    .addBooleanOption(opt =>
      opt.setName('2x').setDescription('Use a 2x boost this round').setRequired(false))
    .addBooleanOption(opt =>
      opt.setName('3hints').setDescription('Use a 3 hints boost this round').setRequired(false)),
  new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('View the weekly leaderboard'),
  new SlashCommandBuilder()
    .setName('inventory')
    .setDescription('View your Cipher inventory, boosts, and titles'),
  new SlashCommandBuilder()
    .setName('title')
    .setDescription('Manage your equipped title')
    .addSubcommand(sub =>
      sub.setName('change').setDescription('Choose which title to display')
        .addStringOption(opt => opt.setName('title').setDescription('Title to equip (or None)').setRequired(true).setAutocomplete(true)))
    .addSubcommand(sub =>
      sub.setName('list').setDescription('List all your unlocked titles')),
  new SlashCommandBuilder()
    .setName('help')
    .setDescription('Learn how to play Cipher')
    .addStringOption(opt =>
      opt.setName('topic').setDescription('Get detailed help on a topic').setRequired(false)
        .addChoices(
          { name: 'How to Play', value: 'play' },
          { name: 'Boxes & Rewards', value: 'boxes' },
          { name: 'Boosts', value: 'boosts' },
          { name: 'Events', value: 'events' },
          { name: 'Leaderboard', value: 'leaderboard' },
          { name: 'Achievements', value: 'achievements' },
          { name: 'Level & XP', value: 'level' },
          { name: 'Tickets', value: 'tickets' },
          { name: 'Welcome Messages', value: 'welcome' }
        )),
  new SlashCommandBuilder()
    .setName('box')
    .setDescription('Manage and open your boxes')
    .addSubcommand(sub =>
      sub.setName('open').setDescription('Open a box from your inventory')
        .addStringOption(opt => opt.setName('type').setDescription('Box type').setRequired(true)
          .addChoices(
            { name: 'Bronze', value: 'bronze' },
            { name: 'Diamond', value: 'diamond' },
            { name: 'Wordy', value: 'wordy' },
            { name: 'Slash', value: 'slash' }
          ))),
  new SlashCommandBuilder()
    .setName('specials')
    .setDescription('Explore the current Cipher Special destination')
    .addSubcommand(sub =>
      sub.setName('view').setDescription('View the current destination, your items, and recipes'))
    .addSubcommand(sub =>
      sub.setName('craft').setDescription('Craft a reward using your items')
        .addStringOption(opt => opt.setName('recipe').setDescription('Recipe to craft').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('items').setDescription('View your collected items for this destination')),
  new SlashCommandBuilder()
    .setName('event')
    .setDescription('View the current seasonal event and your progress'),
  new SlashCommandBuilder()
    .setName('achievements')
    .setDescription('View your achievements and progress'),
  new SlashCommandBuilder()
    .setName('notifyme')
    .setDescription('Toggle DM notifications from Cipher')
    .addStringOption(opt => opt.setName('state').setDescription('on or off').setRequired(true)
      .addChoices({ name: 'on', value: 'on' }, { name: 'off', value: 'off' })),
  new SlashCommandBuilder()
    .setName('settings')
    .setDescription('View or update Cipher settings')
    .addSubcommand(sub => sub.setName('view').setDescription('View current settings'))
    .addSubcommand(sub => sub.setName('cooldown').setDescription('Set the play cooldown')
      .addIntegerOption(opt => opt.setName('seconds').setDescription('Cooldown in seconds').setRequired(true).setMinValue(0).setMaxValue(3600)))
    .addSubcommand(sub => sub.setName('points_first').setDescription('Set points for a first-guess win')
      .addIntegerOption(opt => opt.setName('points').setDescription('Points').setRequired(true).setMinValue(1).setMaxValue(100)))
    .addSubcommand(sub => sub.setName('points_later').setDescription('Set points for a later-guess win')
      .addIntegerOption(opt => opt.setName('points').setDescription('Points').setRequired(true).setMinValue(1).setMaxValue(50)))
    .addSubcommand(sub => sub.setName('game_timeout').setDescription('Set the game timeout')
      .addIntegerOption(opt => opt.setName('seconds').setDescription('Timeout in seconds').setRequired(true).setMinValue(30).setMaxValue(600)))
    .addSubcommand(sub => sub.setName('weekly_role').setDescription('Set the weekly winner role')
      .addRoleOption(opt => opt.setName('role').setDescription('Role to assign').setRequired(true))),
  new SlashCommandBuilder()
    .setName('channel')
    .setDescription('Configure Cipher channels')
    .addSubcommand(sub => sub.setName('setup').setDescription('Set the main game channel')
      .addChannelOption(opt => opt.setName('channel').setDescription('Main game channel').setRequired(true)))
    .addSubcommand(sub => sub.setName('ignore').setDescription('Ignore a channel')
      .addChannelOption(opt => opt.setName('channel').setDescription('Channel to ignore').setRequired(true)))
    .addSubcommand(sub => sub.setName('remove').setDescription('Stop ignoring a channel')
      .addChannelOption(opt => opt.setName('channel').setDescription('Channel to unignore').setRequired(true))),
  new SlashCommandBuilder()
    .setName('bot')
    .setDescription('Bot developer commands (restricted)')
    .addSubcommand(sub =>
      sub.setName('stats').setDescription('View bot statistics'))
    .addSubcommand(sub =>
      sub.setName('event_reset').setDescription('Start a new Winter Holidays event cycle')
        .addBooleanOption(opt => opt.setName('confirm').setDescription('Confirm starting a new event cycle').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('testing').setDescription('Toggle testing mode for a channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Channel to toggle').setRequired(true))
        .addStringOption(opt => opt.setName('mode').setDescription('enable or disable').setRequired(true)
          .addChoices({ name: 'enable', value: 'enable' }, { name: 'disable', value: 'disable' })))
    .addSubcommand(sub =>
      sub.setName('reset').setDescription('Reset points for a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to reset').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('givepoints').setDescription('Give points to a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to reward').setRequired(true))
        .addIntegerOption(opt => opt.setName('amount').setDescription('Points (max 500)').setRequired(true).setMinValue(1).setMaxValue(500)))
    .addSubcommand(sub =>
      sub.setName('broadcast').setDescription('Send a message to a channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Target channel').setRequired(true))
        .addStringOption(opt => opt.setName('message').setDescription('Message to send').setRequired(true).setMaxLength(1900)))
    .addSubcommand(sub =>
      sub.setName('reload').setDescription('Reload data.json from disk'))
    .addSubcommand(sub =>
      sub.setName('debug').setDescription('View diagnostic info')),
  new SlashCommandBuilder()
    .setName('set')
    .setDescription('Bot developer settings')
    .addSubcommand(sub =>
      sub.setName('admin').setDescription('Grant bot developer permissions to a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to grant').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('logs').setDescription('Set the log channel for player logs')
        .addChannelOption(opt => opt.setName('channel').setDescription('Log channel').setRequired(true)
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)))
    .addSubcommand(sub =>
      sub.setName('feedback').setDescription('Set the feedback channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Feedback channel').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('team').setDescription('Assign a team role to a user')
        .addUserOption(opt => opt.setName('user').setDescription('User to assign').setRequired(true))
        .addStringOption(opt => opt.setName('role').setDescription('Team role').setRequired(true)
          .addChoices(
            { name: 'Owner', value: 'owner' },
            { name: 'Designer', value: 'designer' },
            { name: 'Tester', value: 'tester' },
            { name: 'Remove', value: 'remove' }
          ))),
  new SlashCommandBuilder()
    .setName('feedback')
    .setDescription('Send feedback to the Cipher team')
    .addStringOption(opt =>
      opt.setName('type').setDescription('Type of feedback').setRequired(true)
        .addChoices(
          { name: 'Suggestion', value: 'suggestion' },
          { name: 'Bug Report', value: 'bug' },
          { name: 'Other', value: 'other' }
        ))
    .addStringOption(opt =>
      opt.setName('message').setDescription('Your feedback (max 1000 chars)').setRequired(true).setMaxLength(1000)),
  new SlashCommandBuilder()
    .setName('fakeban')
    .setDescription('Send a clearly labeled fake ban message for testing')
    .addUserOption(opt => opt.setName('user').setDescription('User to fake ban').setRequired(true)),
  new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user from playing Cipher globally')
    .addUserOption(opt => opt.setName('user').setDescription('User to ban').setRequired(true))
    .addStringOption(opt => opt.setName('duration').setDescription('Ban duration (e.g. 1h, 1d, 7d, permanent)').setRequired(true)),
  new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Unban a user from playing Cipher')
    .addUserOption(opt => opt.setName('user').setDescription('User to unban').setRequired(true)),
  new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Configure welcome messages for new members')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub =>
      sub.setName('on').setDescription('Enable welcome messages'))
    .addSubcommand(sub =>
      sub.setName('off').setDescription('Disable welcome messages'))
    .addSubcommand(sub =>
      sub.setName('channel').setDescription('Set the welcome channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Welcome channel').setRequired(true))),
  new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Manage the support ticket system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub =>
      sub.setName('on').setDescription('Enable tickets in a channel')
        .addChannelOption(opt => opt.setName('channel').setDescription('Ticket channel').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('off').setDescription('Disable the ticket system'))
    .addSubcommand(sub =>
      sub.setName('close').setDescription('Close the current ticket thread')),
].map(command => command.toJSON());

(async () => {
  try {
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands }
    );
    console.log('Guild commands deployed.');
  } catch (error) {
    console.error(error);
  }
})();