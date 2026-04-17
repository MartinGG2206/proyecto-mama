const {
  dockerCompose,
  getManagedPortOwnerPid,
  isProcessAlive,
  killProcessTree,
  readState,
  writeState,
} = require('./dev-utils');

async function main() {
  const state = readState();
  const services = Object.entries(state.services || {});

  for (const [name, service] of services) {
    if (!service?.pid && !service?.port) {
      continue;
    }

    const effectivePid = service?.pid && isProcessAlive(service.pid)
      ? service.pid
      : await getManagedPortOwnerPid(service.port);

    if (!effectivePid) {
      continue;
    }

    console.log(`Stopping ${name} (pid ${effectivePid})...`);
    await killProcessTree(effectivePid);
  }

  console.log('Stopping MySQL container...');
  await dockerCompose(['stop', 'mysql']).catch(() => {});

  writeState({ services: {} });
  console.log('Development environment stopped.');
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
