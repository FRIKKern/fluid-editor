import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { constants } from 'node:os';

export async function runChromeCommand([command, ...args], surface, port) {
  const child = spawn(command, args, {
    stdio: 'inherit', env: { ...process.env, [surface]: 'cdp:' + port },
  });
  const interrupt = () => child.kill('SIGINT');
  const terminate = () => child.kill('SIGTERM');
  const hangup = () => child.kill('SIGHUP');
  // Forward the signal before Chrome's ownership handler cleans up and re-raises it.
  process.prependOnceListener('SIGINT', interrupt);
  process.prependOnceListener('SIGTERM', terminate);
  process.prependOnceListener('SIGHUP', hangup);
  try {
    const [code, signal] = await once(child, 'exit');
    return code ?? 128 + constants.signals[signal];
  } finally {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', terminate);
    process.removeListener('SIGHUP', hangup);
  }
}
