const path = require('node:path');
const { spawn } = require('node:child_process');
const {
  createConcurrently,
  KillOnSignal,
  KillOthers,
  Logger,
} = require('concurrently');

const root = path.resolve(__dirname, '..');
const frontend = path.join(root, 'frontend');
const backend = path.join(root, 'backend');
const python = path.join(backend, '.venv', 'Scripts', 'python.exe');
const viteCli = path.join(frontend, 'node_modules', 'vite', 'bin', 'vite.js');

const abortController = new AbortController();
const logger = new Logger({ raw: true });

const { result } = createConcurrently(
  [
    { command: 'frontend', name: 'frontend', cwd: frontend },
    { command: 'backend', name: 'backend', cwd: root },
  ],
  {
    abortSignal: abortController.signal,
    raw: true,
    successCondition: 'first',
    spawn(command, options) {
      if (command === 'frontend') {
        return spawn(
          process.execPath,
          [
            viteCli,
            '--host',
            '127.0.0.1',
            '--port',
            '5173',
            '--strictPort',
          ],
          options,
        );
      }

      if (command === 'backend') {
        return spawn(
          python,
          [
            '-m',
            'uvicorn',
            'main:app',
            '--app-dir',
            backend,
            '--host',
            '127.0.0.1',
            '--port',
            '8000',
          ],
          options,
        );
      }

      throw new Error(`Unknown development process: ${command}`);
    },
    controllers: [
      new KillOnSignal({ process, abortController }),
      new KillOthers({
        logger,
        abortController,
        conditions: ['success', 'failure'],
        timeoutMs: 5000,
      }),
    ],
  },
);

result.then(
  () => process.exit(0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
