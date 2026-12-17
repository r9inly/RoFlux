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
});