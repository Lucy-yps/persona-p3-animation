export function setupInterests(scene, motion) {
  const root = document.querySelector('.interests');
  const choices = root.querySelector('.choices');
  const description = root.querySelector('.command-description');
  const collection = root.querySelector('.collection');
  const title = collection.querySelector('h2');
  const items = collection.querySelector('.items');
  const dismiss = collection.querySelector('.dismiss');
  const drift = root.querySelector('.drift');
  const arc = root.querySelector('.category-arc textPath');
  const echo = root.querySelector('.echo');
  let selected = null;

  function clearItems() {
    items.querySelector('video')?.pause();
    items.replaceChildren();
  }

  function populate(category) {
    if (category.intro) {
      const intro = document.createElement('p');
      intro.textContent = category.intro;
      items.append(intro);
    }
    if (category.list.length) {
      const list = document.createElement('ol');
      list.lang = 'en';
      for (const work of category.list) {
        const entry = document.createElement('li');
        if (work.lang) entry.lang = work.lang;
        entry.textContent = work.title ?? work;
        list.append(entry);
      }
      items.append(list);
    }
    for (const image of category.images) {
      const photo = new Image();
      photo.alt = image.alt || '';
      photo.src = image.src || image;
      items.append(photo);
    }
  }

  function finishDrift() {
    if (drift.hidden) return;
    // Reduced motion keeps the figure at the grip pose while the panel is open.
    drift.hidden = !motion.matches;
    const source = scene.categories[buttons.indexOf(selected)].videoSrc;
    if (source) {
      const video = document.createElement('video');
      Object.assign(video, { src: source, controls: true, playsInline: true, preload: 'metadata' });
      video.setAttribute('aria-label', title.textContent);
      items.append(video);
    }
  }

  function highlight(button) {
    for (const entry of buttons) entry.classList.toggle('lit', entry === button);
    const category = scene.categories[buttons.indexOf(button)];
    description.textContent = '查看我喜欢的' + category.nameZh;
  }

  function open(button, category) {
    if (selected === button) return;
    selected?.setAttribute('aria-expanded', 'false');
    selected = button;
    selected.setAttribute('aria-expanded', 'true');
    highlight(button);
    clearItems();
    // Reset both timelines on a mid-flight switch, before starting the new pass.
    collection.hidden = drift.hidden = true;
    root.classList.remove('show-word');
    void root.offsetWidth;
    arc.textContent = title.textContent = category.name;
    populate(category);
    collection.hidden = drift.hidden = false;
    root.classList.add('submerged', 'show-word');
    items.scrollTop = 0;
    if (motion.matches) finishDrift();
  }

  function close(restoreFocus) {
    if (!selected) return;
    clearItems();
    collection.hidden = drift.hidden = true;
    root.classList.remove('submerged', 'show-word');
    selected.setAttribute('aria-expanded', 'false');
    const previous = selected;
    selected = null;
    if (restoreFocus) previous.focus({ preventScroll: true });
    highlight(previous);
  }

  const buttons = scene.categories.map((category, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    const word = document.createElement('span');
    word.textContent = word.dataset.label = category.name;
    word.lang = 'en';
    button.setAttribute('aria-label', category.label || category.nameZh);
    button.append(word);
    const reflection = document.createElement('span');
    reflection.textContent = category.name;
    echo.append(reflection);
    button.setAttribute('aria-controls', collection.id);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => open(button, category));
    button.addEventListener('pointerenter', () => { if (!selected) highlight(button); });
    button.addEventListener('focus', () => { if (!selected) highlight(button); });
    button.addEventListener('keydown', event => {
      const count = buttons.length;
      const target = {
        ArrowUp: (index + count - 1) % count,
        ArrowDown: (index + 1) % count,
        Home: 0,
        End: count - 1
      }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      buttons[target].focus();
    });
    choices.append(button);
    return button;
  });

  dismiss.addEventListener('click', () => close(true));
  // A keyboard user can tab to the content before the reveal finishes.
  items.addEventListener('focusin', () => {
    for (const animation of items.getAnimations()) animation.finish();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && selected && !document.fullscreenElement) close(true);
  });
  drift.addEventListener('animationend', event => {
    if (event.target === drift) finishDrift();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) finishDrift();
    else drift.hidden = true;
  });

  return visible => {
    close(false);
    root.hidden = !visible;
    if (visible) {
      root.querySelector('.drifter').src = scene.drifter;
      root.querySelector('.nine').src = scene.nine;
      highlight(buttons[0]);
    }
  };
}
