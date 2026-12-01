const menu = document.querySelector('.menu');
const navigation = document.getElementById('navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  navigation.classList.toggle('is-open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const looks = [...document.querySelectorAll('.look')];
const lookbook = document.querySelector('.lookbook');
const offer = document.querySelector('.look-offer');
const offerLink = offer.querySelector('a');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let inView = true;
let activeLook = 0;
let rotation;

function selectLook(index) {
  activeLook = index;
  const look = looks[index];
  looks.forEach(item => item.setAttribute('aria-pressed', String(item === look)));
  offer.querySelector('h2').textContent = look.querySelector('span').textContent;
  offer.querySelector('p').textContent = look.dataset.description;
  offerLink.textContent = 'Смотреть цены · ' + look.dataset.price;
  offerLink.hash = look.dataset.service;
}

function syncRotation() {
  clearInterval(rotation);
  const readingPrice = window.matchMedia('(hover: hover)').matches && offerLink.matches(':hover');
  const keyboardSelection = lookbook.querySelector('.look:focus-visible, .offer-link:focus-visible');
  const rotating = !reducedMotion.matches && inView && !document.hidden && !readingPrice && !keyboardSelection;
  offer.setAttribute('aria-live', rotating ? 'off' : 'polite');
  if (rotating) {
    rotation = setInterval(() => selectLook((activeLook + 1) % looks.length), 2000);
  }
}

looks.forEach((look, index) => look.addEventListener('click', () => {
  selectLook(index);
  syncRotation();
}));
syncRotation();
reducedMotion.addEventListener('change', syncRotation);
lookbook.addEventListener('focusin', syncRotation);
lookbook.addEventListener('focusout', () => queueMicrotask(syncRotation));
offerLink.addEventListener('pointerenter', syncRotation);
offerLink.addEventListener('pointerleave', syncRotation);
document.addEventListener('visibilitychange', syncRotation);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncRotation();
  }).observe(lookbook);
}
offerLink.addEventListener('click', () => {
  document.getElementById(offerLink.hash.slice(1)).open = true;
});

// Retain the native select as the source of the filter value and as a legacy fallback.
function enhancePicker(label, select, id) {
  if (!('showPopover' in HTMLElement.prototype)) return;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'length-trigger';
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', id);
  const popup = document.createElement('div');
  popup.id = id;
  popup.popover = 'auto';
  popup.className = 'length-options';
  popup.setAttribute('role', 'listbox');
  popup.setAttribute('aria-label', 'Длина волос');
  const field = document.createElement('div');
  field.className = 'length-field';
  field.append(trigger, popup);
  // A separate visible label avoids forwarding option clicks to a second control.
  label.htmlFor = trigger.id = id + '-button';
  select.hidden = true;
  label.after(field);

  const items = Array.from(select.options, (option, index) => {
    const item = document.createElement('div');
    item.id = id + '-' + index;
    item.className = 'length-option';
    item.setAttribute('role', 'option');
    item.textContent = option.text;
    popup.append(item);
    item.addEventListener('click', () => commit(index));
    return item;
  });
  let active = 0;
  function refresh() {
    const text = select.options[select.selectedIndex].text;
    trigger.textContent = text;
    trigger.setAttribute('aria-label', 'Длина волос: ' + text);
    items.forEach((item, index) => item.setAttribute('aria-selected', String(index === select.selectedIndex)));
  }
  function highlight(index) {
    active = Math.max(0, Math.min(items.length - 1, index));
    items.forEach((item, i) => item.classList.toggle('highlight', i === active));
    trigger.setAttribute('aria-activedescendant', items[active].id);
    const item = items[active];
    if (item.offsetTop < popup.scrollTop) popup.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > popup.scrollTop + popup.clientHeight) {
      popup.scrollTop = item.offsetTop + item.offsetHeight - popup.clientHeight;
    }
  }
  function place() {
    const rect = trigger.getBoundingClientRect();
    const below = innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const upwards = below < popup.scrollHeight && above > below;
    popup.style.width = rect.width + 'px';
    popup.style.maxHeight = Math.max(44, upwards ? above : below) + 'px';
    popup.style.left = rect.left + 'px';
    popup.style.top = (upwards ? rect.top - popup.offsetHeight - 4 : rect.bottom + 4) + 'px';
  }
  function show() {
    if (!popup.matches(':popover-open')) popup.showPopover();
    place();
    highlight(select.selectedIndex);
  }
  function commit(index) {
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change', {bubbles:true}));
    popup.hidePopover();
    trigger.focus({preventScroll:true});
  }
  popup.addEventListener('beforetoggle', event => {
    const open = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      window.addEventListener('resize', place);
      window.addEventListener('scroll', place, true);
    } else {
      trigger.removeAttribute('aria-activedescendant');
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    }
  });
  trigger.addEventListener('click', () => {
    if (popup.matches(':popover-open')) popup.hidePopover();
    else show();
  });
  // Associate the trigger with the popover for native light-dismiss hit testing.
  trigger.popoverTargetElement = popup;
  trigger.addEventListener('click', event => event.preventDefault());
  popup.addEventListener('mousedown', event => event.preventDefault());
  trigger.addEventListener('blur', () => popup.hidePopover());
  trigger.addEventListener('keydown', event => {
    const open = popup.matches(':popover-open');
    if (event.key === 'Escape' && open) {
      popup.hidePopover();
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      commit(active);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      if (!open) show();
      if (event.key === 'Home') highlight(0);
      if (event.key === 'End') highlight(items.length - 1);
      if (open && event.key === 'ArrowDown') highlight(active + 1);
      if (open && event.key === 'ArrowUp') highlight(active - 1);
    } else if (open && /^[0-9в]$/i.test(event.key)) {
      const match = items.findIndex(item => item.textContent.toLowerCase().startsWith(event.key.toLowerCase()));
      if (match >= 0) highlight(match);
    } else return;
    event.preventDefault();
  });
  select.addEventListener('change', refresh);
  refresh();
}

