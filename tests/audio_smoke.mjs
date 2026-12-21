import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = 'http://127.0.0.1:8123';
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

// Bundle the edited source in memory so this test exercises src/audio.js without
// rewriting the repository's checked-in dist build.
const bundle = await esbuild.build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
  write: false,
  logLevel: 'silent'
});
const gameBundle = bundle.outputFiles[0].contents;
const server = createServer(async (request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, baseUrl).pathname); }
  catch { response.writeHead(400).end('Bad request'); return; }
  if (pathname === '/dist/game.js') {
    response.writeHead(200, { 'content-type': mimeTypes['.js'], 'content-length': gameBundle.length });
    response.end(gameBundle);
    return;
  }
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filename = path.resolve(root, relative);
  if (filename !== root && !filename.startsWith(root + path.sep)) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const info = await stat(filename);
    if (!info.isFile()) throw new Error('Not a file');
    response.writeHead(200, {
      'content-type': mimeTypes[path.extname(filename).toLowerCase()] || 'application/octet-stream',
      'content-length': info.size
    });
    createReadStream(filename).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
});

let ownsServer = false;
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(8123, '127.0.0.1', resolve);
  });
  ownsServer = true;
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  const existingSite = await fetch(`${baseUrl}/index.html`).catch(() => null);
  assert(existingSite?.ok, `port 8123 is occupied by a server that does not serve the site: ${error.message}`);
}

let browser;
const pageErrors = [];
const audioResponses = [];
const failedRequests = [];
try {
  browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: 'new',
    args: [
      '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
      '--use-angle=swiftshader', '--enable-unsafe-swiftshader'
    ]
  });
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/dist/game.js') {
      request.respond({ status: 200, contentType: mimeTypes['.js'], body: gameBundle }).catch(error => {
        failedRequests.push(`source bundle: ${error.message}`);
      });
    } else {
      request.continue().catch(error => failedRequests.push(`${request.url()}: ${error.message}`));
    }
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') pageErrors.push(message.text());
  });
  page.on('requestfailed', request => {
    failedRequests.push(`${request.url()}: ${request.failure()?.errorText || 'request failed'}`);
  });
  page.on('response', response => {
    if (new URL(response.url()).pathname.includes('/assets/audio/')) {
      audioResponses.push({ url: response.url(), status: response.status() });
    }
  });

  await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.HB?.ready && window.HB.game?.audio?.ready, { timeout: 60000 });
  const initialState = await page.evaluate(() => ({
    contextState: HB.game.audio.ctx?.state || null,
    musicName: HB.game.audio.musicName,
    ambienceName: HB.game.audio.ambienceName
  }));
  assert(['running', 'suspended'].includes(initialState.contextState), `unexpected AudioContext state before click: ${initialState.contextState}`);

  // Puppeteer click dispatches real browser input; do not disable Chromium's gesture policy.
  await page.click('#menu-main [data-action="new"]');
  await page.waitForFunction(() => HB.game.audio.ctx?.state === 'running', { timeout: 10000 });
  await page.waitForFunction(() => {
    const audio = HB.game.audio;
    return audio.buffers.size > 0 && audio.ambience && audio.music;
  }, { timeout: 20000 });

  const playback = await page.evaluate(async () => {
    const audio = HB.game.audio;
    const resumeResult = await audio.resume();
    const analyser = audio.ctx.createAnalyser();
    analyser.fftSize = 2048;
    const silentSink = audio.ctx.createGain();
    silentSink.gain.value = 0;
    audio.master.connect(analyser);
    analyser.connect(silentSink);
    silentSink.connect(audio.ctx.destination);

    const timeData = new Float32Array(analyser.fftSize);
    let signalRms = 0;
    const deadline = performance.now() + 6000;
    while (performance.now() < deadline) {
      analyser.getFloatTimeDomainData(timeData);
      signalRms = Math.sqrt(timeData.reduce((sum, sample) => sum + sample * sample, 0) / timeData.length);
      if (signalRms > 0.001) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const decodedBuffers = [...audio.buffers.entries()].map(([name, buffer]) => {
      let peak = 0;
      const samples = buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(samples.length / 50000));
      for (let i = 0; i < samples.length; i += step) peak = Math.max(peak, Math.abs(samples[i]));
      return { name, duration: buffer.duration, peak };
    });
    return {
      contextState: audio.ctx.state,
      resumeResult,
      resumeBlocked: audio.resumeBlocked,
      resumeError: audio.resumeError ? String(audio.resumeError.message || audio.resumeError) : null,
      volumes: { ...audio.volumes },
      busGains: {
        master: audio.master.gain.value,
        music: audio.musicBus.gain.value,
        ambience: audio.ambienceBus.gain.value
      },
      music: audio.music && {
        name: audio.musicName,
        buffer: audio.music.src.buffer?.duration || 0,
        gain: audio.music.gain.gain.value
      },
      ambience: audio.ambience && {
        name: audio.ambienceName,
        buffer: audio.ambience.src.buffer?.duration || 0,
        gain: audio.ambience.gain.gain.value
      },
      decodedBuffers,
      signalRms
    };
  });

  assert.equal(playback.contextState, 'running', 'AudioContext must be running after the real UI click');
  assert.equal(playback.resumeResult, true, 'resume() should resolve true when the context is running');
  assert.equal(playback.resumeBlocked, false, 'resume blocked state should be clear after success');
  assert.equal(playback.resumeError, null, 'resume error should be clear after success');
  for (const name of ['master', 'music', 'ambience']) {
    assert(playback.volumes[name] > 0, `${name} configured volume should be nonzero`);
    assert(playback.busGains[name] > 0, `${name} output gain should be nonzero`);
  }
  assert(playback.decodedBuffers.length > 0, 'at least one audio asset should decode');
  assert(playback.decodedBuffers.some(buffer => buffer.peak > 0), 'decoded audio must contain nonzero samples');
  assert(playback.music?.name && playback.music.buffer > 0 && playback.music.gain > 0, 'music handle must be active and nonzero');
  assert(playback.ambience?.name && playback.ambience.buffer > 0 && playback.ambience.gain > 0, 'ambience handle must be active and nonzero');
  assert(playback.signalRms > 0.001, `AudioAnalyser output should be nonzero; measured RMS ${playback.signalRms}`);
  assert(audioResponses.length > 0, 'the page should request audio assets');
  assert(audioResponses.every(item => item.status === 200), `audio requests must all succeed: ${JSON.stringify(audioResponses)}`);
  assert.deepEqual(failedRequests, [], `failed browser requests: ${failedRequests.join('; ')}`);
  assert.deepEqual(pageErrors, [], `browser errors: ${pageErrors.join('; ')}`);

  console.log(JSON.stringify({ result: 'PASS', url: baseUrl, initialState, playback, audioResponses }, null, 2));
} catch (error) {
  if (error instanceof Error) {
    console.error(`AUDIO SMOKE TEST FAILED: ${error.stack || error.message}`);
    console.error('Audio responses:', JSON.stringify(audioResponses));
    console.error('Browser errors:', JSON.stringify(pageErrors));
    console.error('Failed requests:', JSON.stringify(failedRequests));
  }
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (ownsServer) await new Promise(resolve => server.close(resolve));
}
