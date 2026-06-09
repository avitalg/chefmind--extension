importScripts('config.js');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'checkAuth') {
    checkAuthStatus()
      .then(result => sendResponse(result))
      .catch(error => {
        sendResponse({ authenticated: false, error: error.message });
      });
    return true;
  }

  if (request.action === 'saveRecipe') {
    saveRecipe(request.url)
      .then(result => sendResponse(result))
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }

  if (request.action === 'logout') {
    logout()
      .then(result => sendResponse(result))
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    return true;
  }
});

async function checkAuthStatus() {
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}/api/me`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      mode: 'cors'
    });

    if (response.ok) {
      const user = await response.json();
      return { authenticated: true, user };
    }

    return { authenticated: false, error: 'Not authenticated' };
  } catch (error) {
    return { authenticated: false, error: error.message };
  }
}

async function saveRecipe(url) {
  const authCheck = await checkAuthStatus();
  if (!authCheck.authenticated) {
    throw new Error('Please sign in to ChefMind to save recipes.');
  }

  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    throw new Error('Invalid URL. Please make sure you are on a valid webpage.');
  }

  const response = await fetch(`${CONFIG.API_BASE_URL}/api/recipes/import`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
    mode: 'cors'
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to import recipe' }));
    throw new Error(errorData.error || `Failed to import recipe: ${response.statusText}`);
  }

  const recipe = await response.json();
  return { success: true, recipe };
}

async function logout() {
  try {
    await fetch(`${CONFIG.API_BASE_URL}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      mode: 'cors'
    });
  } catch (_) {
    // Network errors are ignored — local state is always cleared
  }

  return { success: true };
}
