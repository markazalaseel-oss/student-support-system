// Feature 1: Ticket submission (Jira epic "Ticket Submission")
App.addView({
  id: 'submit',
  label: 'New ticket',
  roles: ['student'],
  async render(main) {
    const categories = await Api.get('/tickets/categories');

    main.innerHTML = `
      <h1>Submit a support ticket</h1>
      <form class="card form" novalidate>
        <label>Subject
          <input name="subject" maxlength="120" required>
        </label>
        <label>Category
          <select name="category" required>
            <option value="">Choose a category</option>
            ${categories.map(c => `<option>${App.esc(c)}</option>`).join('')}
          </select>
        </label>
        <label>Description
          <textarea name="description" rows="6" maxlength="5000" required></textarea>
        </label>
        <p class="error" hidden></p>
        <button type="submit">Submit ticket</button>
      </form>
      <div class="confirmation"></div>`;

    const form = main.querySelector('form');
    const error = main.querySelector('.error');
    const button = form.querySelector('button');

    function showError(message) {
      error.textContent = message;
      error.hidden = false;
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const subject = form.elements.subject.value.trim();
      const category = form.elements.category.value;
      const description = form.elements.description.value.trim();

      if (!subject || !category || !description) {
        showError('Please fill in the subject, category and description.');
        return;
      }

      button.disabled = true; // stops a double click from creating two tickets
      try {
        const ticket = await Api.post('/tickets', { subject, category, description });
        form.reset();
        error.hidden = true;

        const link = App.hasView('ticket') ? ` <a href="#/ticket/${ticket.id}">View ticket</a>` : '';
        main.querySelector('.confirmation').innerHTML = `
          <div class="notice success" role="status">
            Your ticket was created. Ticket ID: <strong>${ticket.code}</strong>.
            Keep this ID to follow up on your request.${link}
          </div>`;
      } catch (err) {
        showError(err.message);
      } finally {
        button.disabled = false;
      }
    });
  },
});
