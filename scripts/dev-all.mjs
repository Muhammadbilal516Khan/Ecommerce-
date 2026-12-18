import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const services = [
  { name: 'backend', args: ['--prefix', 'backend', 'run', 'dev'], color: '\x1b[36m' },
  { name: 'frontend', args: ['--prefix', 'frontend', 'run', 'dev'], color: '\x1b[32m' },
];

const reset = '\x1b[0m';
const children = [];

function prefixLines(stream, label, color, target) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${color}[${label}]${reset} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buf) target.write(`${color}[${label}]${reset} ${buf}\n`);
  });
}

for (const svc of services) {
  const child = isWin
    ? spawn(`${npmCmd} ${svc.args.join(' ')}`, { stdio: ['inherit', 'pipe', 'pipe'], shell: true })
    : spawn(npmCmd, svc.args, { stdio: ['inherit', 'pipe', 'pipe'] });
  prefixLines(child.stdout, svc.name, svc.color, process.stdout);
  prefixLines(child.stderr, svc.name, svc.color, process.stderr);
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`${svc.color}[${svc.name}]${reset} exited with code ${code}`);
    }
  });
  children.push(child);
}

const shutdown = () => {
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {}
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
