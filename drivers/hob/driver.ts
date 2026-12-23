"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

type Hob = ApplianceDevice & {
  isCooking(): boolean;
  isZoneCooking(zone: string): boolean;
};

class HobDriver extends ApplianceDriver {
  cookingStartedTrigger?: Homey.FlowCardTriggerDevice;
  cookingStoppedTrigger?: Homey.FlowCardTriggerDevice;
  zoneChangedTrigger?: Homey.FlowCardTriggerDevice;

  protected readonly applianceType = "Hob";
  protected readonly cardPrefix = "hob";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.hob;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    const trigger = (id: string): Homey.FlowCardTriggerDevice =>
      this.homey.flow.getDeviceTriggerCard(`hob_${id}`);
    const condition = (id: string): Homey.FlowCardCondition =>
      this.homey.flow.getConditionCard(`hob_${id}`);

    this.cookingStartedTrigger = trigger("cooking_started");
    this.cookingStoppedTrigger = trigger("cooking_stopped");
    this.zoneChangedTrigger = trigger("zone_changed");
    this.zoneChangedTrigger.registerRunListener(
      async ({ zone }: { zone: string }, state: { zone: string }) =>
        zone === "any" || zone === state.zone,
    );

    condition("is_cooking").registerRunListener(async ({ device }: { device: Hob }) =>
      device.isCooking(),
    );
    condition("zone_is_cooking").registerRunListener(
      async ({ device, zone }: { device: Hob; zone: string }) => device.isZoneCooking(zone),
    );
  }
}

module.exports = HobDriver;
