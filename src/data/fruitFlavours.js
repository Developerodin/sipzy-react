export const fruitFlavours = [
  {
    id: 'watermelon',
    name: 'Watermelon Wave',
    line: 'Bright flavour. Easy drift.',
    description:
      'Inspired by carefree summer afternoons and juicy watermelon slices. Light, playful, and refreshing—made for moments that feel effortlessly fun.',
    accent: '#ff3e8b',
    tone: 'white',
    fruit: '/assets/fruits/watermelon.png',
    bottle: '/assets/bottles/07-watermelon-wave-8pct-275ml.png',
  },
  {
    id: 'mango',
    name: 'Mango Mood',
    line: 'Rich. Tropical. Full swing.',
    description:
      "Made from the flavour of India's most loved fruit. Rich, tropical, and irresistibly smooth—every sip tastes like summer in full swing.",
    accent: '#ff7a18',
    tone: 'white',
    fruit: '/assets/fruits/mango.png',
    bottle: '/assets/bottles/03-mango-mood-8pct-275ml.png',
  },
  {
    id: 'orange',
    name: 'Orange Voltage',
    line: 'Bright citrus. Good vibes.',
    description:
      'Born under golden summer skies, bursting with bright citrus energy. A refreshing sip that brings sunshine, laughter, and good vibes to every gathering.',
    accent: '#ff9a2e',
    tone: 'white',
    fruit: '/assets/fruits/orange.png',
    bottle: '/assets/bottles/04-orange-voltage-8pct-275ml.png',
  },
  {
    id: 'cranberry',
    name: 'Cranberry Affair',
    line: 'Sweet. Tart. Unforgettable.',
    description:
      "A bold blend of sweet and tart, made for those who stand out. Vibrant, refreshing, and full of character—just like the nights you'll remember.",
    accent: '#ff404c',
    tone: 'white',
    fruit: '/assets/fruits/cranberry.png',
    bottle: '/assets/bottles/01-cranberry-affair-8pct-275ml.png',
  },
  {
    id: 'jamun',
    name: 'Jamun Shot',
    line: 'Monsoon fruit. Good mood.',
    description:
      'Born from India’s beloved monsoon fruit, crafted for every good mood. Pour, sip, and let the rich jamun flavour turn ordinary moments into unforgettable stories.',
    accent: '#7f31f3',
    tone: 'white',
    fruit: '/assets/fruits/Group 2.png',
    bottle: '/assets/bottles/02-jamun-shot-8pct-275ml.png',
  },
  {
    id: 'mojito',
    name: 'Mojito Drift',
    line: 'Fresh. Lively. Easy drift.',
    description:
      'Inspired by cool mint breezes and carefree evenings. Fresh, lively, and effortlessly smooth—your perfect companion for every celebration.',
    accent: '#b7ed37',
    tone: 'ink',
    fruit: '/assets/fruits/mojito drift.png',
    bottle: '/assets/bottles/05-mojito-drift-8pct-275ml.png',
  },
  {
    id: 'lemonade',
    name: 'Lemonade Twist',
    line: 'Crisp. Zesty. Spontaneous.',
    description:
      'Where classic lemonade meets a spirited twist. Crisp, zesty, and smooth—crafted for sunset conversations and spontaneous adventures.',
    accent: '#f6d94d',
    tone: 'ink',
    fruit: '/assets/fruits/lemonade twist.png',
    bottle: '/assets/bottles/06-lemonade-twist-8pct-275ml.png',
  },
]

export function splitFlavourName(name) {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) {
    return { left: name.toUpperCase(), right: '' }
  }
  const right = parts.pop()
  return {
    left: parts.join(' ').toUpperCase(),
    right: right.toUpperCase(),
  }
}

export function flavourIndex(index) {
  return String(index + 1).padStart(2, '0')
}
