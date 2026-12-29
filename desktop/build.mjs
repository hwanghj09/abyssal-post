// Build from any directory after running node tools/pack.mjs.
import {execFileSync} from 'node:child_process';
import {constants, copyFileSync, unlinkSync} from 'node:fs';

const here = new URL('./', import.meta.url);
const payload = new URL('game.html', here);
copyFileSync(new URL('../dist/AbyssalPost.html', here), payload, constants.COPYFILE_EXCL);
try {
  execFileSync('go', [
    'build', '-buildvcs=false', '-trimpath', '-mod=readonly',
    '-ldflags=-H=windowsgui -s -w', '-o', '../dist/AbyssalPost.exe', '.',
  ], {
    cwd: here, stdio: 'inherit',
    env: {...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0'},
  });
  console.log('dist/AbyssalPost.exe · Windows x64');
} finally {
  unlinkSync(payload);
}
