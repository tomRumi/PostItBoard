export const EMOJI: Record<string, string> = {
  rocket: '🚀', smile: '😄', grin: '😁', joy: '😂', wink: '😉', heart: '❤️', thumbsup: '👍', '+1': '👍', thumbsdown: '👎', '-1': '👎',
  clap: '👏', tada: '🎉', fire: '🔥', star: '⭐', sparkles: '✨', bulb: '💡', warning: '⚠️', bug: '🐛', zap: '⚡', muscle: '💪',
  thinking: '🤔', cry: '😢', sob: '😭', angry: '😠', rage: '😡', sweat_smile: '😅', sunglasses: '😎', confused: '😕', scream: '😱', sleeping: '😴',
  check: '✅', white_check_mark: '✅', x: '❌', question: '❓', exclamation: '❗', hourglass: '⏳', clock: '🕒', calendar: '📅', memo: '📝', pushpin: '📌',
  chart: '📈', chart_with_upwards_trend: '📈', chart_with_downwards_trend: '📉', money: '💰', coffee: '☕', pizza: '🍕', beer: '🍺', cake: '🍰', trophy: '🏆', target: '🎯',
  snail: '🐌', turtle: '🐢', boom: '💥', eyes: '👀', wave: '👋', pray: '🙏', ok_hand: '👌', raised_hands: '🙌', handshake: '🤝', hammer: '🔨',
  wrench: '🔧', gear: '⚙️', lock: '🔒', key: '🔑', link: '🔗', books: '📚', mag: '🔍', bell: '🔔', speech_balloon: '💬', rainbow: '🌈',
};
export const PICKER = ['👍', '👎', '❤️', '🚀', '🎉', '🔥', '💡', '⚠️', '🐛', '💪', '🤔', '😄', '😂', '😢', '😡', '😅', '😎', '😱', '👀', '🙏', '✅', '❌', '⏳', '📌', '📈', '📉', '☕', '🏆', '🎯', '🐌'];
export const withEmoji = (s: string) => s.replace(/:([a-z0-9_+-]+):/gi, (m, k: string) => EMOJI[k.toLowerCase()] ?? m);
