// Feature 3: Communication thread (Jira epic "Communication Thread")
App.addTicketPanel(async (main, ticket) => {
  const comments = await Api.get(`/tickets/${ticket.id}/comments`);
  const section = document.createElement('section');
  section.className = 'card thread';

  const list = comments.length
    ? `<ol class="comments">${comments.map(c => {
        const side = c.authorRole === 'student' ? 'from-student' : 'from-staff';
        return `<li class="comment ${side}">
          <div class="comment-head">
            <strong>${App.esc(c.authorName)}</strong>
            <span class="muted">${App.roleLabel(c.authorRole)} &middot; ${App.formatDate(c.createdAt)}</span>
          </div>
          <p>${App.esc(c.body)}</p>
        </li>`;
      }).join('')}</ol>`
    : '<p class="empty">No messages yet.</p>';

  const form = ticket.status === 'Closed'
    ? '<p class="muted">This ticket is closed, so no new messages can be added.</p>'
    : `<form class="reply">
        <label for="reply-text">Add a message</label>
        <textarea id="reply-text" name="text" rows="3" maxlength="2000" required></textarea>
        <p class="error" hidden></p>
        <button type="submit">Send</button>
      </form>`;

  section.innerHTML = `<h2>Conversation</h2>${list}${form}`;

  section.querySelector('form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.target;
    const text = form.elements.text.value.trim();
    if (!text) return;

    const button = form.querySelector('button');
    const error = form.querySelector('.error');
    button.disabled = true;
    try {
      await Api.post(`/tickets/${ticket.id}/comments`, { body: text });
      await App.render();
    } catch (err) {
      error.textContent = err.message;
      error.hidden = false;
      button.disabled = false;
    }
  });

  main.append(section);
});