document.querySelectorAll('.length-prices').forEach(section => {
  const rows = [...section.querySelectorAll('tbody tr')];
  const picker = document.createElement('div');
  picker.className = 'length-picker';
  const label = document.createElement('label');
  label.textContent = 'Длина волос';
  const select = document.createElement('select');
  const id = section.closest('.service').id + '-length';
  select.id = id;
  label.htmlFor = id;
  select.add(new Option('Все варианты', ''));
  rows.forEach(row => select.add(new Option(row.cells[0].textContent)));
  picker.append(label, select);
  section.prepend(picker);
  select.addEventListener('change', () => {
    rows.forEach(row => {row.hidden = Boolean(select.value) && row.cells[0].textContent !== select.value;});
  });
  enhancePicker(label, select, id + '-options');
});

function openLinkedService() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
openLinkedService();
window.addEventListener('hashchange', openLinkedService);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.06 });
  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
}

const strip = document.getElementById('work-strip');
const works = [...strip.querySelectorAll('.work')];
const workControls = document.querySelector('.work-controls');
const previousWorks = workControls.querySelector('.work-back');
const nextWorks = workControls.querySelector('.work-forward');
const workRange = workControls.querySelector('.work-range');

function updateWorkRange() {
  const bounds = strip.getBoundingClientRect();
  const visible = works.filter(work => {
    const card = work.getBoundingClientRect();
    return card.right > bounds.left + 2 && card.left < bounds.right - 2;
  });
  if (!visible.length) return;
  const first = works.indexOf(visible[0]) + 1;
  const last = first + visible.length - 1;
  workRange.textContent = first + '–' + last + ' / ' + works.length;
  previousWorks.setAttribute('aria-disabled', String(strip.scrollLeft < 2));
  nextWorks.setAttribute('aria-disabled', String(strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 2));
}

function scrollToWork(index) {
  const card = works[Math.max(0, Math.min(works.length - 1, index))];
  const left = strip.scrollLeft + card.getBoundingClientRect().left - strip.getBoundingClientRect().left;
  strip.scrollTo({ left, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function turnPage(direction) {
  const stride = works[1].offsetLeft - works[0].offsetLeft;
  const pageSize = Math.max(1, Math.floor(strip.clientWidth / stride));
  scrollToWork(Math.round(strip.scrollLeft / stride) + direction * pageSize);
}

previousWorks.addEventListener('click', () => turnPage(-1));
nextWorks.addEventListener('click', () => turnPage(1));
strip.addEventListener('scroll', updateWorkRange, { passive: true });
window.addEventListener('resize', updateWorkRange);
strip.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const index = works.indexOf(event.target);
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  if (index < 0 && event.key.startsWith('Arrow')) return turnPage(direction);
  let target = Math.max(0, Math.min(works.length - 1, index + direction));
  if (event.key === 'Home') target = 0;
  if (event.key === 'End') target = works.length - 1;
  if (index >= 0) works[target].focus({preventScroll: true});
  scrollToWork(target);
});
workControls.hidden = false;
updateWorkRange();

const viewer = document.querySelector('.work-viewer');
if (typeof viewer.showModal === 'function') {
  const photo = viewer.querySelector('.viewer-photo');
  const count = viewer.querySelector('.viewer-count');
  let current = 0;

  function showWork(index) {
    current = (index + works.length) % works.length;
    const link = works[current];
    photo.src = link.href;
    photo.alt = link.querySelector('img').alt;
    count.textContent = (current + 1) + ' / ' + works.length;
  }

  works.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showWork(index);
    viewer.showModal();
  }));
  viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
  viewer.querySelector('.viewer-prev').addEventListener('click', () => showWork(current - 1));
  viewer.querySelector('.viewer-next').addEventListener('click', () => showWork(current + 1));
  let touchStart;
  photo.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  photo.addEventListener('touchcancel', () => { touchStart = null; });
  photo.addEventListener('touchend', event => {
    if (!touchStart) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touchStart.clientX;
    const dy = end.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) showWork(current + (dx < 0 ? 1 : -1));
  }, {passive: true});
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showWork(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
  });
}
