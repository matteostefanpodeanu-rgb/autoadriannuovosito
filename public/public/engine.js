window.engineSound = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
  const ac = new Ctx(); ac.resume();
  const synth = () => {
    const t = ac.currentTime, out = ac.createGain(), low = ac.createBiquadFilter(), drive = ac.createWaveShaper(), mix = ac.createGain();
    drive.curve = Float32Array.from({length:1024}, (_, i) => Math.tanh((i / 512 - 1) * 4));
    mix.gain.value = .5; low.type = 'lowpass'; mix.connect(drive).connect(low).connect(out).connect(ac.destination);
    const curve = (p, pts) => { p.setValueAtTime(pts[0][1], t); pts.slice(1).forEach(([at, v]) => p.exponentialRampToValueAtTime(v, t + at)); };
    curve(out.gain, [[0,.001],[.08,.25],[.55,.2],[.75,.8],[2.9,.6],[3.9,.001]]);
    curve(low.frequency, [[0,300],[.6,500],[1.5,5200],[2.1,1500],[2.5,3800],[3.9,400]]);
    [[.5,'sawtooth'],[1,'sawtooth'],[1.007,'square'],[2.01,'sawtooth'],[3,'triangle']].forEach(([m, type]) => {
      const o = ac.createOscillator(); o.type = type;
      curve(o.frequency, [[0,28],[.55,34],[1.45,260],[2.05,85],[2.45,200],[3.9,55]].map(([a, f]) => [a, f * m]));
      o.connect(mix); o.start(t); o.stop(t + 4);
    });
    const lfo = ac.createOscillator(), depth = ac.createGain(); lfo.frequency.setValueAtTime(11, t); lfo.frequency.linearRampToValueAtTime(45, t + 1.4);
    depth.gain.value = .25; lfo.connect(depth).connect(mix.gain); lfo.start(t); lfo.stop(t + 4);
  };
  const file = new Audio('/media/motore.mp3'); file.play().catch(synth);
};
