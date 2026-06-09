const notLoggedInState = document.getElementById('notLoggedIn');
const loggedInState = document.getElementById('loggedIn');
const loadingState = document.getElementById('loading');
const openChefMindBtn = document.getElementById('openChefMind');
const saveRecipeBtn = document.getElementById('saveRecipe');
const statusDiv = document.getElementById('status');
const currentUrlDiv = document.getElementById('currentUrl');
const userNameDiv = document.getElementById('userName');
const userEmailDiv = document.getElementById('userEmail');
const userInitialsDiv = document.getElementById('userInitials');
const editUrlBtn = document.getElementById('editUrlBtn');
const urlEditContainer = document.getElementById('urlEditContainer');
const urlInput = document.getElementById('urlInput');
const saveUrlBtn = document.getElementById('saveUrlBtn');
const cancelUrlBtn = document.getElementById('cancelUrlBtn');
const logoutBtn = document.getElementById('logoutBtn');
const progressSteps = document.getElementById('progressSteps');

let currentTabUrl = '';
let user = null;

document.addEventListener('DOMContentLoaded', async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tabs[0]) {
    currentTabUrl = tabs[0].url;
    updateUrlDisplay();
  }

  await checkAuth();
  setupUrlEditHandlers();
});

function updateUrlDisplay() {
  if (!currentTabUrl) return;

  if (currentTabUrl.length > 50) {
    currentUrlDiv.textContent = currentTabUrl.substring(0, 47) + '...';
  } else {
    currentUrlDiv.textContent = currentTabUrl;
  }
  currentUrlDiv.title = currentTabUrl;
}

function showUrlEdit() {
  urlInput.value = currentTabUrl;
  const urlDisplayWrapper = currentUrlDiv.parentElement;
  if (urlDisplayWrapper && urlDisplayWrapper.classList.contains('url-display-wrapper')) {
    urlDisplayWrapper.classList.add('hidden');
  }
  urlEditContainer.classList.remove('hidden');
  urlInput.focus();
  urlInput.select();
}

function hideUrlEdit() {
  urlEditContainer.classList.add('hidden');
  const urlDisplayWrapper = currentUrlDiv.parentElement;
  if (urlDisplayWrapper && urlDisplayWrapper.classList.contains('url-display-wrapper')) {
    urlDisplayWrapper.classList.remove('hidden');
  }
}

function isValidUrl(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

function setupUrlEditHandlers() {
  editUrlBtn.addEventListener('click', showUrlEdit);

  saveUrlBtn.addEventListener('click', () => {
    const newUrl = urlInput.value.trim();

    if (!newUrl) {
      showStatus('URL cannot be empty.', 'error');
      return;
    }

    if (!isValidUrl(newUrl)) {
      showStatus('Please enter a valid URL (must start with http:// or https://).', 'error');
      return;
    }

    currentTabUrl = newUrl;
    updateUrlDisplay();
    hideUrlEdit();
    showStatus('URL updated successfully.', 'success');
  });

  cancelUrlBtn.addEventListener('click', hideUrlEdit);

  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveUrlBtn.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelUrlBtn.click();
    }
  });
}

async function checkAuth() {
  try {
    showLoading();

    const response = await chrome.runtime.sendMessage({ action: 'checkAuth' });

    if (response && response.authenticated && response.user) {
      user = response.user;
      showLoggedInState();
      displayUserInfo(user);
    } else {
      showNotLoggedInState();
    }
  } catch (_) {
    showNotLoggedInState();
  }
}

function displayUserInfo(userData) {
  userNameDiv.textContent = userData.displayName || 'User';
  userEmailDiv.textContent = userData.emails?.[0]?.value || '';

  const initials = (userData.displayName || 'U')
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  userInitialsDiv.textContent = initials;
}

function showLoading() {
  loadingState.classList.remove('hidden');
  notLoggedInState.classList.add('hidden');
  loggedInState.classList.add('hidden');
}

function showNotLoggedInState() {
  loadingState.classList.add('hidden');
  notLoggedInState.classList.remove('hidden');
  loggedInState.classList.add('hidden');
}

