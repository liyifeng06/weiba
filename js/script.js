'use strict';

// 状态消息和折叠式导航
function toast(message) {
  const feedback = document.getElementById('feedback');
  feedback.textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { feedback.textContent = ''; }, 2400);
}

(() => {
  const menu = document.getElementById('main-menu');
  const opener = document.querySelector('.navbar-toggler');
  function toggle(show) {
    menu.classList.toggle('is-open', show);
    opener.setAttribute('aria-expanded', show);
    opener.setAttribute('aria-label', show ? '收起导航' : '展开导航');
  }
  opener.addEventListener('click', () => toggle(!menu.classList.contains('is-open')));
  document.addEventListener('click', event => {
    if (!opener.contains(event.target)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) {
      toggle(false);
      opener.focus();
    }
  });
  // 窄屏时让菜单跟在开关后面，Tab 和 Shift+Tab 都按实际操作顺序移动。
  const wide = window.matchMedia('(min-width: 992px)');
  const booking = opener.parentElement.querySelector('.booking');
  function placeMenu() {
    const menuFocused = menu.contains(document.activeElement);
    toggle(false);
    if (wide.matches) booking.before(menu);
    else opener.after(menu);
    if (menuFocused && !wide.matches) opener.focus();
  }
  placeMenu();
  wide.addEventListener('change', placeMenu);
  document.addEventListener('focusin', event => {
    if (menu.classList.contains('is-open') && !menu.contains(event.target) && event.target !== opener) {
      toggle(false);
    }
  });

  // 随页脚上移，在小屏幕上给网址、营业时间和版权信息留出空间。
  const top = document.querySelector('.to-top');
  const footer = document.querySelector('.site-footer');
  function positionTop() {
    const bottom = Math.max(25, window.innerHeight - footer.getBoundingClientRect().top + 24);
    top.hidden = scrollY < 550 || bottom + 125 > window.innerHeight;
    top.style.bottom = Math.ceil(bottom) + 'px';
  }
  window.addEventListener('scroll', positionTop, { passive: true });
  window.addEventListener('resize', positionTop);
  window.addEventListener('pageshow', positionTop);
  if (window.ResizeObserver) new ResizeObserver(positionTop).observe(document.body);
  positionTop();
  top.onclick = () => {
    window.scrollTo(0, 0);
    document.querySelector('.brand').focus({ preventScroll: true });
  };
})();

// 使用 Bootstrap 的轮播结构，原生脚本负责计时、触屏操作和减少动态效果。
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const slides = hero.querySelectorAll('.carousel-item');
  const dots = hero.querySelectorAll('.slide-controls button:not(.slide-toggle)');
  const toggle = hero.querySelector('.slide-toggle');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = motion.matches;
  let current = 0;
  let timer;
  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === current);
      dots[i].setAttribute('aria-current', i === current);
    });
  }
  function schedule() {
    clearInterval(timer);
    toggle.setAttribute('aria-label', paused ? '播放轮播' : '暂停轮播');
    toggle.classList.toggle('stopped', paused);
    if (!paused && !document.hidden && !hero.querySelector('.hero-actions:focus-within')) {
      timer = setInterval(() => show(current + 1), 8000);
    }
  }
  dots.forEach((dot, i) => dot.onclick = () => {
    show(i);
    schedule();
  });
  toggle.onclick = () => {
    paused = !paused;
    schedule();
  };
  hero.onmouseenter = () => clearInterval(timer);
  hero.onmouseleave = schedule;
  hero.onfocusin = schedule;
  hero.onfocusout = () => setTimeout(schedule, 0);
  document.addEventListener('visibilitychange', schedule);
  let start;
  hero.addEventListener('touchstart', e => { start = e.touches[0]; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.5)) {
      show(current + (dx < 0 ? 1 : -1));
      schedule();
    }
    start = null;
  });
  schedule();
})();

