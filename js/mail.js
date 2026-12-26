(() => {
  const q = selector => document.querySelector(selector);
  const root = document.documentElement;
  const moon = q('#moon');
  function theme() {
    const night = root.classList.contains('night');
    moon.textContent = night ? '☀' : '☾';
    moon.title = night ? '切换日间模式' : '切换夜间模式';
    moon.setAttribute('aria-pressed', String(night));
    root.dataset.bsTheme = night ? 'dark' : 'light';
  }
  theme();
  moon.onclick = () => {
    root.classList.toggle('night');
    theme();
    try { localStorage.setItem('tail-night',root.classList.contains('night') ? '1' : '0'); } catch {}
  };
  document.addEventListener('click',e => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !e.detail) return;
    const heart = e.target.closest('[data-favorite]');
    if (heart && heart.getAttribute('aria-pressed') !== 'true') return;
    if (!heart && e.target.closest('a,input,select,textarea,label')) return;
    const el = document.createElement('span');
    el.className = 'footprint';
    el.setAttribute('aria-hidden','true');
    if (heart) el.textContent = '♥';
    el.style.left = e.clientX + 'px';
    el.style.top = e.clientY + 'px';
    document.body.append(el);
    setTimeout(() => el.remove(),700);
  });
  const save = q('.save-card');
  if (!save) return;
  const names = ['布丁','奶糖','卷卷','团子','小麦','橙子','云朵','墨点'];
  const letters = [
    '球滚到了你的脚边。我明明追得上，可我想等你把它扔回来。',
    '窗台上有一小块暖暖的阳光。我往旁边挪了挪，给你留了一半。',
    '你的袜子在我的玩具篮里。别笑，喜欢的东西我都放在一起。',
    '今天你弹错了一个音。我听见啦，还是把呼噜声和了上去。',
    '回家的路上我走得特别慢。再多闻一朵小花，就能多陪你一会儿。',
    '纸箱里只够装下一只猫。我把尾巴伸到外面，方便你找到我。',
    '昨晚的故事我没听完。今天可以从你打哈欠的那一页重新讲吗？',
    '羽毛落到你肩上时，我收起了爪子。你看，我也会轻轻地拥抱。'
  ];
  const now = new Date();
  const today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / 86400000 % 8;
  let id = today;
  if (q('#stamp')) {
    function render() {
      q('#stamp').src = 'images/pet-' + (id+1) + '.jpg';
      q('#sender').textContent = names[id] + '写给你的信';
      q('#words').textContent = letters[id];
      q('#postdate').textContent = (id === today ? '每日来信' : '缘分签') + '  /  ' + (now.getMonth()+1) + ' 月 ' + now.getDate() + ' 日';
      q('#meet').href = 'detail.html?pet=' + (id+1);
      q('#meet').textContent = '去见' + names[id];
      q('#draw').textContent = id === today ? '抽缘分签' : '回到今日来信';
    }
    q('#draw').onclick = () => {
      id = id === today ? (today + 1 + Math.floor(Math.random()*7)) % 8 : today;
      render();
    };
    render();
  } else id = Number(q('.pet-profile [data-favorite]').dataset.favorite)-1;
  save.onclick = async () => {
    const photo = new Image();
    photo.src = 'images/pet-' + (id+1) + '.jpg';
    const n = id;
    try {
      await photo.decode();
      const c = document.createElement('canvas');
      c.width = 900; c.height = 1140;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#faf6eb'; ctx.fillRect(0,0,900,1140);
      const side = Math.min(photo.width,photo.height);
      ctx.drawImage(photo,(photo.width-side)/2,(photo.height-side)/2,side,side,90,70,720,720);
      ctx.fillStyle = '#ae4515'; ctx.font = 'bold 36px sans-serif';
      ctx.fillText(names[n] + ' 的来信',90,858);
      ctx.font = 'bold 22px Georgia'; ctx.fillText('TAIL  LETTER    /    0'+(n+1),560,853);
      ctx.font = '32px sans-serif'; ctx.fillStyle = '#402818';
      let line = '', y = 932;
      for (const ch of letters[n]) {
        if (ctx.measureText(line+ch).width > 710 && !'，。？'.includes(ch)) {
          ctx.fillText(line,90,y); y += 54; line = '';
        }
        line += ch;
      }
      ctx.fillText(line,90,y);
      const a = document.createElement('a');
      a.download = '尾巴来信-'+names[n]+'.png';
      a.href = c.toDataURL(); a.click();
    } catch { toast('明信片未能生成，请在网站上重新打开后再试。'); }
  };
})();
