// TONIGHT: from the second night on, something is different now and then
export const TWISTS = [{ n: '' },
  { n: 'LOW GRAVITY', t: 'THE MOON IS CLOSE TONIGHT\nLOW GRAVITY', g: .5 },
  { n: 'WEAK LAMPS', t: 'THE LAMPS ARE WEAK TONIGHT', lamp: .5 },
  { n: 'QUICK HANDS', t: 'YOU ARE FAST TONIGHT\nAND SO ARE THEY', run: 1.22, mon: 1.15 },
  { n: 'BIG EARS', t: 'EVERY SOUND ECHOES TONIGHT\nTHEY HEAR YOU BETTER', ear: 1.8 },
  { n: 'FOG', t: 'THERE IS FOG TONIGHT\nSTAY CLOSE', fog: 6 },
  { n: 'BAD POWER', t: 'THE POWER IS BAD TONIGHT', dark: 1 },
  { n: 'COMPANY', t: 'THEY BROUGHT A FRIEND TONIGHT', more: 1 }];
const FOR = { ESCAPE: [1, 2, 3, 4, 5, 6, 7], 'FEED GOB': [1, 2, 3, 4, 5, 6, 7], INFECTED: [1, 2, 3, 5], 'LAST APE': [1, 2, 3, 4, 5], MONSTER: [1, 2, 5] };
export const TWIST = {
  tw_() { return TWISTS[this.G.tw | 0] || TWISTS[0]; },
  // the host draws one when a new round is set up
  twist() { const G = this.G, team = G.mode === 'ESCAPE' || G.mode === 'FEED GOB'; G.tw = 0; if (team ? G.night < 2 || Math.random() > .6 : G.round < 3 || Math.random() > .3) return; const L = FOR[G.mode].filter(i => i !== this.twWas); this.twWas = G.tw = L[Math.random() * L.length | 0]; },
};