// 每页展示四封来信。切换分类时回到第一页，收藏变化时保留当前页。
(function () {
  const list = document.querySelector('.pet-list');
  if (!list) return;

  const letters = Array.from(list.querySelectorAll('.pet-shelf > div'));
  const toolbar = list.querySelector('.pet-toolbar');
  const filters = list.querySelectorAll('.pet-tabs button');
  const pages = list.querySelector('.pet-pages');
  const match = list.querySelector('#match');
  const toggle = list.querySelector('[aria-controls="match"]');
  const result = match.querySelector('.pet-match-result');
  const pageSize = 4;
  let filter = 'all';
  let page = 1;

  function refreshLetters() {
    const shown = letters.filter(letter => {
      if (filter === 'saved') return letter.querySelector('[data-favorite]').getAttribute('aria-pressed') === 'true';
      return filter === 'all' || letter.dataset.kind === filter;
    });
    const count = Math.ceil(shown.length / pageSize);
    page = Math.min(page, count || 1);
    const visible = shown.slice((page - 1) * pageSize, page * pageSize);
    letters.forEach(letter => { letter.hidden = !visible.includes(letter); });
    filters.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === filter));
    list.querySelector('.empty-letters').hidden = shown.length > 0;
    list.querySelector('.pet-results').textContent = shown.length
      ? '共 ' + shown.length + ' 封来信，第 ' + page + ' 页，共 ' + count + ' 页。'
      : '收藏夹为空。';
    pages.hidden = count < 2;
    pages.querySelectorAll('button').forEach(button => {
      const current = Number(button.dataset.page) === page;
      const arrow = button.querySelector('svg');
      button.disabled = current;
      button.parentElement.classList.toggle('active', current && !arrow);
      button.parentElement.classList.toggle('disabled', current && !!arrow);
      if (current && !arrow) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }

  function showMatch(open) {
    match.hidden = !open;
    toggle.setAttribute('aria-expanded', open);
    if (open) match.elements.kind.value = ['cats', 'dogs'].includes(filter) ? filter : '';
    result.textContent = '';
  }

  function readView() {
    const [group, number] = location.hash.slice(1).split('-');
    filter = ['dogs', 'cats', 'saved'].includes(group) ? group : 'all';
    page = number === '2' ? 2 : 1;
    showMatch(group === 'match');
    refreshLetters();
  }

  // 只在本页 URL 保存分类和页码，浏览器返回后仍能找到刚才的来信。
  function saveView() {
    const view = match.hidden ? filter + (page > 1 ? '-2' : '') : 'match';
    history.replaceState(null, '', '#' + view);
  }

  list.querySelectorAll('[data-filter], [data-page]').forEach(button => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter || filter;
      page = Number(button.dataset.page) || 1;
      showMatch(false);
      refreshLetters();
      saveView();
      if (!button.closest('.pet-tabs')) {
        toolbar.focus({ preventScroll: true });
        toolbar.scrollIntoView({ block: 'start' });
      }
    });
  });
  document.addEventListener('favoriteschange', refreshLetters);
  window.addEventListener('hashchange', readView);
  readView();

  // 预算和物种为必选条件，在符合条件的档案中优先推荐相处方式相近的宠物。
  toggle.addEventListener('click', () => {
    showMatch(match.hidden);
    saveView();
  });
  match.addEventListener('change', () => { result.textContent = ''; });
  match.addEventListener('submit', event => {
    event.preventDefault();
    const { kind, budget, habit } = match.elements;
    const pool = letters.filter(({ dataset }) =>
      (!kind.value || dataset.kind === kind.value) && (!budget.value || Number(dataset.price) <= Number(budget.value))
    );
    if (!pool.length) {
      result.textContent = '暂时没有符合条件的来信。可以再看看其他伙伴，或调整预算。';
      return;
    }
    const best = pool.find(letter => letter.dataset.habit === habit.value);
    const pick = best || pool[0];
    const name = pick.querySelector('h2').firstChild.textContent;
    const link = document.createElement('a');
    link.href = pick.querySelector('a').href;
    link.textContent = '读一读' + name + '的来信 →';
    result.textContent = best
      ? name + '也喜欢' + habit.selectedOptions[0].textContent + '，也许你们很合拍。'
      : '暂时没有完全合拍的伙伴，预算内还可以认识一下' + name + '。';
    result.append(link);
  });
})();

