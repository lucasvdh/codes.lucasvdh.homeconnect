"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

class OvenDriver extends ApplianceDriver {
  protected readonly applianceType = "Oven";
  protected readonly cardPrefix = "oven";

  // Per-event tokens for combined cards: variants share one trigger but the
  // token tells the user which sub-event fired.
  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.oven;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    const action = (id: string): Homey.FlowCardAction =>
      this.homey.flow.getActionCard(`oven_${id}`);
    const cond = (id: string): Homey.FlowCardCondition =>
      this.homey.flow.getConditionCard(`oven_${id}`);

    action("set_target_temperature").registerRunListener(
      async ({ device, celsius }: { device: Homey.Device; celsius: number }) =>
        (device as ApplianceDevice).setSettingValue(
          "Cooking.Oven.Option.SetpointTemperature",
          Math.round(celsius),
        ),
    );
    const microwavePower = "Cooking.Oven.Option.MicrowavePower";
    const setMicrowavePower = action("set_microwave_power");
    setMicrowavePower.registerRunListener(
      async ({ device, power }: { device: Homey.Device; power: { id: string } }) =>
        (device as ApplianceDevice).setSettingValue(microwavePower, power.id),
    );
    setMicrowavePower.registerArgumentAutocompleteListener("power", async (query, args) =>
      (args.device as ApplianceDevice).listMicrowavePowers(query),
    );
    action("set_meat_probe_target").registerRunListener(
      async ({ device, celsius }: { device: Homey.Device; celsius: number }) =>
        (device as ApplianceDevice).setMappedCapabilityValue(
          "homeconnect_meat_probe_target",
          celsius,
        ),
    );
    action("set_alarm_clock").registerRunListener(
      async ({ device, minutes }: { device: Homey.Device; minutes: number }) =>
        (device as ApplianceDevice).setMappedCapabilityValue(
          "homeconnect_alarm_clock",
          minutes,
        ),
    );
    action("set_cavity_light").registerRunListener(
      async ({ device, enabled }: { device: Homey.Device; enabled: boolean }) =>
        (device as ApplianceDevice).setMappedCapabilityValue(
          "homeconnect_cavity_light",
          enabled,
        ),
    );
    action("set_fast_preheat").registerRunListener(
      async ({ device, enabled }: { device: Homey.Device; enabled: boolean }) =>
        (device as ApplianceDevice).setMappedCapabilityValue(
          "homeconnect_fast_preheat",
          enabled,
        ),
    );

    cond("meat_probe_is_plugged").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_meat_probe_plugged") === true,
    );
    cond("cavity_temperature_above").registerRunListener(
      async ({ device, celsius }: { device: Homey.Device; celsius: number }) => {
        const v = device.getCapabilityValue("measure_temperature");
        return typeof v === "number" && v > celsius;
      },
    );
    cond("meat_probe_temperature_above").registerRunListener(
      async ({ device, celsius }: { device: Homey.Device; celsius: number }) => {
        const v = device.getCapabilityValue("homeconnect_meat_probe_temp");
        return typeof v === "number" && v > celsius;
      },
    );
    cond("target_temperature_above").registerRunListener(
      async ({ device, celsius }: { device: Homey.Device; celsius: number }) => {
        const v = device.getCapabilityValue("target_temperature");
        return typeof v === "number" && v > celsius;
      },
    );
    cond("fast_preheat_is_on").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_fast_preheat") === true,
    );
    cond("cavity_light_is_on").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_cavity_light") === true,
    );
  }
}

module.exports = OvenDriver;
