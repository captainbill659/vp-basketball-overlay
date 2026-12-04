const sponsorModes = {warmups: 'Warmup', timeout: 'Timeout', halftime: 'Halftime'};
let sponsorStatusTimer;
let nextTimeoutSponsor = 0;

function sponsorSlides(list) {
  return list.map(({name, logo, display}) => ({
    name: display === 'logo' ? '' : name || '',
    logo: display === 'name' ? '' : logo || ''
  }));
}

function makeSponsorBanner(mode, slides) {
  if (mode === 'game') return null;
  if (!slides.length) throw Error('Open the Scoring Controller to sync the sponsor list.');
  const timeoutIndex = mode === 'timeout' ? nextTimeoutSponsor++ % slides.length : 0;
  const startedAt = Date.now();
  return {
    mode, timeoutIndex, startedAt,
    expiresAt: startedAt + (mode === 'timeout' ? 15000 : 1800000),
    slides: mode === 'timeout' ? [slides[timeoutIndex]] : slides
  };
}

function watchSponsorChannel(db, channel, render) {
  db.ref('.info/connected').on('value', snapshot => {
    channel.connected = snapshot.val() === true;
    render();
  });
  db.ref('liveScore/sponsor').on('value', snapshot => {
    channel.banner = snapshot.val();
    render();
  });
}

function renderSponsorButtons(buttons, status, banner) {
  clearTimeout(sponsorStatusTimer);
  const remaining = Number(banner?.expiresAt || 0) - Date.now();
  const mode = remaining > 0 ? banner.mode : 'game';
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button.dataset.sponsorMode === mode));
  }
  status.textContent = mode === 'game' ? 'Sponsor banner off' : sponsorModes[mode] + ' ad showing';
  if (remaining > 0) {
    sponsorStatusTimer = setTimeout(() => renderSponsorButtons(buttons, status, banner), remaining + 20);
  }
}