// 每封来信的内容和分享信息均在独立页面内，脚本仅负责切换相册。
(function () {
  const profile = document.querySelector('.pet-profile');
  if (!profile) return;
  const large = profile.querySelector('.album-large img');
  const thumbnails = profile.querySelectorAll('figcaption button');

  function showPhoto(button) {
    const photo = button.querySelector('img');
    large.src = photo.src;
    large.alt = photo.alt;
    thumbnails.forEach(item => item.setAttribute('aria-pressed', item === button));
  }

  thumbnails.forEach(button => button.addEventListener('click', () => showPhoto(button)));
})();

// 服务分类、费用估算与模拟预约
(() => {
  const byId = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const nav = byId('service-pages');
  if (nav) {
    const page = params.get('page') === '2' ? 1 : 0;
    Array.from(byId('service-list').children).forEach((item, i) => {
      item.hidden = Math.floor(i / 3) !== page;
    });
    const current = nav.querySelectorAll('.page-link')[page];
    current.setAttribute('aria-current', 'page');
    current.parentElement.classList.add('active');
    nav.hidden = false;
  }

  const groom = byId('groom-quote');
  const board = byId('board-quote');
  const visit = byId('visit-form');
  if (!groom && !board && !visit) return;

  // 在估算和预约两页共用同一份报价。只将套餐选项随链接传递。
  function washPrice(data) {
    const pet = data.get('species') === 'cat' ? '猫咪' : '狗狗';
    const weight = ['small', 'medium', 'large'].indexOf(data.get('size'));
    const size = weight < 0 ? 0 : weight;
    const long = data.get('coat') === 'long';
    const style = data.get('plan') === 'style';
    const base = [69, 99, 149][size] + (pet === '猫咪' ? 40 : 0);
    return {
      name: ['小型', '中型', '大型'][size] + (long ? '长毛' : '短毛') + pet,
      plan: style ? '洗护＋造型' : '基础洗护',
      detail: '基础洗护 ' + base + ' 元' + (long ? ' ＋ 长毛 30 元' : '') + (style ? ' ＋ 造型 60 元' : ''),
      total: base + (long ? 30 : 0) + (style ? 60 : 0)
    };
  }

  if (groom) {
    if (params.get('plan') === 'style') groom.elements.plan.value = 'style';
    function refreshWash() {
      const price = washPrice(new FormData(groom));
      byId('groom-total').value = '¥' + price.total;
      byId('groom-detail').textContent = price.detail;
      const photo = byId('groom-photo');
      const style = groom.elements.plan.value === 'style';
      photo.src = style ? 'images/trim.jpg' : 'images/groom.jpg';
      photo.alt = style ? '正在整理卷毛的贵宾犬' : '小狗在浴盆里洗着泡泡浴';
    }
    groom.addEventListener('change', refreshWash);
    refreshWash();
    return;
  }

  // 用昆明当地时间限制可选日期。将日期转为整天数，跨月、跨年也按入住晚数计价。
  const now = new Date(Date.now() + 8 * 3600000);
  const today = now.toISOString().slice(0, 10);
  const day = 86400000;
  const tomorrow = date => new Date(Date.parse(date) + day).toISOString().slice(0, 10);
  const start = byId(board ? 'board-in' : 'visit-date');
  const end = byId(board ? 'board-out' : 'visit-until');
  start.min = now.getUTCHours() < 20 ? today : tomorrow(today);
  start.max = '9999-12-30';
  end.max = '9999-12-31';
  start.value = params.get('date') || start.min;
  if (!start.validity.valid) start.value = start.min;
  end.value = params.get('until') || tomorrow(start.value);
  end.min = tomorrow(start.value);
  if (!end.validity.valid || !end.value || end.value < end.min) end.value = end.min;

  function roomPrice(cat) {
    end.min = tomorrow(start.validity.valid ? start.value : start.min);
    if (!start.validity.valid || !end.validity.valid) return null;
    const nights = (end.valueAsNumber - start.valueAsNumber) / day;
    const rate = cat ? 78 : 98;
    const room = cat ? '猫咪小屋' : '狗狗卧室';
    return { detail: room + ' ' + rate + ' 元 × ' + nights + ' 晚', total: rate * nights };
  }

  if (board) {
    if (params.get('room') === 'cat') board.elements.room.value = 'cat';
    function refreshRoom() {
      const cat = board.elements.room.value === 'cat';
      const photo = byId('room-photo');
      photo.src = cat ? 'images/catroom.jpg' : 'images/lodge.jpg';
      photo.alt = cat ? '设有猫爬架的猫咪寄养空间' : '适合狗狗短住的舒适卧室';
      byId('room-description').textContent = cat
        ? '专属爬架和休息角，给喜欢独处的猫咪。'
        : '独立睡窝，每天安排散步和互动时间。';
      const price = roomPrice(cat);
      byId('board-total').value = price ? '¥' + price.total : '—';
      byId('board-detail').textContent = price ? price.detail : '请选择有效日期，离店日须晚于入住日。';
    }
    board.addEventListener('input', refreshRoom);
    refreshRoom();
    return;
  }

  const service = byId('visit-service');
  const room = byId('visit-room');
  if (params.get('room') === 'cat') room.value = 'cat';
  const time = byId('visit-time');
  const note = byId('visit-summary');
  const requested = params.get('service');
  if (requested) service.value = requested === 'visit' ? 'meet' : requested;
  if (!service.value) service.value = '';
  const pet = (params.get('pet') || '').slice(0, 15);
  const price = washPrice(params);

  function refreshVisit() {
    const stay = service.value === 'boarding';
    room.parentElement.hidden = !stay;
    end.parentElement.hidden = !stay;
    end.required = stay;
    end.disabled = !stay;
    Array.from(time.options).forEach(option => {
      option.disabled = !!option.value && start.value === today && Number(option.value) + 2 <= now.getUTCHours();
    });
    if (time.selectedOptions[0].disabled) time.value = '';
    let text = '';
    if (stay) {
      const cost = roomPrice(room.value === 'cat');
      if (!cost) text = '离店日期须晚于入住日期。';
      else text = cost.detail + '，参考价 ¥' + cost.total;
    } else if (service.value === 'grooming' && params.has('plan')) {
      text = price.name + ' · ' + price.plan + '，参考价 ¥' + price.total;
    } else if (service.value === 'meet' && pet) {
      text = '想见的毛孩子 · ' + pet;
    }
    note.textContent = text;
    note.hidden = !text;
  }

  service.addEventListener('change', refreshVisit);
  room.addEventListener('change', refreshVisit);
  start.addEventListener('input', refreshVisit);
  end.addEventListener('input', refreshVisit);
  refreshVisit();

  const result = byId('visit-result');
  visit.addEventListener('submit', event => {
    event.preventDefault();
    const date = start.value + (end.disabled ? '' : ' 至 ' + end.value);
    byId('visit-info').textContent = service.selectedOptions[0].textContent + ' · ' + date
      + ' 到店时段 ' + time.selectedOptions[0].textContent + '　' + note.textContent;
    visit.hidden = true;
    result.hidden = false;
    byId('visit-heading').focus();
  });
  byId('visit-back').addEventListener('click', () => {
    result.hidden = true;
    visit.hidden = false;
    byId('visit-name').focus();
  });
})();

