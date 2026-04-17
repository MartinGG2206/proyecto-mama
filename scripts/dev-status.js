const {
  getDockerContainerHealth,
  getManagedPortOwnerPid,
  isPortOpen,
  isProcessAlive,
  readState,
} = require('./dev-utils');

async function main() {
  const state = readState();
  const services = state.services || {};
  const names = ['api', 'admin', 'client'];

  for (const name of names) {
    const service = services[name];
    if (!service) {
      console.log(`${name}: not tracked`);
      continue;
    }

    const effectivePid = isProcessAlive(service.pid)
      ? service.pid
      : await getManagedPortOwnerPid(service.port);
    const processUp = Boolean(effectivePid);
    const portUp = await isPortOpen(service.port);
    console.log(
      `${name}: pid=${effectivePid || service.pid} process=${processUp ? 'up' : 'down'} port=${portUp ? 'up' : 'down'} url=${service.url}`,
    );
  }

  const health = await getDockerContainerHealth('anita-platform-mysql');
  console.log(`mysql: ${health || 'not running'}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
