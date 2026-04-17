const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const logsDir = path.join(rootDir, 'logs');
const localDir = path.join(rootDir, '.local');
const envFilePath = path.join(rootDir, '.env');
const envExampleFilePath = path.join(rootDir, '.env.example');
const stateFilePath = path.join(localDir, 'dev-processes.json');
const composeFilePath = path.join(rootDir, 'compose.dev.yaml');
const dockerDesktopPath = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe';

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function ensureProjectDirs() {
  ensureDir(logsDir);
  ensureDir(localDir);
}

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const env = {};

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    let value = trimmed.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }

  return env;
}

function loadEnv() {
  const filePath = fs.existsSync(envFilePath) ? envFilePath : envExampleFilePath;
  return parseEnvFile(filePath);
}

function npmCommand() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

function npmInvocation(args) {
  if (process.platform === 'win32') {
    return {
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', `npm ${args.join(' ')}`],
    };
  }

  return {
    command: npmCommand(),
    args,
  };
}

function buildChildEnv(extraEnv = {}) {
  const merged = { ...process.env, ...extraEnv };
  const result = {};

  for (const [key, value] of Object.entries(merged)) {
    if (!key || key.startsWith('=') || value == null) {
      continue;
    }
    result[key] = String(value);
  }

  return result;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || rootDir,
      env: buildChildEnv(options.env || {}),
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0 || options.allowFailure) {
        resolve({ code, stdout, stderr });
        return;
      }

      const error = new Error(
        [`Command failed: ${command} ${args.join(' ')}`, stdout.trim(), stderr.trim()]
          .filter(Boolean)
          .join('\n'),
      );
      error.code = code;
      error.stdout = stdout;
      error.stderr = stderr;
      reject(error);
    });
  });
}

async function waitFor(check, options) {
  const timeoutMs = options.timeoutMs ?? 60_000;
  const intervalMs = options.intervalMs ?? 1_000;
  const description = options.description ?? 'condition';
  const startedAt = Date.now();
  let lastError;

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const result = await check();
      if (result) {
        return result;
      }
    } catch (error) {
      lastError = error;
    }

    await sleep(intervalMs);
  }

  const suffix = lastError ? ` Last error: ${lastError.message}` : '';
  throw new Error(`Timed out waiting for ${description}.${suffix}`);
}

async function tryPort(port, host) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const finish = (value) => {
      socket.destroy();
      resolve(value);
    };

    socket.setTimeout(1_000);
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.once('timeout', () => finish(false));
    socket.connect(port, host);
  });
}

async function isPortOpen(port) {
  for (const host of ['127.0.0.1', '::1', 'localhost']) {
    if (await tryPort(port, host)) {
      return true;
    }
  }

  return false;
}

function isProcessAlive(pid) {
  if (!pid) {
    return false;
  }

  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return false;
  }
}

async function getPortOwnerPid(port) {
  if (process.platform === 'win32') {
    const { stdout } = await runCommand('netstat', ['-ano', '-p', 'tcp'], { allowFailure: true });
    const lines = stdout.split(/\r?\n/);
    for (const line of lines) {
      if (!line.includes('LISTENING')) {
        continue;
      }
      if (!line.match(new RegExp(`:${port}\\s`))) {
        continue;
      }

      const parts = line.trim().split(/\s+/);
      const pid = Number(parts[parts.length - 1]);
      if (Number.isFinite(pid)) {
        return pid;
      }
    }
    return null;
  }

  const { stdout } = await runCommand('lsof', ['-ti', `tcp:${port}`], { allowFailure: true });
  const pid = Number(stdout.trim());
  return Number.isFinite(pid) ? pid : null;
}

async function getProcessCommandLine(pid) {
  if (!pid) {
    return '';
  }

  if (process.platform === 'win32') {
    const script = `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}" | Select-Object -ExpandProperty CommandLine)`;
    const { stdout } = await runCommand('powershell.exe', ['-NoProfile', '-Command', script], {
      allowFailure: true,
    });
    return stdout.trim();
  }

  const { stdout } = await runCommand('ps', ['-p', String(pid), '-o', 'command='], {
    allowFailure: true,
  });
  return stdout.trim();
}

async function getManagedPortOwnerPid(port, marker = 'anita-platform') {
  const ownerPid = await getPortOwnerPid(port);
  if (!ownerPid) {
    return null;
  }

  const ownerCommand = await getProcessCommandLine(ownerPid);
  if (!ownerCommand.includes(marker)) {
    return null;
  }

  return ownerPid;
}

