// image 和 video 均使用站内绝对路径。填入 video 后优先播放视频。
// fallback 是随项目提供的限色轮廓。所有文字都支持换行。
export const scenes = {
  p3: {
    character: '结城理', title: '', subtitle: '', body: '',
    // 两张透明图共用 viewBox="300 -390 1020 1960"，握点为 (663, 182)。
    drifter: '/assets/p3/drifter.svg',
    nine: '/assets/p3/nine.svg',
    // list 每项填英文标题，其他语言可用 { title, lang } 指定原文和读音语言。
    // images 填图片路径数组或 { src, alt } 数组。
    categories: [
      {
        name: 'MUSIC', nameZh: '音乐', label: '喜欢的音乐', intro: '', images: [], videoSrc: '',
        // 按网易云音乐歌单 18524757333 的顺序排列。
        list: [
          'Should Have Known Better',
          'Mystery of Love',
          { title: '真夜中のドア〜stay with me (シングルver.)', lang: 'ja' },
          'Ferrari',
          'White Roses',
          'Heat Waves',
          'How I Learned To Love The Bomb',
          'Arcade',
          { title: '再会 ミファー', lang: 'ja' }
        ]
      },
      {
        name: 'MOVIES', nameZh: '电影', intro: '', images: [], videoSrc: '',
        list: [
          'Harry Potter',
          'Call Me by Your Name',
          'The Lord of the Rings',
          { title: '千と千尋の神隠し', lang: 'ja' },
          { title: 'Intouchables', lang: 'fr' }
        ]
      },
      {
        name: 'BOOKS', nameZh: '书籍', intro: '', images: [], videoSrc: '',
        list: [
          { title: 'Cien años de soledad', lang: 'es' },
          { title: 'Die Verwandlung', lang: 'de' },
          { title: '雪国', lang: 'ja' },
          { title: 'À la recherche du temps perdu', lang: 'fr' },
          'Lord of the Flies',
          'To Live'
        ]
      },
      {
        name: 'GAMES', nameZh: '游戏', intro: '', images: [], videoSrc: '',
        list: [
          { title: 'ペルソナ', lang: 'ja' },
          'What Remains of Edith Finch',
          'Hollow Knight: Silksong',
          'Undertale',
          'Clair Obscur: Expedition 33',
          { title: 'ゼルダの伝説　ブレス オブ ザ ワイルド', lang: 'ja' }
        ]
      },
      {
        name: 'HOBBIES', nameZh: '爱好', intro: '', images: [], videoSrc: '',
        list: [
          'Cycling',
          'Consumer Electronics',
          'Debate'
        ]
      }
    ],
    image: '', video: '', fallback: '/assets/p3/silhouette.webp',
    waterSequence: {
      desktop: {
        intro: '/assets/p3/desktop-dive.mp4', loop: '/assets/p3/desktop-water.mp4',
        still: '/assets/p3/desktop-still.webp'
      },
      mobile: {
        intro: '/assets/p3/mobile-dive.mp4', loop: '/assets/p3/mobile-water.mp4',
        still: '/assets/p3/mobile-still.webp'
      }
    }
  },
  p4: {
    character: '鸣上悠', title: '', subtitle: '', body: '',
    image: '', video: '', fallback: '/assets/p4/silhouette.webp'
  },
  p5: {
    character: '雨宫莲（Joker）', title: '', subtitle: '',
    body: `我愿意为一张牌飞出的弧
线反复调整，也愿意给还
没想清楚的事留一点空白
。这里记录我的喜好和尝
试，也收着那些值得回头
看的小事。我希望做出一
看就知道是我的东西。`,
    // 每行要标红的字，按正文行序排列。
    redLetters: ['意飞', '调也', '清点', '录喜', '着得', '事希', '知东']
  }
};
