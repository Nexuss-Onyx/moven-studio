import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const params = new URLSearchParams(window.location.search);
if (params.get('render') === 'agi60') {
  import('./engine/render/agiQuietDawnScenes').then(({ renderAgiQuietDawnFrame }) => {
    document.body.style.margin = '0';
    document.body.style.background = '#F4F2EC';
    const canvas = document.createElement('canvas');
    const W = Number(params.get('w') || 1280);
    const H = Number(params.get('h') || 720);
    canvas.width = W;
    canvas.height = H;
    canvas.style.display = 'block';
    const root = document.getElementById('root')!;
    root.innerHTML = '';
    root.appendChild(canvas);
    const ctx = canvas.getContext('2d')!;
    const win = window as unknown as {
      __agiReady?: boolean;
      __renderAgiFrame?: (t: number, showCaptions?: boolean) => string;
      __drawAgiFrame?: (t: number, showCaptions?: boolean) => void;
    };
    win.__drawAgiFrame = (t: number, showCaptions = true) => {
      ctx.save();
      ctx.setTransform(W / 1920, 0, 0, H / 1080, 0, 0);
      renderAgiQuietDawnFrame(ctx, null, t, { showCaptions });
      ctx.restore();
    };
    win.__renderAgiFrame = (t: number, showCaptions = true) => {
      win.__drawAgiFrame!(t, showCaptions);
      return canvas.toDataURL('image/jpeg', 0.92);
    };
    document.fonts.ready.then(() => {
      win.__drawAgiFrame!(0, true);
      win.__agiReady = true;
    });
  });
} else {
  createRoot(document.getElementById('root')!).render(<App />);
}