async function waitForHttp(url, expectedStatus = 200) {
  return waitFor(
    () =>
      new Promise((resolve, reject) => {
        const req = http.get(url, (response) => {
          response.resume();
          resolve(response.statusCode === expectedStatus);
        });
        req.on('error', reject);
        req.setTimeout(2_000, () => {
          req.destroy(new Error(`Timed out reaching ${url}`));
        });
      }),
    {
      description: `HTTP ${expectedStatus} from ${url}`,
      timeoutMs: 120_000,
      intervalMs: 2_000,
    },
  );
}

function readState() {
  if (!fs.existsSync(stateFilePath)) {
    return { services: {} };
  }

  try {
    return JSON.parse(fs.readFileSync(stateFilePath, 'utf8'));
  } catch (error) {
    return { services: {} };
  }
}

function writeState(state) {
  ensureProjectDirs();
  fs.writeFileSync(stateFilePath, JSON.stringify(state, null, 2));
}

async function killProcessTree(pid) {
  if (!pid || !isProcessAlive(pid)) {
    return;
  }

  if (process.platform === 'win32') {
    await runCommand('taskkill', ['/PID', String(pid), '/T', '/F'], { allowFailure: true });
    return;
  }

  try {
    process.kill(-pid, 'SIGTERM');
  } catch (error) {
    if (error.code !== 'ESRCH') {
      throw error;
    }
  }
}

function startDetachedService(service) {
  ensureProjectDirs();

  const stdoutFd = fs.openSync(path.join(logsDir, `${service.name}.out.log`), 'w');
  const stderrFd = fs.openSync(path.join(logsDir, `${service.name}.err.log`), 'w');
  const child = spawn(service.command, service.args, {
    cwd: rootDir,
    env: buildChildEnv(service.env || {}),
    detached: true,
    stdio: ['ignore', stdoutFd, stderrFd],
    shell: false,
    windowsHide: true,
  });

  child.unref();
  fs.closeSync(stdoutFd);
  fs.closeSync(stderrFd);

  return child.pid;
}

async function ensureDockerReady() {
  try {
    await runCommand('docker', ['info']);
    return;
  } catch (error) {
    if (process.platform === 'win32' && fs.existsSync(dockerDesktopPath)) {
      spawn(dockerDesktopPath, [], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      }).unref();

      await waitFor(
        async () => {
          try {
            await runCommand('docker', ['info']);
            return true;
          } catch (dockerError) {
            return false;
          }
        },
        {
          description: 'Docker Desktop to become ready',
          timeoutMs: 180_000,
          intervalMs: 5_000,
        },
      );
      return;
    }

    throw new Error(
      'Docker is not available. Install Docker Desktop or start it before running npm run dev:up.',
    );
  }
}

async function dockerCompose(args) {
  return runCommand('docker', ['compose', '-f', composeFilePath, ...args]);
}

async function getDockerContainerHealth(containerName) {
  const { stdout } = await runCommand(
    'docker',
    ['inspect', '--format', '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}', containerName],
    { allowFailure: true },
  );
  return stdout.trim();
}

function serviceDefinitions(env) {
  return [
    {
      name: 'api',
      port: 3000,
      url: 'http://localhost:3000/api/docs',
      ...npmInvocation(['run', 'dev:api']),
      env,
    },
    {
      name: 'admin',
      port: 4200,
      url: 'http://localhost:4200',
      ...npmInvocation(['run', 'dev:admin']),
      env,
    },
    {
      name: 'client',
      port: 4300,
      url: 'http://localhost:4300',
      ...npmInvocation(['run', 'dev:client']),
      env,
    },
  ];
}

module.exports = {
  composeFilePath,
  dockerCompose,
  buildChildEnv,
  ensureDockerReady,
  ensureProjectDirs,
  envFilePath,
  getDockerContainerHealth,
  getManagedPortOwnerPid,
  getProcessCommandLine,
  getPortOwnerPid,
  isPortOpen,
  isProcessAlive,
  killProcessTree,
  loadEnv,
  logsDir,
  npmInvocation,
  readState,
  rootDir,
  runCommand,
  serviceDefinitions,
  startDetachedService,
  stateFilePath,
  waitFor,
  waitForHttp,
  writeState,
};
