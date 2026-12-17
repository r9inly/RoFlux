document.addEventListener('DOMContentLoaded', function() {

  const links = {
    'settings-link': 'https://www.roblox.com/my/account?roflux=info#!/info',
    'github-link': 'https://github.com/r9inly/RoFlux'
  };


  function addLinkListener(id, url) {
    const element = document.getElementById(id);
    if (element) {
      element.addEventListener('click', () => chrome.tabs.create({ url }));
    }
  }

  for (const id in links) {
    addLinkListener(id, links[id]);
  }

  const versionLabel = document.getElementById('version-label');
  if (versionLabel) {
    versionLabel.textContent = `v${chrome.runtime.getManifest().version}`;
  }

  const updateLink = document.getElementById('update-link');
  const updateText = document.getElementById('update-link-text');
  function showUpdate(info) {
    if (!info || !info.updateAvailable || !updateLink) return;
    updateText.textContent = `Update to v${info.latest}`;
    updateLink.hidden = false;
    updateLink.onclick = (event) => {
      event.preventDefault();
      chrome.tabs.create({ url: info.releaseUrl });
    };
  }
  chrome.storage.local.get('roflux_update_info', (stored) => {
    showUpdate(stored.roflux_update_info);
  });
  chrome.runtime.sendMessage({ action: 'roflux:checkForUpdate' }, (info) => {
    void chrome.runtime.lastError;
    showUpdate(info);
  });
});