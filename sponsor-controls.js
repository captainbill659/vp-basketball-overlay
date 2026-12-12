const sponsorModes = {warmups: 'Warmup', timeout: 'Timeout', halftime: 'Halftime'};
let sponsorStatusTimer;
let nextTimeoutSponsor = 0;

function sponsorSlides(list) {
  return list.map(({name, logo, display}) => ({
    name: display === 'logo' ? '' : name || '',
    logo: display === 'name' ? '' : logo || ''
  }));
}

function makeSponsorBanner(mode, slides, durationSeconds) {
  if (mode === 'game') return null;
  if (!slides.length) throw Error('Add or import sponsors in Sponsor Management.');
  const timeoutIndex = mode === 'timeout' ? nextTimeoutSponsor++ % slides.length : 0;
  const startedAt = Date.now();
  const defaults = {timeout:30,warmups:900,halftime:600};
  const seconds = Number(durationSeconds ?? defaults[mode]);
  if (!Number.isFinite(seconds) || seconds < 1 || seconds > 3600) throw Error('Choose a duration from 1 to 3600 seconds.');
  return {
    mode, timeoutIndex, startedAt,
    expiresAt: startedAt + seconds * 1000,
    slides: mode === 'timeout' ? [slides[timeoutIndex]] : slides
  };
}

function watchSponsorChannel(db, channel, render) {
  db.ref('.info/connected').on('value', snapshot => {
    channel.connected = snapshot.val() === true;
    render();
  });
  db.ref('liveScore/clearSponsorAt').on('value', snapshot => {
    channel.clearSponsorAt = snapshot.val();
    channel.banner = channel.rawBanner && Number(channel.rawBanner.startedAt||0)>Number(channel.clearSponsorAt||0) ? channel.rawBanner : null;
    render();
  });
  db.ref('liveScore/sponsor').on('value', snapshot => {
    channel.rawBanner = snapshot.val();
    channel.banner = channel.rawBanner && Number(channel.rawBanner.startedAt||0)>Number(channel.clearSponsorAt||0) ? channel.rawBanner : null;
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
  status.textContent = mode === 'game' ? 'Sponsor banner off' : sponsorModes[mode] + ' ad showing • ' + Math.floor(Math.ceil(remaining/1000)/60) + ':' + String(Math.ceil(remaining/1000)%60).padStart(2,'0');
  if (remaining > 0) {
    sponsorStatusTimer = setTimeout(() => renderSponsorButtons(buttons, status, banner), Math.min(remaining + 20, 1000));
  }
}
