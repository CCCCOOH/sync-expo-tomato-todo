/**
 * Built-in Chinese encouragement phrases.
 *
 * These are the default phrases seeded into the database on first launch.
 * Phrases are categorised so the system can extend selection logic in the future
 * (e.g. pick a completion-encouragement after a focus session finishes).
 *
 * Minimum 50 phrases — currently 56.
 */

// ---------------------------------------------------------------------------
// Category
// ---------------------------------------------------------------------------

export type EncouragementCategory = 'completion' | 'keepGoing' | 'rest';

export interface BuiltInPhrase {
  text: string;
  category: EncouragementCategory;
}

// ---------------------------------------------------------------------------
// Phrase catalogue
// ---------------------------------------------------------------------------

export const BUILT_IN_PHRASES: readonly BuiltInPhrase[] = [
  // -- Completion encouragement (完成鼓励) ---------------------------------
  { text: '太棒了！专注的力量！', category: 'completion' },
  { text: '你又完成了一段高质量的时间投入！', category: 'completion' },
  { text: '每一次专注，都是对未来的投资。', category: 'completion' },
  { text: '做得漂亮，继续保持！', category: 'completion' },
  { text: '专注的你闪闪发光！', category: 'completion' },
  { text: '又向前迈出了一大步！', category: 'completion' },
  { text: '水滴石穿，今天的积累会成就明天。', category: 'completion' },
  { text: '给自己点个赞！', category: 'completion' },
  { text: '专注是一种习惯，你正在养成它。', category: 'completion' },
  { text: '完成！你比想象中更强大。', category: 'completion' },
  { text: '这一轮专注太赞了，休息一下吧！', category: 'completion' },
  { text: '时间看得见你的努力。', category: 'completion' },
  { text: '你又战胜了一次分心！', category: 'completion' },
  { text: '一步一个脚印，稳步向前。', category: 'completion' },
  { text: '专注之后的世界更清晰。', category: 'completion' },
  { text: '你的自律正在改变一切。', category: 'completion' },
  { text: '今天的努力，明天的底气。', category: 'completion' },
  { text: '完成啦！喝杯水庆祝一下吧。', category: 'completion' },

  // -- Keep-going encouragement (继续加油) ---------------------------------
  { text: '坚持就是胜利！', category: 'keepGoing' },
  { text: '深呼吸，继续前进。', category: 'keepGoing' },
  { text: '别停下，你正在走向更好的自己。', category: 'keepGoing' },
  { text: '慢慢来，比较快。', category: 'keepGoing' },
  { text: '你已经很努力了，再加把劲！', category: 'keepGoing' },
  { text: '万事开头难，你已经开始了！', category: 'keepGoing' },
  { text: '不怕慢，就怕站。', category: 'keepGoing' },
  { text: '路虽远，行则将至。', category: 'keepGoing' },
  { text: '每天进步一点点，就是最大的成功。', category: 'keepGoing' },
  { text: '困难是暂时的，成长是永久的。', category: 'keepGoing' },
  { text: '每一个专注的瞬间，都在重新定义自己。', category: 'keepGoing' },
  { text: '加油！你可以的！', category: 'keepGoing' },
  { text: '选择专注，就选择了成长。', category: 'keepGoing' },
  { text: '心流状态是最好的奖励。', category: 'keepGoing' },
  { text: '不为模糊的明天担忧，只为清楚的当下努力。', category: 'keepGoing' },
  { text: '种一棵树最好的时间是十年前，其次是现在。', category: 'keepGoing' },
  { text: '专注当下，就是对未来最好的准备。', category: 'keepGoing' },
  { text: '你的潜力超乎你的想象。', category: 'keepGoing' },
  { text: '再坚持一下，突破就在眼前。', category: 'keepGoing' },
  { text: '积少成多，聚沙成塔。', category: 'keepGoing' },

  // -- Rest reminder (休息提醒) --------------------------------------------
  { text: '休息一下，让大脑充充电。', category: 'rest' },
  { text: '会休息的人才会工作。', category: 'rest' },
  { text: '站起来活动一下吧！', category: 'rest' },
  { text: '看看窗外，让眼睛放松一下。', category: 'rest' },
  { text: '小憩片刻，效率更高。', category: 'rest' },
  { text: '闭上眼睛，深呼吸三次。', category: 'rest' },
  { text: '短暂休息是为了更好地出发。', category: 'rest' },
  { text: '喝杯水，补充能量。', category: 'rest' },
  { text: '伸个懒腰，舒展一下身体。', category: 'rest' },
  { text: '大脑需要休息才能飞得更高。', category: 'rest' },
  { text: '暂停一下，让思绪归零。', category: 'rest' },
  { text: '一段好的休息，等于两倍的工作效率。', category: 'rest' },
  { text: '放下手机，让大脑真正放松。', category: 'rest' },
  { text: '远眺五分钟，眼睛会感谢你。', category: 'rest' },
  { text: '放松肩颈，别让压力积累。', category: 'rest' },
  { text: '休息不是偷懒，是投资。', category: 'rest' },
  { text: '走走转转，灵感也许就来敲门。', category: 'rest' },
  { text: '给自己一个深呼吸的间隙。', category: 'rest' },
];

/** Quick validation that we meet the minimum count. */
if (BUILT_IN_PHRASES.length < 50) {
  throw new Error(
    `BUILT_IN_PHRASES must contain at least 50 phrases, currently ${BUILT_IN_PHRASES.length}.`,
  );
}
