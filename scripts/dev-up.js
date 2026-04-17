const {
  dockerCompose,
  ensureDockerReady,
  ensureProjectDirs,
  envFilePath,
  getDockerContainerHealth,
  getManagedPortOwnerPid,
  getProcessCommandLine,
  getPortOwnerPid,
  isPortOpen,
  isProcessAlive,
  loadEnv,
  npmInvocation,
  readState,
  runCommand,
  serviceDefinitions,
  startDetachedService,
  waitFor,
  waitForHttp,
  writeState,
} = require('./dev-utils');

const DOCKER_CONTAINER_NAME = 'anita-platform-mysql';

function assertEnv(env) {
  if (!env.DATABASE_URL) {
    throw new Error(`Missing DATABASE_URL. Define it in ${envFilePath}.`);
  }
}

async function ensureDatabase(env) {
  console.log('Ensuring Docker is ready...');
  await ensureDockerReady();

  console.log('Starting MySQL container...');
  await dockerCompose(['up', '-d', 'mysql']);

  console.log('Waiting for MySQL health...');
  await waitFor(
    async () => {
      const health = await getDockerContainerHealth(DOCKER_CONTAINER_NAME);
      return health === 'healthy';
    },
    {
      description: 'MySQL container health',
      timeoutMs: 180_000,
      intervalMs: 5_000,
    },
  );

  console.log('Running Prisma generate...');
  {
    const npm = npmInvocation(['run', 'prisma:generate']);
    await runCommand(npm.command, npm.args, { env });
  }

  console.log('Running Prisma deploy...');
  {
    const npm = npmInvocation(['run', 'prisma:deploy']);
    await runCommand(npm.command, npm.args, { env });
  }

  console.log('Running Prisma seed...');
  {
    const npm = npmInvocation(['run', 'prisma:seed']);
    await runCommand(npm.command, npm.args, { env });
  }
}

async function ensureServiceRunning(service, state) {
  const existing = state.services[service.name];
  if (existing && isProcessAlive(existing.pid) && (await isPortOpen(service.port))) {
    console.log(`${service.name} already running on port ${service.port} (pid ${existing.pid}).`);
    return existing;
  }

  const ownerPid = await getPortOwnerPid(service.port);
  if (ownerPid) {
    const ownerCommand = await getProcessCommandLine(ownerPid);
    if (ownerCommand.includes('anita-platform')) {
      const adoptedState = {
        pid: ownerPid,
        port: service.port,
        url: service.url,
        startedAt: new Date().toISOString(),
      };
      state.services[service.name] = adoptedState;
      writeState(state);
      console.log(`${service.name} already running on port ${service.port} (pid ${ownerPid}); adopting process.`);
      return adoptedState;
    }

    throw new Error(
      `Port ${service.port} is already in use by pid ${ownerPid}. Stop that process or run npm run dev:down first.`,
    );
  }

  console.log(`Starting ${service.name}...`);
  const pid = startDetachedService(service);
  await waitForHttp(service.url);

  // On Windows, wrapper processes such as cmd.exe can exit after spawning the
  // actual long-lived server. Persist the real listener pid when available.
  const effectivePid = (await getManagedPortOwnerPid(service.port)) || pid;

  const nextState = {
    pid: effectivePid,
    port: service.port,
    url: service.url,
    startedAt: new Date().toISOString(),
  };
  state.services[service.name] = nextState;
  writeState(state);

  return nextState;
}

async function main() {
  ensureProjectDirs();

  const env = loadEnv();
  assertEnv(env);

  const state = readState();
  state.services = state.services || {};

  await ensureDatabase(env);

  const services = serviceDefinitions(env);
  for (const service of services) {
    await ensureServiceRunning(service, state);
  }

  console.log('');
  console.log('Development environment is up:');
  console.log('- API: http://localhost:3000/api');
  console.log('- Swagger: http://localhost:3000/api/docs');
  console.log('- Admin: http://localhost:4200');
  console.log('- Client: http://localhost:4300');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
