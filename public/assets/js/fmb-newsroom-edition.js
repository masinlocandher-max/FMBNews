(() => {
  const form = document.querySelector('[data-fmb-newsletter-form]');
  if (form) form.hidden = false;
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/news/sw.js', {scope:'/news/'}).catch(() => {});
    }, {once:true});
  }
})();
