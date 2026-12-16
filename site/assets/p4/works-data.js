// 「作品」页的全部内容。未填写的获奖信息、证书和链接不会显示。
// 图片放在 site/assets/p4/ 下，路径例如 /assets/p4/certificates/aic.jpg。
export const awards = [
  {
    title: 'AIC 省级二等奖',
    year: '', competition: '', project: '', contribution: '', certificate: ''
  },
  {
    title: 'AIC 优秀奖',
    year: '', competition: '', project: '', contribution: '', certificate: ''
  }
];

// 以下为虚构的排版示例。换成真实资料后删掉 placeholder 或将它改为 false。
// screenshot 例如 /assets/p4/screenshots/clock.png，网址填写完整的 https:// 链接。
export const projects = [
  {
    placeholder: true,
    name: '像素时钟',
    description: '一座随本地时间变换昼夜的像素小镇。',
    contribution: '绘制像素场景，编写时钟逻辑',
    technologies: ['JavaScript', 'Canvas', 'CSS'],
    githubUrl: '', demoUrl: '', screenshot: ''
  },
  {
    placeholder: true,
    name: '声音地图',
    description: '在地图上点开一条街，听一段现场录音。',
    contribution: '设计地图交互，开发音频播放器',
    technologies: ['Vue', 'Leaflet', 'Web Audio'],
    githubUrl: '', demoUrl: '', screenshot: ''
  },
  {
    placeholder: true,
    name: '胶片相册',
    description: '按时间和地点，将旅行照片排成一卷胶片。',
    contribution: '设计布局，实现筛选与预览',
    technologies: ['TypeScript', 'React', 'CSS'],
    githubUrl: '', demoUrl: '', screenshot: ''
  }
];
