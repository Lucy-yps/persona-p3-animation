// image 和 video 均使用站内绝对路径。填入 video 后优先播放视频。
// fallback 是随项目提供的限色轮廓。所有文字都支持换行。
export const scenes = {
  p3: {
    character: '结城理', title: '', subtitle: '', body: '',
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
    character: '雨宫莲（Joker）', title: '', subtitle: '', body: '',
    image: '', video: '', fallback: '/assets/p5/silhouette.webp'
  }
};
