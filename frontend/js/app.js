// App shell: who is signed in, the navigation bar, and a small hash router.
// Each feature file registers its own screens with App.addView(), so a feature
// can be added or removed by including or dropping its <script> tag.
const App = (() => {
  const USER_KEY = 'sst-current-user';
  const ROLE_LABELS = { student: 'Student', agent: 'Support agent', manager: 'Support manager' };
  const views = [];
  const ticketPanels = []; // extra sections other features add to the ticket page
  let users = [];

  function addView(view) {
    views.push(view);
  }

  function addTicketPanel(panel) {
    ticketPanels.push(panel);
  }

  function hasView(id) {
    return views.some(v => v.id === id);
  }

  // Remembering the chosen user is a convenience; private windows may block storage.
  function savedUserId() {
    try { return localStorage.getItem(USER_KEY); } catch { return null; }
  }

  function saveUserId(id) {
    try { localStorage.setItem(USER_KEY, id); } catch { /* not remembered, still works */ }
  }

  function currentUser() {
    return users.find(u => u.id === savedUserId()) || users[0];
  }

  async function render() {
    flash('');
    const user = currentUser();
    Api.setUser(user.id);

    const [id, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    const available = views.filter(v => v.roles.includes(user.role));
    const view = available.find(v => v.id === id) || available.find(v => !v.hidden);

    document.getElementById('nav').innerHTML = available
      .filter(v => !v.hidden)
      .map(v => `<a href="#/${v.id}" class="${v === view ? 'active' : ''}">${v.label}</a>`)
      .join('');

    // A fresh container each time, so event listeners from the previous screen go away with it.
    const section = document.createElement('section');
    document.getElementById('main').replaceChildren(section);
    if (!view) {
      section.innerHTML = '<p class="empty">Nothing here for this role yet.</p>';
      return;
    }

    section.innerHTML = '<p class="empty">Loading…</p>';
    try {
      await view.render(section, params, user);
    } catch (error) {
      section.innerHTML = `<p class="error">${esc(error.message)}</p>`;
    }
  }

  // Shows an error above the page, for actions that fail after the page has loaded.
  function flash(message) {
    const box = document.getElementById('flash');
    box.textContent = message;
    box.hidden = !message;
  }

  function esc(value) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(value ?? '').replace(/[&<>"']/g, c => map[c]);
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function statusBadge(status) {
    return `<span class="badge badge-${status.toLowerCase().replace(' ', '-')}">${esc(status)}</span>`;
  }

  function roleLabel(role) {
    return ROLE_LABELS[role] || '';
  }

  async function start() {
    try {
      users = await Api.get('/users');
    } catch (error) {
      document.getElementById('main').innerHTML = `<p class="error">${esc(error.message)}</p>`;
      return;
    }

    const select = document.getElementById('user-select');
    select.innerHTML = users
      .map(u => `<option value="${u.id}">${esc(u.name)} (${roleLabel(u.role)})</option>`)
      .join('');
    select.value = currentUser().id;
    select.addEventListener('change', () => {
      saveUserId(select.value);
      if (location.hash === '#/') render();
      else location.hash = '#/'; // land on the new role's home screen
    });

    window.addEventListener('hashchange', render);
    render();
  }

  document.addEventListener('DOMContentLoaded', start);

  return {
    addView,
    addTicketPanel,
    hasView,
    ticketPanels: () => ticketPanels,
    users: () => users,
    render,
    flash,
    esc,
    formatDate,
    statusBadge,
    roleLabel,
  };
})();