function showLoggedInState() {
  loadingState.classList.add('hidden');
  notLoggedInState.classList.add('hidden');
  loggedInState.classList.remove('hidden');
}

function showStatus(message, type = 'info') {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  statusDiv.classList.remove('hidden');

  if (type === 'success') {
    setTimeout(() => statusDiv.classList.add('hidden'), 3000);
  }
}

function getFrontendUrlWithUtm() {
  const sep = CONFIG.FRONTEND_URL.includes('?') ? '&' : '?';
  return `${CONFIG.FRONTEND_URL}${sep}utm_source=extension&utm_medium=chrome_extension`;
}

openChefMindBtn.addEventListener('click', () => {
  chrome.tabs.create({ url: getFrontendUrlWithUtm() });
});

logoutBtn.addEventListener('click', async () => {
  try {
    logoutBtn.disabled = true;

    const response = await chrome.runtime.sendMessage({ action: 'logout' });

    user = null;
    showNotLoggedInState();

    if (response && response.success) {
      showStatus('Signed out successfully.', 'success');
    } else {
      showStatus('Signed out locally.', 'info');
    }
  } catch (_) {
    user = null;
    showNotLoggedInState();
    showStatus('Signed out locally.', 'info');
  } finally {
    logoutBtn.disabled = false;
  }
});

saveRecipeBtn.addEventListener('click', async () => {
  if (!currentTabUrl) {
    showStatus('No URL found. Please refresh the page.', 'error');
    return;
  }

  if (!currentTabUrl.startsWith('http://') && !currentTabUrl.startsWith('https://')) {
    showStatus('Invalid URL. Please navigate to a valid webpage.', 'error');
    return;
  }

  if (!user) {
    showStatus('Please sign in to save recipes.', 'error');
    return;
  }

  try {
    saveRecipeBtn.disabled = true;
    saveRecipeBtn.innerHTML = `
      <div class="spinner" style="width: 16px; height: 16px; border-width: 2px; margin: 0;"></div>
      <span>Processing...</span>
    `;
    statusDiv.classList.add('hidden');
    progressSteps.classList.remove('hidden');

    updateProgressStep(1, 'active');
    updateProgressStep(1, 'completed');
    updateProgressStep(2, 'active');

    const response = await chrome.runtime.sendMessage({
      action: 'saveRecipe',
      url: currentTabUrl
    });

    if (response && response.success) {
      updateProgressStep(2, 'completed');
      updateProgressStep(3, 'active');
      updateProgressStep(3, 'completed');

      setTimeout(() => {
        progressSteps.classList.add('hidden');
        resetProgressSteps();
      }, 1000);

      showStatus('Recipe saved successfully!', 'success');
      saveRecipeBtn.innerHTML = `
        <svg class="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        <span>Saved!</span>
      `;

      setTimeout(() => {
        saveRecipeBtn.innerHTML = `
          <svg class="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span>Save Recipe</span>
        `;
        saveRecipeBtn.disabled = false;
      }, 2000);
    } else {
      progressSteps.classList.add('hidden');
      resetProgressSteps();
      throw new Error(response?.error || 'Failed to save recipe');
    }
  } catch (error) {
    progressSteps.classList.add('hidden');
    resetProgressSteps();
    showStatus(error.message || 'Failed to save recipe. Please try again.', 'error');
    saveRecipeBtn.disabled = false;
    saveRecipeBtn.innerHTML = `
      <svg class="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
      </svg>
      <span>Save Recipe</span>
    `;
  }
});

function updateProgressStep(stepNumber, status) {
  const step = document.getElementById(`step${stepNumber}`);
  if (!step) return;

  const indicator = step.querySelector('.step-indicator');
  step.className = `progress-step ${status}`;

  if (status === 'active') {
    indicator.innerHTML = '<div class="spinner" style="width: 12px; height: 12px; border-width: 2px;"></div>';
  } else if (status === 'completed') {
    indicator.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>';
  } else {
    indicator.innerHTML = '';
  }
}

function resetProgressSteps() {
  for (let i = 1; i <= 3; i++) {
    const step = document.getElementById(`step${i}`);
    if (step) {
      step.className = 'progress-step';
      step.querySelector('.step-indicator').innerHTML = '';
    }
  }
}
