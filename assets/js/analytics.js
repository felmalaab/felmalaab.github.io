(() => {
  'use strict';
  if (location.hostname !== 'felmalaab.github.io') return;
  const id = 'G-8ZS27Z5TNP';
  const consentKey = 'felmalaab-analytics-choice-v1';
  const disabled = 'ga-disable-' + id;
  let installed = false;
  let choice;
  try { choice = localStorage.getItem(consentKey); } catch (_) {}
  window[disabled] = choice !== 'allow';

  function install() {
    if (installed) return;
    installed = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: ''
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(tag);
  }

  const panel = document.createElement('section');
  const label = document.createElement('h2');
  const info = document.createElement('p');
  const buttons = document.createElement('div');
  const allow = document.createElement('button');
  const deny = document.createElement('button');
  const settings = document.querySelector('[data-analytics-settings]');
  panel.className = 'analytics-choice';
  panel.setAttribute('aria-labelledby', 'analytics-choice-title');
  label.id = 'analytics-choice-title';
  label.textContent = 'إحصاءات الزيارات';
  info.textContent = 'لو وافقت، هنستخدم Google Analytics لحساب الزيارات والصفحات اللي بتتفتح. مفيش تتبّع إعلاني. تقدر تغيّر اختيارك من أسفل الصفحة.';
  allow.type = deny.type = 'button';
  allow.textContent = 'السماح بالإحصاءات';
  deny.textContent = 'الرفض';
  buttons.append(allow, deny);
  panel.append(label, info, buttons);
  document.body.append(panel);
  panel.hidden = choice === 'allow' || choice === 'deny';
  if (settings) {
    settings.hidden = false;
    settings.addEventListener('click', () => { panel.hidden = false; deny.focus(); });
  }
  function save(next) {
    choice = next;
    try { localStorage.setItem(consentKey, next); } catch (_) {}
    window[disabled] = next !== 'allow';
    panel.hidden = true;
    if (next === 'allow') {
      install();
    } else if (installed) {
      document.cookie.split(';').map(part => part.trim().split('=')[0])
        .filter(name => name === '_ga' || name.startsWith('_ga_'))
        .forEach(name => {
          document.cookie = name + '=; Max-Age=0; Path=/';
          document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname;
        });
      location.reload();
    }
  }
  allow.addEventListener('click', () => save('allow'));
  deny.addEventListener('click', () => save('deny'));
  if (choice === 'allow') install();
})();
