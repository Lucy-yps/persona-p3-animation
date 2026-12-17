import { awards, projects } from './works-data.js';
import { setupIntro } from './intro.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function addFields(parent, fields) {
  const list = element('dl');
  for (const [label, value] of fields) {
    if (!String(value ?? '').trim()) continue;
    list.append(element('dt', '', label), element('dd', '', value));
  }
  if (list.childElementCount) parent.append(list);
}

function addLink(parent, text, href) {
  if (!href?.trim()) return;
  let url;
  try { url = new URL(href, location.href); } catch { return; }
  if (!['https:', 'http:'].includes(url.protocol)) return;
  const link = element('a', '', text);
  Object.assign(link, { href: url.href, target: '_blank', rel: 'noopener noreferrer' });
  parent.append(link);
}

function awardRecord(award) {
  const record = element('article', 'honour');
  record.append(element('h2', '', award.title));
  if (award.project?.trim()) {
    const title = element('p', 'winning-work', award.project);
    // Keep words together when a long Chinese title wraps on a phone.
    if (Intl.Segmenter) {
      const words = new Intl.Segmenter('zh', {granularity:'word'}).segment(award.project);
      title.replaceChildren(...Array.from(words, word => element('span', '', word.segment)));
    }
    record.append(title);
  }
  addFields(record, [
    ['年份', award.year], ['赛事全称', award.competition],
    ['我的贡献', award.contribution]
  ]);
  addLink(record, '查看证书', award.certificate);
  return record;
}

const number = index => String(index + 1).padStart(2, '0');

function projectImage(project, index, thumbnail = false) {
  const picture = element('span', thumbnail ? 'channel-art' : 'tv-picture');
  const screenshot = project.screenshot?.trim();
  const src = screenshot ||
    (project.placeholder && index < 3 ? '/assets/p4/demo-' + number(index) + '.svg' : '');
  if (src) {
    const image = element('img', screenshot ? 'screenshot' : '');
    image.alt = screenshot && !thumbnail ? project.name + '项目截图' : '';
    if (thumbnail) image.loading = 'lazy';
    image.addEventListener('error', () => image.remove(), { once:true });
    image.src = src;
    picture.append(image);
  }
  return picture;
}

function renderProject(panel, project, index) {
  const info = element('div', 'program-info');
  const title = element('h3', '', project.name);
  if (project.placeholder) title.append(element('small', '', '占位示例'));
  info.append(title);
  if (project.description) info.append(element('p', '', project.description));
  addFields(info, [
    ['我的贡献', project.contribution],
    ['技术栈', project.technologies?.join('  /  ')]
  ]);
  const links = element('div', 'project-links');
  addLink(links, '查看 GitHub', project.githubUrl);
  addLink(links, '在线演示', project.demoUrl);
  if (links.childElementCount) info.append(links);
  panel.replaceChildren(projectImage(project, index), info);
}

export function setupWorks(motion) {
  const page = document.querySelector('.works');
  const intro = setupIntro(page, motion);
  const compact = matchMedia('(max-width: 800px)');
  const tuner = page.querySelector('.tuner');
  const channels = page.querySelector('.channels');
  const tv = page.querySelector('.receiver');
  const screen = tv.querySelector('.broadcast');
  const sweep = tv.querySelector('.sweep');
  const dial = tv.querySelector('.tuning-knob');
  let selected = compact.matches ? -1 : 0;
  let scan;
  let initialized = false;

  function stopScan() {
    scan?.cancel();
    scan = null;
    screen.removeAttribute('aria-busy');
  }

  // Keep a single TV. On small screens it follows the expanded button in tab order.
  function layout() {
    buttons.forEach((button, index) => {
      button.removeAttribute(compact.matches ? 'aria-pressed' : 'aria-expanded');
      button.setAttribute(compact.matches ? 'aria-expanded' : 'aria-pressed', index === selected);
    });
    tv.hidden = selected < 0;
    if (tv.hidden) return;
    if (compact.matches) buttons[selected].after(tv);
    else if (tv.parentElement !== tuner) tuner.append(tv);
    dial.style.setProperty('--dial-angle', (selected * 60 - 42) + 'deg');
  }

  function tune(index, toggle = false) {
    if (selected === index) {
      if (!compact.matches || !toggle) return;
      index = -1;
    }
    stopScan();
    selected = index;
    layout();
    if (selected < 0) return;
    // Lay out the incoming screen behind the sweep to avoid a second height change.
    if (!motion.matches) screen.setAttribute('aria-busy', 'true');
    renderProject(screen, projects[selected], selected);
    const viewport = page.getBoundingClientRect();
    const preview = tv.getBoundingClientRect();
    const row = buttons[selected].getBoundingClientRect();
    if (compact.matches) {
      if (row.top < viewport.top || preview.bottom > viewport.bottom - 10) {
        page.scrollTop += row.top - viewport.top - 12;
      }
    } else if (preview.bottom > viewport.bottom - 12) {
      // Extra award fields or project links can push the TV below the fold.
      page.scrollTop += Math.max(0, Math.min(preview.bottom - viewport.bottom + 12, preview.top - viewport.top - 12));
    }
    if (motion.matches) return;
    const animation = scan = sweep.animate(
      [{transform:'translateY(-54%)'}, {transform:'translateY(54%)'}],
      { duration:260, easing:'ease-out' }
    );
    animation.onfinish = () => { if (scan === animation) stopScan(); };
  }

  function step(delta) {
    tune((selected + delta + projects.length) % projects.length);
  }

  const buttons = projects.map((project, index) => {
    const button = element('button', 'channel');
    button.type = 'button';
    button.setAttribute('aria-controls', tv.id);
    const name = element('span', 'channel-name', project.name);
    if (project.placeholder) name.append(element('small', '', '占位示例'));
    button.append(projectImage(project, index, true), element('b', '', number(index)), name);
    const icon = element('i');
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);
    button.addEventListener('click', () => tune(index, true));
    button.addEventListener('keydown', event => {
      const target = {
        ArrowUp: (index + projects.length - 1) % projects.length,
        ArrowDown: (index + 1) % projects.length,
        Home: 0, End: projects.length - 1
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      buttons[target].focus({preventScroll:compact.matches});
      tune(target);
    });
    return button;
  });

  dial.addEventListener('click', () => step(1));
  tv.querySelector('.rocker button:first-child').addEventListener('click', () => step(-1));
  tv.querySelector('.rocker button:last-child').addEventListener('click', () => step(1));
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact.matches && selected >= 0) {
      buttons[selected].focus();
      tune(selected, true);
    }
  });
  motion.addEventListener('change', () => { if (motion.matches) stopScan(); });
  compact.addEventListener('change', () => {
    if (page.hidden || !buttons.length) return;
    stopScan();
    selected = compact.matches ? -1 : Math.max(0, selected);
    layout();
    if (selected >= 0) renderProject(screen, projects[selected], selected);
  });

  return (visible, fromHistory) => {
    stopScan();
    intro.stop();
    page.hidden = !visible;
    if (!visible) return;
    if (!initialized) {
      page.querySelector('.honours').append(...awards.map(awardRecord));
      channels.append(...buttons);
      tuner.hidden = !buttons.length;
      initialized = true;
    }
    page.scrollTop = 0;
    if (!fromHistory) intro.play();
    if (!buttons.length) return;
    selected = compact.matches ? -1 : 0;
    layout();
    if (selected >= 0) renderProject(screen, projects[selected], selected);
  };
}
