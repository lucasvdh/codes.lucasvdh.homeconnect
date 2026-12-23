"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

class DryerDriver extends ApplianceDriver {
  protected readonly applianceType = "Dryer";
  protected readonly cardPrefix = "dryer";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.dryer;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    this.homey.flow.getActionCard("dryer_set_drying_target").registerRunListener(
      async ({ device, value }: { device: Homey.Device; value: string }) =>
        (device as ApplianceDevice).setMappedCapabilityValue("homeconnect_drying_target", value),
    );
  }
}

module.exports = DryerDriver;
