// The only place that talks to the backend. nginx forwards /api to the
// backend container, so the same address works in every environment.
// Each request carries the id of the user chosen in the "Signed in as" menu,
// because the MVP has no real login yet.
const Api = (() => {
  let userId = '';

  async function request(method, path, body) {
    let response;
    try {
      response = await fetch('/api' + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-User-Id': userId },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error('Cannot reach the server. Check that the backend is running.');
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || `The server answered with status ${response.status}.`);
    return data;
  }

  return {
    setUser(id) { userId = id; },
    get: path => request('GET', path),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
  };
})();
