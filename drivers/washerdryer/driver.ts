"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";
import { registerWasherCards } from "../../lib/washer-cards";

class WasherDryerDriver extends ApplianceDriver {
  protected readonly applianceType = "WasherDryer";
  protected readonly cardPrefix = "washerdryer";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.washerdryer;
  }

  async onInit(): Promise<void> {
    await super.onInit();
    registerWasherCards(this.homey.flow, this.cardPrefix);

    const setsCapability = (cardId: string, capability: string): void => {
      this.homey.flow
        .getActionCard(cardId)
        .registerRunListener(async ({ device, value }: { device: Homey.Device; value: string }) =>
          (device as ApplianceDevice).setMappedCapabilityValue(capability, value),
        );
    };
    setsCapability("washerdryer_set_mode", "homeconnect_laundry_mode");
    setsCapability("washerdryer_set_drying_target", "homeconnect_drying_target");

    this.homey.flow
      .getConditionCard("washerdryer_mode_is")
      .registerRunListener(
        async ({ device, value }: { device: Homey.Device; value: string }) =>
          device.getCapabilityValue("homeconnect_laundry_mode") === value,
      );
  }
}

module.exports = WasherDryerDriver;
