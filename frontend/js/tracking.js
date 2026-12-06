// Feature 2: Status tracking & assignment (Jira epic "Status Tracking & Assignment")
(() => {
  const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

  const agents = () => App.users().filter(u => u.role === 'agent');

  const assigneeName = t =>
    t.assigneeId ? App.esc(t.assigneeName) : '<span class="muted">Not assigned yet</span>';

  function statusSelect(t) {
    return `<select data-action="status" data-id="${t.id}" aria-label="Status of ${t.code}">
      ${STATUSES.map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}
    </select>`;
  }

  function assignSelect(t) {
    return `<select data-action="assign" data-id="${t.id}" aria-label="Assignee of ${t.code}">
      <option value="">Unassigned</option>
      ${agents().map(a => `<option value="${a.id}" ${a.id === t.assigneeId ? 'selected' : ''}>${App.esc(a.name)}</option>`).join('')}
    </select>`;
  }

  // One handler for every status and assignee dropdown on the screen.
  function wireControls(main) {
    main.addEventListener('change', async event => {
      const { action, id } = event.target.dataset;
      if (action !== 'status' && action !== 'assign') return;

      event.target.disabled = true;
      try {
        if (action === 'status') {
          await Api.patch(`/tickets/${id}/status`, { status: event.target.value });
        } else {
          await Api.patch(`/tickets/${id}/assignee`, { agentId: event.target.value || null });
        }
        await App.render();
      } catch (error) {
        await App.render(); // put the dropdown back to the value the server has
        App.flash(error.message);
      }
    });
  }

  const COLUMNS = {
    id: { label: 'ID', cell: t => `<a href="#/ticket/${t.id}">${t.code}</a>` },
    subject: { label: 'Subject', cell: t => App.esc(t.subject) },
    category: { label: 'Category', cell: t => App.esc(t.category) },
    student: { label: 'Student', cell: t => App.esc(t.studentName) },
    status: { label: 'Status', cell: t => App.statusBadge(t.status) },
    statusEdit: { label: 'Status', cell: statusSelect },
    assignee: { label: 'Assigned to', cell: assigneeName },
    assignEdit: { label: 'Assigned to', cell: assignSelect },
    updated: { label: 'Last update', cell: t => App.formatDate(t.updatedAt) },
  };

  // The server already returns tickets newest first.
  function table(tickets, columns, emptyText) {
    if (!tickets.length) return `<p class="empty">${emptyText}</p>`;
    return `<div class="table-wrap"><table class="tickets">
      <thead><tr>${columns.map(c => `<th>${c.label}</th>`).join('')}</tr></thead>
      <tbody>${tickets.map(t => `<tr>${columns.map(c => `<td>${c.cell(t)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }

  // GET /tickets answers with the tickets this user's role may see.
  App.addView({
    id: 'my-tickets',
    label: 'My tickets',
    roles: ['student'],
    async render(main) {
      const mine = await Api.get('/tickets');
      main.innerHTML = '<h1>My tickets</h1>' + table(
        mine,
        [COLUMNS.id, COLUMNS.subject, COLUMNS.status, COLUMNS.assignee, COLUMNS.updated],
        'You have not submitted any tickets yet.'
      );
    },
  });

  App.addView({
    id: 'queue',
    label: 'My queue',
    roles: ['agent'],
    async render(main) {
      const mine = await Api.get('/tickets');
      main.innerHTML = '<h1>Tickets assigned to me</h1>' + table(
        mine,
        [COLUMNS.id, COLUMNS.subject, COLUMNS.category, COLUMNS.student, COLUMNS.statusEdit, COLUMNS.updated],
        'No tickets are assigned to you.'
      );
      wireControls(main);
    },
  });

  App.addView({
    id: 'all',
    label: 'All tickets',
    roles: ['manager'],
    async render(main, params) {
      const everything = await Api.get('/tickets');
      const unassigned = everything.filter(t => !t.assigneeId);
      const showUnassigned = params[0] === 'unassigned';

      main.innerHTML = `
        <h1>All tickets</h1>
        <p class="filters">
          <a href="#/all" class="${showUnassigned ? '' : 'active'}">All (${everything.length})</a>
          <a href="#/all/unassigned" class="${showUnassigned ? 'active' : ''}">Unassigned (${unassigned.length})</a>
        </p>` + table(
        showUnassigned ? unassigned : everything,
        [COLUMNS.id, COLUMNS.subject, COLUMNS.category, COLUMNS.student, COLUMNS.status, COLUMNS.assignEdit, COLUMNS.updated],
        showUnassigned ? 'Every ticket has an owner.' : 'No tickets yet.'
      );
      wireControls(main);
    },
  });

  App.addView({
    id: 'ticket',
    hidden: true,
    roles: ['student', 'agent', 'manager'],
    async render(main, [id], user) {
      let t;
      try {
        t = await Api.get(`/tickets/${encodeURIComponent(id ?? '')}`);
      } catch {
        main.innerHTML = '<p class="empty">This ticket does not exist or you do not have access to it.</p>';
        return;
      }

      main.innerHTML = `
        <p class="crumb"><a href="#/">&larr; Back</a></p>
        <h1><span class="muted">${t.code}</span> ${App.esc(t.subject)}</h1>
        <div class="card">
          <dl class="meta">
            <div><dt>Status</dt><dd>${user.role === 'agent' ? statusSelect(t) : App.statusBadge(t.status)}</dd></div>
            <div><dt>Assigned to</dt><dd>${user.role === 'manager' ? assignSelect(t) : assigneeName(t)}</dd></div>
            <div><dt>Category</dt><dd>${App.esc(t.category)}</dd></div>
            <div><dt>Student</dt><dd>${App.esc(t.studentName)}</dd></div>
            <div><dt>Created</dt><dd>${App.formatDate(t.createdAt)}</dd></div>
          </dl>
          <p class="description">${App.esc(t.description)}</p>
        </div>`;

      for (const panel of App.ticketPanels()) await panel(main, t, user);
      wireControls(main);
    },
  });
})();
