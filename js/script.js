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
  window.matchMedia('(min-width: 992px)').addEventListener('change', () => toggle(false));
  const top = document.querySelector('.to-top');
  window.addEventListener('scroll', () => { top.hidden = scrollY < 550; }, { passive: true });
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

// 首封来信随 HTML 一起显示，其余档案由详情链接中的编号选择。
(function () {
  const profile = document.querySelector('.pet-profile');
  if (!profile) return;
  const others = {
    2: {
      name: '奶糖', tags: ['布偶猫', '8 个月', '女孩', '喜欢晒太阳'], price: 3680,
      life: '蓝眼睛的布偶猫奶糖在窗边仰头看花',
      note: '我有点慢热。新朋友来时，我会先躲在靠垫后面看一会儿。等你不再盯着我看，我就会绕到身旁，闻一闻你的衣袖。',
      tip: '第一次见面，请在窗边给我留个位置。等我主动靠近，就轻轻挠挠下巴。梳子也可以带来，我喜欢边晒太阳边梳毛。'
    },
    3: {
      name: '卷卷', tags: ['贵宾犬', '5 个月', '女孩', '喜欢找玩具'], price: 2280,
      life: '卷卷趴在沙发上，前爪抱住毛线球',
      note: '我喜欢把玩具一件件放进小篮子，偶尔也会把你刚脱下的袜子收进去。每次听到夸奖，我都会抬起一只前爪等你击掌。',
      tip: '见面时带上一件小玩具吧。先让我看清它，再把它藏在布巾下面。陪我玩几轮就好，剩下的时间，我们可以一起坐着看窗外。'
    },
    4: {
      name: '团子', tags: ['英短猫', '10 个月', '男孩', '喜欢听音乐'], price: 2980,
      life: '团子把前爪搭在布篮的边缘',
      note: '我是一只银渐层，爱听轻轻的吉他声。你在客厅练琴的时候，我会在旁边找块软垫趴好，一直待到最后一个音符落下。',
      tip: '如果你也喜欢安静，可以坐在我的小垫子旁边。比起被人抱起来，我更喜欢自己选位置。也许没过多久，你就会发现腿上多了个我。'
    },
    5: {
      name: '小麦', tags: ['金毛犬', '7 个月', '男孩', '喜欢散步'], price: 3280,
      life: '小麦在毛毯上枕着前爪休息',
      note: '我一看到熟悉的朋友，就忍不住摇着尾巴凑过去。最近我在学着安静等候，可以坐在门边等你系好鞋带，再一起出门。',
      tip: '见面时，先让我在空地上闻闻周围的气味，再叫叫我的名字。等我回头看你时，我们就可以一前一后绕着小院走一圈。'
    },
    6: {
      name: '橙子', tags: ['橘白猫', '9 个月', '女孩', '喜欢钻纸箱'], price: 980,
      life: '橙子从软毯下探出脑袋',
      note: '在我眼里，每个纸箱都可以变成一间小屋。早晨我喜欢在屋里听鸟鸣，到了傍晚，就趴在窗口等那只会跳舞的羽毛玩具。',
      tip: '把逗猫棒在小窗口前慢慢晃一晃，等我出爪时记得让我抓住几次。忙完这一轮，我们就可以一起靠在纸箱边上打个盹。'
    },
    7: {
      name: '云朵', tags: ['比熊犬', '6 个月', '女孩', '喜欢听故事'], price: 1980,
      life: '云朵趴在毛绒兔子玩具旁边',
      note: '我是一只爱跟脚的小比熊。你起身去拿水，我也想陪着走几步。晚饭后的散步不用太赶，我还要和路边的老朋友打招呼。',
      tip: '第一次来见我时，带一块柔软的小毯子就好。坐好以后喊一声“云朵”，等我靠近了，我们就开始交换今天的小故事。'
    },
    8: {
      name: '墨点', tags: ['奶牛猫', '7 个月', '男孩', '喜欢追羽毛'], price: 880,
      life: '墨点蹲在阳光洒进来的窗台上',
      note: '客厅里最高的那层小平台是我的瞭望台。在那里，我能看到窗外的小鸟，也能看见你打开玩具抽屉时露出的一点羽毛。',
      tip: '你可以坐在地毯上，把羽毛棒慢慢贴着地面移动。我会从架子上跑下来找你。玩累了，我就把爪子收起来，安静地趴在你身边。'
    }
  };

  const large = profile.querySelector('.album-large img');
  const thumbnails = profile.querySelectorAll('figcaption button');
  const id = Number(new URLSearchParams(location.search).get('pet'));
  const pet = others[id];
  if (pet) {
    document.title = pet.name + '的来信 · 尾巴来信';
    profile.querySelector('.profile-nav a:last-child').href = 'detail.html?pet=' + (id % 8 + 1);
    profile.querySelector('.eyebrow').textContent = 'Tail letter · 0' + id + ' / 08';
    profile.querySelector('h1').textContent = pet.name;
    profile.querySelectorAll('.profile-tags li').forEach((tag, index) => { tag.textContent = pet.tags[index]; });
    const paragraphs = profile.querySelectorAll('.profile-letter section p');
    paragraphs[0].textContent = pet.note;
    paragraphs[1].textContent = pet.tip;
    profile.querySelector('.profile-meet strong').textContent = '¥' + pet.price;
    profile.querySelector('.profile-meet a').href = 'contact.html?service=meet&pet=' + encodeURIComponent(pet.name);
    const favorite = profile.querySelector('[data-favorite]');
    favorite.dataset.favorite = id;
    favorite.setAttribute('aria-label', '收藏' + pet.name);
    thumbnails.forEach((button, index) => {
      const image = button.querySelector('img');
      image.src = 'images/' + (index ? 'life-' : 'pet-') + id + '.jpg';
      image.alt = index ? pet.life : pet.tags[0] + pet.name + '的肖像';
    });
  }

  function showPhoto(button) {
    const photo = button.querySelector('img');
    large.src = photo.src;
    large.alt = photo.alt;
    thumbnails.forEach(item => item.setAttribute('aria-pressed', item === button));
  }

  thumbnails.forEach(button => button.addEventListener('click', () => showPhoto(button)));
  if (pet) showPhoto(thumbnails[0]);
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
  function readMore(id) {
    const story = document.getElementById(id);
    if (story && story.matches('.journal')) {
      story.showModal();
      story.scrollTop = 0;
      return;
    }
    const item = items.find(card => card.dataset.item === id);
    if (!item) return;
    detail.querySelector('img').src = item.querySelector('img').src;
    detail.querySelector('img').alt = item.querySelector('img').alt;
    detail.querySelector('h2').textContent = item.querySelector('h2').textContent;
    const notes = item.querySelectorAll('p');
    detail.querySelectorAll('p').forEach((p, i) => p.textContent = notes[i].textContent);
    const add = detail.querySelector('[data-add]');
    add.dataset.add = id;
    add.textContent = item.querySelector('strong').textContent + ' · 加入购物车';
    detail.showModal();
    detail.scrollTop = 0;
  }

  page.querySelectorAll('.collection-tile a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      readMore(link.hash.slice(1));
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
  });
  // 从首页进入时，用地址中的锚点找到对应商品或文章。
  if (location.hash) readMore(location.hash.slice(1));
  if (!detail) return;

  // 只在本地保存每件商品的数量，金额和名称以当前页面为准。
  const key = 'tail-letter-cart';
  const cart = page.querySelector('.cart');
  const feedback = cart.querySelector('.cart-feedback');
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    // 浏览器禁用本地存储时，本次浏览仍可使用购物车。
  }
  const goods = items.map(item => {
    const id = item.dataset.item;
    const name = item.querySelector('h2').textContent;
    const price = Number(item.querySelector('strong span').textContent);
    const qty = Number.isInteger(saved[id]) ? Math.min(99, Math.max(0, saved[id])) : 0;
    const row = page.querySelector('#cart-item').content.firstElementChild.cloneNode(true);
    row.querySelector('img').src = item.querySelector('img').src;
    row.querySelector('h3').textContent = name;
    row.querySelector('span').textContent = '¥' + price;
    row.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-label', button.getAttribute('aria-label') + name);
      button.onclick = () => {
        const change = Number(button.dataset.change);
        const product = goods.find(entry => entry.id === id);
        product.qty = change ? product.qty + change : 0;
        updateCart();
        if (!product.qty) cart.querySelector('.cart-continue').focus();
      };
    });
    cart.querySelector('.cart-list').append(row);
    return { id, name, price, qty, row };
  });

  function updateCart() {
    const counts = {};
    let total = 0;
    let count = 0;
    goods.forEach(({ id, price, qty, row }) => {
      row.hidden = !qty;
      row.querySelector('output').textContent = qty;
      row.querySelector('[data-change="-1"]').disabled = qty <= 1;
      row.querySelector('[data-change="1"]').disabled = qty >= 99;
      counts[id] = qty;
      count += qty;
      total += price * qty;
    });
    page.querySelector('.cart-count').textContent = count;
    cart.querySelector('.cart-summary').hidden = !count;
    cart.querySelector('.cart-summary strong').textContent = '¥' + total;
    feedback.hidden = !!count;
    feedback.textContent = '购物车还是空的，去挑件好物吧。';
    try {
      localStorage.setItem(key, JSON.stringify(counts));
    } catch {
      // 存储不可用时，继续使用内存中的数量。
    }
  }

  page.querySelectorAll('[data-add]').forEach(button => {
    button.onclick = () => {
      const product = goods.find(entry => entry.id === button.dataset.add);
      if (detail.open) detail.close();
      if (product.qty >= 99) return toast('每件好物最多添加 99 件');
      product.qty += 1;
      updateCart();
      toast(product.name + '已加入购物车');
    };
  });
  page.querySelector('.cart-launch').onclick = () => {
    feedback.textContent = '购物车还是空的，去挑件好物吧。';
    cart.showModal();
    cart.scrollTop = 0;
  };
  cart.querySelector('.cart-continue').onclick = () => cart.close();
  cart.querySelector('.cart-summary button').onclick = () => {
    const total = cart.querySelector('.cart-summary strong').textContent;
    goods.forEach(product => product.qty = 0);
    updateCart();
    feedback.textContent = '已完成模拟结账，合计 ' + total + '。未实际扣款。';
    cart.querySelector('.cart-continue').focus();
  };
  updateCart();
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
