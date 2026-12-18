(() => {
  'use strict';

  const cfg = window.BALADENT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const icon = (id) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'ico');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  };
  const external = (a) => Object.assign(a, { target: '_blank', rel: 'noopener' });
  const waLink = (text) => `https://wa.me/${cfg.phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;

  /* ---------- Время Бишкека (UTC+6), не зависит от настроек телефона ---------- */
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const OPEN = toMin(cfg.open);
  const CLOSE = toMin(cfg.close);
  const bishkekMinutes = () => {
    const d = new Date(Date.now() + 6 * 3600e3);
    return d.getUTCHours() * 60 + d.getUTCMinutes();
  };

  const showStatus = () => {
    const min = bishkekMinutes();
    const isOpen = min >= OPEN && min < CLOSE;
    const box = $('[data-status]');
    box.classList.toggle('is-open', isOpen);
    box.classList.toggle('is-closed', !isOpen);
    $('[data-status-text]').textContent = isOpen
      ? `Сейчас открыто до ${cfg.close}`
      : `Сейчас закрыто, откроемся в ${cfg.open}`;
  };
  showStatus();
  setInterval(showStatus, 30000);
  document.addEventListener('visibilitychange', () => document.hidden || showStatus());

  /* ---------- Контакты и ссылки из настроек ---------- */
  const links = {
    map: cfg.map,
    instagram: cfg.instagram,
    phone: 'tel:' + cfg.phone,
    whatsapp: waLink(cfg.hello),
    book: waLink(cfg.book)
  };
  $$('[data-link]').forEach((a) => {
    const key = a.dataset.link;
    if (links[key]) a.href = links[key];
    if (key === 'site' && cfg.site) external(a).href = cfg.site;
  });
  const texts = { phone: cfg.phoneText, hours: `${cfg.open}–${cfg.close}`, site: cfg.site ? 'Наш сайт' : 'О клинике' };
  $$('[data-text]').forEach((n) => { n.textContent = texts[n.dataset.text]; });

  /* ---------- Визитка для телефонной книги ---------- */
  const vcard = [
    'BEGIN:VCARD', 'VERSION:3.0',
    'N:;BALADENT;;;', 'FN:BALADENT детская стоматология', 'ORG:BALADENT',
    `TEL;TYPE=WORK,VOICE:${cfg.phone}`,
    'ADR;TYPE=WORK:;;ул. Панфилова\\, 145;Бишкек;;;Кыргызстан',
    `URL:${cfg.instagram}`,
    `NOTE:Ежедневно ${cfg.open}–${cfg.close}`,
    'END:VCARD', ''
  ].join('\r\n');
  const save = $('[data-vcard]');
  save.href = URL.createObjectURL(new Blob([vcard], { type: 'text/vcard;charset=utf-8' }));
  save.download = 'BALADENT.vcf';

  /* ---------- Услуги и цены ---------- */
  const NO_PRICE = 'Уточнить стоимость';

  cfg.services.forEach((s) => {
    const price = s.price.trim();

    const btn = external(el('a', {
      className: 'service__btn',
      textContent: 'Записаться',
      href: waLink(`${cfg.book} Услуга: ${s.name}.`)
    }));
    btn.setAttribute('aria-label', `Записаться: ${s.name}`);
    const card = el('article', { className: 'service' },
      icon('s-' + s.icon),
      el('div', {}, el('h3', { textContent: s.name }), el('p', { textContent: s.text })),
      el('div', { className: 'service__foot' },
        el('span', { className: 'service__price', textContent: price || NO_PRICE }), btn));
    card.dataset.reveal = '';
    $('[data-services]').append(card);

    const cells = [el('span', { textContent: s.name }), el('span', { textContent: price || NO_PRICE })];
    const row = price
      ? el('div', { className: 'price' }, ...cells)
      : external(el('a', {
          className: 'price',
          href: waLink(`Здравствуйте! Подскажите, пожалуйста, стоимость услуги «${s.name}» в BALADENT.`)
        }, ...cells));
    $('[data-prices]').append(el('li', {}, row));
  });
  // Пометка DEMO исчезает, когда заполнены все цены
  $('[data-demo]').hidden = cfg.services.every((s) => s.price.trim());

  /* ---------- Галерея ---------- */
  const viewer = $('#viewer');
  const photos = $$('[data-gallery] a');
  let current = 0;

  const show = (i) => {
    current = (i + photos.length) % photos.length;
    const alt = $('img', photos[current]).alt;
    const img = $('[data-view-img]');
    img.src = photos[current].href;
    img.alt = alt;
    $('[data-view-cap]').textContent = `${alt}. Демонстрационное фото`;
    $('[data-view-num]').textContent = `${current + 1} из ${photos.length}`;
  };
  photos.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    show(i);
    viewer.showModal();
  }));
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => show(current + Number(b.dataset.step))));
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  let startX = null;
  viewer.addEventListener('touchstart', (e) => { startX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  viewer.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });

  /* ---------- Закрытие окон: крестик и нажатие на фон ---------- */
  $$('dialog').forEach((d) => {
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
    d.addEventListener('mousedown', (e) => { if (e.target === d) d.close(); });
  });

  /* ---------- Шапка и появление секций ---------- */
  const header = $('.header');
  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 60);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const blocks = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    }), { rootMargin: '0px 0px -6% 0px' });
    blocks.forEach((b) => io.observe(b));
  } else {
    blocks.forEach((b) => b.classList.add('is-in'));
  }
})();
