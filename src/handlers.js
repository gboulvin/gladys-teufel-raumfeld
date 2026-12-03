// -----------------------------------------------------------------------------
// Registration of the SDK handlers on a Gladys client. Split from index.js so
// the tests can wire the same handlers on the SDK's fake Gladys.
// -----------------------------------------------------------------------------

import { logger } from '@gladysassistant/integration-sdk';

export function registerHandlers(gladys, service, { SCENE_ACTIONS, WIDGETS }) {
  // Discovery: Gladys asks for the list of devices (one per room).
  gladys.onScanRequest(async () => {
    logger.info('onScanRequest -> publishing the rooms');
    await gladys.publishDiscoveredDevices(await service.discoverDevices());
  });

  // Command: the user acts on a writable feature. The feature `type` says what
  // to do; a throw is acked to Gladys as a failure.
  gladys.onSetValue(async (device, feature, value) => {
    logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
    await service.command(device.external_id, feature.type, value);
  });

  // Manifest action: the "test the connection" button of the configuration.
  gladys.onAction('test_connection', async () => {
    if (!service.configured) {
      return {
        en: 'Enter the host address and save first.',
        fr: "Indiquez l'adresse de l'hôte et enregistrez d'abord.",
        de: 'Geben Sie zuerst die Host-Adresse ein und speichern Sie.',
        es: 'Indique primero la dirección del host y guarde.',
      };
    }
    const rooms = await service.testConnection();
    return {
      en: `Connected: ${rooms.length} room(s) found.`,
      fr: `Connecté : ${rooms.length} pièce(s) trouvée(s).`,
      de: `Verbunden: ${rooms.length} Raum/Räume gefunden.`,
      es: `Conectado: ${rooms.length} habitación(es) encontrada(s).`,
    };
  });

  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, service }));
  }

  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service }));
    if (typeof widget.action === 'function') {
      gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
        widget.action(gladys, { actionKey, params, settings, service }),
      );
    }
  }
}