/* 分类和详情共用一套交互，正文与商品信息保留在 HTML 中。 */
(() => {
  const page = document.querySelector('.collection');
  if (!page) return;
  const tabs = page.querySelectorAll('[data-group]');
  const tiles = page.querySelectorAll('[data-kind]');
  tabs.forEach(tab => tab.addEventListener('click', () => {
    const group = tab.dataset.group;
    tabs.forEach(button => button.setAttribute('aria-pressed', button === tab));
    tiles.forEach(tile => {
      tile.hidden = !!group && tile.dataset.kind !== group;
    });
  }));

  const detail = page.querySelector('.goods-detail');
  const items = Array.from(page.querySelectorAll('.goods-card'));
  // 让地址栏和弹窗共用同一个内容编号，刷新、复制链接及前进后退可恢复同一项。
  function syncDialog() {
    const id = location.hash.slice(1);
    const story = id ? document.getElementById(id) : null;
    const item = items.find(card => card.dataset.item === id);
    const target = item ? detail : story?.matches('.journal') ? story : null;
    page.querySelectorAll('.collection-dialog[open]').forEach(dialog => {
      if (dialog !== target && !dialog.matches('.cart')) dialog.close();
    });
    if (!target || (target.open && target.dataset.route === id)) return;
    if (item) {
      const photo = item.querySelector('img');
      detail.querySelector('img').src = photo.src;
      detail.querySelector('img').alt = photo.alt;
      detail.querySelector('h2').textContent = item.querySelector('h2').textContent;
      const notes = item.querySelectorAll('p');
      detail.querySelectorAll('p').forEach((p, i) => p.textContent = notes[i].textContent);
      const add = detail.querySelector('[data-add]');
      add.dataset.add = id;
      add.textContent = item.querySelector('strong').textContent + ' · 加入购物车';
    }
    target.dataset.route = id;
    if (!target.open) target.showModal();
    target.scrollTop = 0;
  }
  page.querySelectorAll('.collection-tile a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) {
        history.pushState({ openedHere: link.hash }, '', link.hash);
      }
      syncDialog();
    });
  });
  page.querySelectorAll('.collection-dialog').forEach(dialog => {
    dialog.querySelector('.collection-close').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open || !dialog.dataset.route || location.hash.slice(1) !== dialog.dataset.route) return;
      // 直接分享进来的链接只清除锚点，不能把访客带回上一个网站。
      if (history.state?.openedHere === location.hash) history.back();
      else history.replaceState(null, '', location.href.split('#')[0]);
    });
  });
  window.addEventListener('hashchange', syncDialog);
  window.addEventListener('pageshow', syncDialog);
  syncDialog();
  if (!detail) return;

  // 只在本地保存每件商品的数量，金额和名称以当前页面为准。
  const key = 'tail-letter-cart';
  const cart = page.querySelector('.cart');
  const feedback = cart.querySelector('.cart-feedback');
  const goods = items.map(item => {
    const id = item.dataset.item;
    const name = item.querySelector('h2').textContent;
    const price = Number(item.querySelector('strong span').textContent);
    const row = page.querySelector('#cart-item').content.firstElementChild.cloneNode(true);
    row.querySelector('img').src = item.querySelector('img').src;
    row.querySelector('h3').textContent = name;
    row.querySelector('span').textContent = '¥' + price;
    row.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-label', button.getAttribute('aria-label') + name);
      button.onclick = () => {
        const change = Number(button.dataset.change);
        const product = goods.find(entry => entry.id === id);
        changeCart(() => {
          if (!product.qty) return;
          product.qty = change ? Math.min(99, Math.max(1, product.qty + change)) : 0;
          if (!product.qty) cart.querySelector('.cart-continue').focus();
        });
      };
    });
    cart.querySelector('.cart-list').append(row);
    return { id, name, price, qty: 0, row };
  });

  function renderCart() {
    let total = 0;
    let count = 0;
    goods.forEach(({ price, qty, row }) => {
      row.hidden = !qty;
      row.querySelector('output').textContent = qty;
      row.querySelector('[data-change="-1"]').disabled = qty <= 1;
      row.querySelector('[data-change="1"]').disabled = qty >= 99;
      count += qty;
      total += price * qty;
    });
    page.querySelector('.cart-count').textContent = count;
    cart.querySelector('.cart-summary').hidden = !count;
    cart.querySelector('.cart-summary strong').textContent = '¥' + total;
    feedback.hidden = !!count;
    feedback.textContent = '购物车还是空的，去挑件好物吧。';
  }

  // 读取和渲染不写回，防止标签页互相触发 storage 事件。
  let persistent = true;
  function readCart() {
    if (!persistent) return;
    let raw;
    try { raw = localStorage.getItem(key); }
    catch { persistent = false; return; }
    let saved;
    try { saved = JSON.parse(raw); }
    catch { saved = null; }
    goods.forEach(product => {
      const qty = saved?.[product.id];
      product.qty = Number.isInteger(qty) ? Math.min(99, Math.max(0, qty)) : 0;
    });
  }
  function syncCart() {
    readCart();
    renderCart();
  }
  function changeCart(change) {
    function applyChange() {
      readCart();
      const message = change();
      if (persistent) {
        const counts = Object.fromEntries(goods.map(product => [product.id, product.qty]));
        try { localStorage.setItem(key, JSON.stringify(counts)); }
        catch { persistent = false; }
      }
      renderCart();
      if (message) {
        feedback.hidden = false;
        feedback.textContent = message;
      }
    }
    // 同一站点的标签页串行更新；不支持 Web Locks 时仍先读取最新数量。
    if (navigator.locks && persistent) {
      navigator.locks.request(key, applyChange).catch(error => {
        if (error.name === 'SecurityError') applyChange();
        else throw error;
      });
    } else applyChange();
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) syncCart();
  });
  window.addEventListener('pageshow', syncCart);

  page.querySelectorAll('[data-add]').forEach(button => {
    button.onclick = () => {
      const product = goods.find(entry => entry.id === button.dataset.add);
      if (detail.open) detail.close();
      changeCart(() => {
        if (product.qty >= 99) return toast('每件好物最多添加 99 件');
        product.qty += 1;
        toast(product.name + '已加入购物车');
      });
    };
  });
  page.querySelector('.cart-launch').onclick = () => {
    syncCart();
    cart.showModal();
    cart.scrollTop = 0;
  };
  cart.querySelector('.cart-continue').onclick = () => cart.close();
  cart.querySelector('.cart-summary button').onclick = () => {
    const displayed = goods.map(product => product.qty);
    changeCart(() => {
      if (goods.some((product, i) => product.qty !== displayed[i])) {
        return '购物车已更新，请核对后再结账';
      }
      const total = goods.reduce((sum, product) => sum + product.qty * product.price, 0);
      if (!total) return;
      goods.forEach(product => product.qty = 0);
      cart.querySelector('.cart-continue').focus();
      return '已完成模拟结账，合计 ¥' + total + '。未实际扣款。';
    });
  };
  syncCart();
})();

// 不同页面只共享宠物编号。返回上一页时同步邮票和收藏筛选。
(() => {
  const hearts = document.querySelectorAll('[data-favorite]');
  if (!hearts.length) return;
  const key = 'tail-letter-favorites';
  let ids = new Set();

  function paint() {
    hearts.forEach(button => {
      button.setAttribute('aria-pressed', ids.has(button.dataset.favorite));
    });
    document.dispatchEvent(new Event('favoriteschange'));
  }

  function read() {
    try {
      ids = new Set(JSON.parse(localStorage.getItem(key) || '[]'));
    } catch {
      // 无法读取本地存储时保留当前页面内的选择。
    }
    paint();
  }

  hearts.forEach(button => button.addEventListener('click', () => {
    const id = button.dataset.favorite;
    const add = !ids.has(id);
    if (add) ids.add(id);
    else ids.delete(id);
    let message = add ? '已放入我的收藏' : '已取消收藏';
    try {
      localStorage.setItem(key, JSON.stringify([...ids]));
    } catch {
      message += '（仅在本页有效）';
    }
    paint();
    toast(message);
  }));
  window.addEventListener('storage', read);
  window.addEventListener('pageshow', read);
  read();
})();
