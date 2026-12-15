import { chromium as engine } from 'playwright';
import { existsSync } from 'node:fs';
const executablePath = process.env.CHROMIUM_PATH || (process.platform === 'linux' && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
export const chromium = new Proxy(engine, {
  get(target, property) {
    if (property === 'launch') return (options = {}) => target.launch({ ...options, ...(executablePath ? { channel: undefined, executablePath } : {}), args: [...(options.args ?? []), ...(process.env.CI ? ['--no-sandbox'] : [])] });
    const value = Reflect.get(target, property); return typeof value === 'function' ? value.bind(target) : value;
  },
});
