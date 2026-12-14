(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const groups = all('.family'), cards = all('article'), q = $('#query');
  const detail = $('#detail'), order = $('#order'), rows = $('#rows');
  const selected = new Map();
  const key = 'kamen-uz-v1';
  const lookup = id => cards.find(c => c.id === id);
  try {
    for (const [id, volume] of JSON.parse(localStorage.getItem(key) || '[]')) {
      if (lookup(id) && typeof volume === 'string') selected.set(id, volume.slice(0,120));
    }
  } catch {}
  function sync() {
    try { localStorage.setItem(key, JSON.stringify([...selected])); } catch {}
    $('#amount').textContent = selected.size;
    $('.mini span').textContent=selected.size;
    for (const el of all('.pick')) {
      const chosen = selected.has(el.dataset.id);
      el.setAttribute('aria-pressed', chosen);
      el.textContent = chosen ? 'В заявке' : 'В заявку';
      el.setAttribute('aria-label', (chosen ? 'В заявке, открыть список. ' : 'Добавить в заявку. ') + lookup(el.dataset.id).dataset.title);
    }
  }
  function elem(tag, content, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content) el.textContent = content;
    return el;
  }
  function pick(el, c) {
    el.dataset.id = c.id;
    el.onclick = () => {
      if (selected.has(c.id)) { showList(); return; }
      selected.set(c.id,'');
      sync();
      if (detail.open) showList();
    };
  }
  function showList() {
    if (detail.open) detail.close();
    rows.replaceChildren();
    $('#helper').textContent = selected.size ? 'Укажите количество и единицу измерения для каждой позиции.' : 'Выберите товары в каталоге или опишите задачу в комментарии.';
    $('#status').textContent = '';
    for (const [id,v] of selected) {
      const c = lookup(id), item = elem('div'), field = elem('input'), remove = elem('button','Убрать');
      field.placeholder = c.closest('#tiles,#panels') ? 'Площадь, м² и код' : 'Объем, размеры';
      if(c.closest('#backpacks')) field.placeholder='Цвет, количество';
      if(c.closest('#workwear')) field.placeholder='Размер, рост, шт.';
      if(c.closest('#appliances,#climate')) field.placeholder='Количество, шт.';
      field.setAttribute('aria-label','Количество и параметры. '+c.dataset.title);
      field.maxLength = 120;
      field.value = v;
      field.oninput = () => {selected.set(id, field.value);sync();};
      remove.setAttribute('aria-label','Убрать из заявки. '+c.dataset.title);
      remove.onclick = () => {selected.delete(id);sync();showList();};
      item.append(elem('span',c.dataset.title),field,remove);
      rows.append(item);
    }
    if (!order.open) { order.showModal();order.scrollTop = 0; }
  }
  function message() {
    const city = $('#city').value.trim(), note = $('#memo').value.trim();
    if (!selected.size && !note) {
      $('#status').textContent = 'Добавьте товары или опишите, что нужно рассчитать.';
      $('#memo').focus();return '';
    }
    const lines = ['Добрый день!','Прошу рассчитать поставку.',''];
    for (const [id,value] of selected) {
      const c = lookup(id);
      lines.push(c.dataset.title+(c.closest('#hardware') ? ', '+c.querySelector('.sub').textContent : '')+(value.trim() ? ', '+value.trim() : ''));
    }
    if (city) lines.push('','Город доставки: '+city);
    if (note) lines.push('',note);
    lines.push('','Уточните, пожалуйста, комплектацию и срок поставки.');
    return lines.join('\n');
  }
  $('#mail').onclick = () => {
    const body = message(); if (!body) return;
    const url = 'mailto:vtd.kamen@yandex.ru?subject='+encodeURIComponent('Заявка на поставку. ВТД Камень')+'&body='+encodeURIComponent(body);
    if (url.length > 1850) {$('#status').textContent = 'Для длинной заявки скачайте TXT и приложите файл к письму на vtd.kamen@yandex.ru.';return;}
    $('#status').textContent = 'Если почта не открылась, скопируйте заявку или скачайте файл.';
    location.href = url;
  };
  $('#copy').onclick = async () => {
    const body=message();if (!body) return;
    try {await navigator.clipboard.writeText(body);$('#status').textContent='Заявка скопирована.';}
    catch {const box=elem('textarea');box.value=body;$('#status').textContent='Скопируйте текст из поля ниже.';$('#status').append(box);box.select();}
  };
  $('#download').onclick = () => {
    const body=message();if (!body) return;
    const link=elem('a');
    link.href=URL.createObjectURL(new Blob(['\uFEFF',body],{type:'text/plain;charset=utf-8'}));
    link.download='Заявка на поставку. ВТД Камень.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
  function show(c,colors=false) {
    const box=$('#info'), text=elem('div','','desc'), photo=elem('img'), title=elem('h2',c.querySelector('h3').textContent);
    title.id='detailTitle';
    photo.src=c.querySelector('.view').href;photo.alt=title.textContent;
    if (c.closest('#hardware,#profiles,#tiles') || c.id==='primero') photo.className='object';
    if(c.closest('#backpacks')) photo.className='bag-photo';
    const btn=elem('button','В заявку','pick'), next=elem('button','К каталогу','back'), actions=elem('div','','send');
    pick(btn,c);next.onclick=()=>detail.close();
    text.append(title,c.querySelector('.sub').cloneNode(true),elem('p',c.querySelector('.notes').textContent));
    if(!c.classList.contains('example')) text.append(elem('p',c.closest('section').querySelector('.heading p').textContent));
    if(c.classList.contains('example')) {
      photo.className='appliance';
      text.append(elem('p','Изображение для примера. Внешний вид и комплектацию уточним при подборе.','illustration'));
    }
    actions.append(btn,next);text.append(actions);box.replaceChildren(photo,text);
    const palette=c.querySelector('.palette');
    if (palette) {
      const details=elem('details'), grid=elem('img'), link=elem('a');
      grid.src=palette.href;grid.alt='Образцы и коды моделей. '+c.dataset.title;
      link.href=palette.href;link.target='_blank';link.rel='noopener';link.title='Открыть палитру в полном размере';link.append(grid);
      details.append(elem('summary','Палитра и коды моделей'),link);details.open=true;box.append(details);
    }
    sync();detail.showModal();detail.scrollTop=0;
    if (colors) detail.scrollTop=box.querySelector('details').offsetTop;
  }
  const norm = s => s.toLowerCase().replaceAll('ё','е').replace(/[xх×]/g,'x').replace(/[^а-яa-z0-9]/g,'');
  const search = new Map(cards.map(c=>[c,norm([c.dataset.title,c.dataset.alt,c.querySelector('.notes').textContent,c.querySelector('.sub').textContent,c.closest('section').querySelector('h2').textContent,c.closest('#heat')?'отопительная техника':''].join(' '))]));

  const bagTypes = $('#backpacks .bag-types');
  const bagButtons = all('[data-bags]');
  for(const button of bagButtons) button.onclick=()=>{
    q.value='';
    filter('backpacks',button.dataset.bags);
    history.replaceState(null,'','#backpacks');
  };
  function filter(group,kind='all') {
    bagTypes.hidden=!!q.value.trim();
    for(const button of bagButtons) button.setAttribute('aria-pressed',button.dataset.bags===kind);

    const query=norm(q.value);let count=0;
    for(const c of cards) {
      const category = c.closest('.family').id;
      const matches = category === group || (group === 'climate' && category === 'heat');
      c.hidden = group ? !matches || (kind!=='all' && c.dataset.kind!==kind) : !search.get(c).includes(query);
      if (!c.hidden) count++;
    }
    for(const f of groups) f.hidden=!f.querySelector('article:not([hidden])');
    for(const link of all('[data-filter]')) {
      if (link.dataset.filter===group) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    $('#all').setAttribute('aria-pressed',!query && !group);
    $('#results').textContent='Показано '+count+' из '+cards.length;
    $('#empty').hidden=count>0;
  }
  function change(g,scroll=false) {
    q.value='';filter(g);
    history.replaceState(null,'','#'+(g||'catalog'));
    if(scroll) $('.tools').scrollIntoView();
  }
  for (const a of all('[data-filter]')) a.onclick=e=>{e.preventDefault();change(a.dataset.filter,true);};
  $('#all').onclick=()=>change('',true);
  $('.up').onclick=e=>{e.preventDefault();$('#catalog').scrollIntoView();};
  $('#clear').onclick=()=>{change('');q.focus();};
  q.oninput=()=>{filter('');history.replaceState(null,'','#catalog');};
  for (const c of cards) {
    pick(c.querySelector('.pick'),c);
    c.querySelector('.view').onclick=e=>{e.preventDefault();show(c);};
    c.querySelector('.more').onclick=()=>show(c);
    const pal=c.querySelector('.palette');
    if(pal)pal.onclick=e=>{e.preventDefault();show(c,true);};
  }
  for(const d of [detail,order]) {
    d.querySelector('.close').onclick=()=>d.close();
    d.addEventListener('click',e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
    });
  }
  for(const b of all('[data-list]'))b.onclick=showList;
  $('#order .back').onclick=()=>{order.close();$('#catalog').scrollIntoView();};
  const views=[['18-15-1','eco7000','AKFA 7000 ECO'],['17-12-0','panel-mat','Панели AKFA BUILD'],['1-23-0','andromeda','Радиатор Andromeda'],['8-3-0','bkf50','Остекление BKF 50']];
  views.splice(1,0,['workwear','work-suits','Спецодежда'],['fridge','refrigerators','Холодильники'],['washer','washing-machines','Стиральные машины'],['cooling','air-conditioners','Кондиционеры'],['boiler','heating-boilers','Отопительные котлы']);
  let slide=0;
  for(const b of all('[data-dir]')) b.onclick=()=>{
    slide=(slide+Number(b.dataset.dir)+views.length)%views.length;
    const [src,id,title]=views[slide];$('#scene').src='products/supplies/'+src+'.webp';$('#scene').alt=title;
    $('#sceneLink').href='#'+id;$('#sceneLink').textContent=title;
  };
  $('#sceneLink').onclick=e=>{e.preventDefault();show(lookup(views[slide][1]));};
  for(const x of all('[data-list],.actions,#gallery,#searchbar,.tools'))x.hidden=false;
  function route(){
    if(location.hash==='#catalog'){if(!$('#results').textContent) filter('');return;}
    const id=location.hash.slice(1), card=lookup(id);
    filter(groups.some(g=>g.id===id)?id:'');
    if(card)show(card);
  }
  sync();route();window.addEventListener('hashchange',route);
  if(location.hash && groups.some(g=>g.id===location.hash.slice(1))) {
    requestAnimationFrame(()=>document.getElementById(location.hash.slice(1)).scrollIntoView());
  }
})();
