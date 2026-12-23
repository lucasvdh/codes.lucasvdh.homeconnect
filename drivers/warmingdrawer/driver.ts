"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

class WarmingDrawerDriver extends ApplianceDriver {
  protected readonly applianceType = "WarmingDrawer";
  protected readonly cardPrefix = "warmingdrawer";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.warmingdrawer;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    this.homey.flow
      .getActionCard("warmingdrawer_set_target_temperature")
      .registerRunListener(async ({ device, celsius }: { device: Homey.Device; celsius: number }) =>
        (device as ApplianceDevice).setSettingValue("Cooking.Oven.Option.SetpointTemperature", Math.round(celsius)),
      );

    this.homey.flow
      .getConditionCard("warmingdrawer_temperature_above")
      .registerRunListener(async ({ device, celsius }: { device: Homey.Device; celsius: number }) => {
        const value = device.getCapabilityValue("measure_temperature");
        return typeof value === "number" && value > celsius;
      });
  }
}

module.exports = WarmingDrawerDriver;
