# ChefMind Recipe Saver — Chrome Extension

A Manifest V3 Chrome extension that saves recipes from any website directly to your ChefMind collection.

## Features

- **One-click saving** — save a recipe from any page with a single click
- **Auth detection** — automatically checks if you're signed in to ChefMind
- **URL editing** — override the current page URL before saving
- **AI parsing** — the ChefMind API extracts and structures the recipe for you

## Installation (development)

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked** and select this `extension` folder
4. The ChefMind icon will appear in your toolbar

## Usage

1. Sign in to [chefmind.net](https://chefmind.net) in your browser
2. Navigate to any recipe page
3. Click the ChefMind extension icon
4. Click **Save Recipe**

## Configuration

All URLs live in `config.js`:

```javascript
const CONFIG = {
  API_BASE_URL: 'https://api.chefmind.net',
  FRONTEND_URL: 'https://chefmind.net'
};
```

## Permissions

| Permission | Purpose |
|---|---|
| `activeTab` | Read the current tab URL |
| `cookies` | Authenticate via session cookie |
| `host_permissions` (ChefMind domains) | Call the ChefMind API |

## Project structure

```
manifest.json     # Extension manifest (MV3)
config.js         # Shared API / frontend URLs
background.js     # Service worker — API calls, auth, logout
popup.html        # Popup UI
popup.css         # Popup styles
popup.js          # Popup logic
content.js        # Placeholder for future page-level enhancements
icons/            # Place icon16.png, icon48.png, icon128.png here
```

## Icons

The `icons/` folder expects three PNG files:

| File | Size | Used for |
|---|---|---|
| `icon16.png` | 16×16 | Toolbar |
| `icon48.png` | 48×48 | Extensions page |
| `icon128.png` | 128×128 | Chrome Web Store |

Copy `chefmind.png` from `vite-project/public/` and resize to the three sizes.  
Once added, register them in `manifest.json`:

```json
"icons": {
  "16":  "icons/icon16.png",
  "48":  "icons/icon48.png",
  "128": "icons/icon128.png"
},
"action": {
  "default_popup": "popup.html",
  "default_icon": {
    "16":  "icons/icon16.png",
    "48":  "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```
