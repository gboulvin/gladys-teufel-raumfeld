// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The work is
// done by the RaumfeldService (src/service.js); the handlers are registered
// BEFORE connect().
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment: `new GladysIntegration()`
// is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { RaumfeldService } from './src/service.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { registerHandlers } from './src/handlers.js';

const gladys = new GladysIntegration();
const service = new RaumfeldService(gladys);

registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS });

// Apply a configuration, publish the rooms and (re)start the reads.
async function applyConfig(raw) {
  const config = normalizeConfig(raw);
  service.configure(config);
  await gladys.publishDiscoveredDevices(await service.discoverDevices().catch(() => []));
  service.start();
  refreshWidgets(gladys);
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  try {
    await applyConfig(newConfig);
  } catch (err) {
    logger.error('Applying the configuration failed', err);
  }
});

gladys.on('connected', async () => {
  try {
    await applyConfig(await gladys.getConfig());
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Protokolle der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.on('disconnected', () => service.stop());

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  service.stop();
});

logger.info('Starting the Teufel Raumfeld integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
