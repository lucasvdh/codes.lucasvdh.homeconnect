"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { ApplianceDevice, EventSpec, EventTriggerSpec } from "../../lib/appliance-device";
import { Compartment, FRIDGE_TYPES } from "../../lib/fridge";

type Fridge = ApplianceDevice & { isDoorOpen(compartment: Compartment | "any"): boolean };

const SUPER_MODE: Record<Compartment, string> = {
  fridge: "homeconnect_super_fridge",
  freezer: "homeconnect_super_freezer",
};

class FridgeDriver extends ApplianceDriver {
  protected readonly applianceType = "FridgeFreezer";
  protected readonly cardPrefix = "fridge";

  pairsType(type: string | undefined): boolean {
    return FRIDGE_TYPES.has(type ?? "");
  }

  protected eventMap(): Record<string, EventSpec> {
    const doorAlarm = (compartment: string): EventTriggerSpec => ({
      triggerKey: "doorAlarm",
      tokens: () => ({ compartment }),
    });
    const temperatureAlarm = (compartment: string): EventTriggerSpec => ({
      triggerKey: "temperatureAlarm",
      tokens: () => ({ compartment }),
      alert: "problem",
    });
    const waterFilter: EventTriggerSpec = { triggerKey: "waterFilter", alert: "maintenance" };
    const ignore: EventSpec = { ignore: true };
    return {
      "Refrigeration.FridgeFreezer.Event.DoorAlarmRefrigerator": doorAlarm("Fridge"),
      "Refrigeration.Common.Event.Door.AlarmRefrigerator": doorAlarm("Fridge"),
      "Refrigeration.FridgeFreezer.Event.DoorAlarmFreezer": doorAlarm("Freezer"),
      "Refrigeration.Common.Event.Door.AlarmFreezer": doorAlarm("Freezer"),
      "Refrigeration.FridgeFreezer.Event.DoorAlarmChillerCommon": doorAlarm("Chiller"),
      "Refrigeration.Common.Event.Door.AlarmChillerCommon": doorAlarm("Chiller"),
      "Refrigeration.FridgeFreezer.Event.TemperatureAlarmFreezer": temperatureAlarm("Freezer"),
      "Refrigeration.Common.Event.Freezer.TemperatureAlarm": temperatureAlarm("Freezer"),
      "Refrigeration.Common.Event.ChillerCommon.TemperatureAlarm": temperatureAlarm("Chiller"),
      "Refrigeration.Common.Event.Dispenser.WaterFilterFull": waterFilter,
      "Refrigeration.Common.Event.Dispenser.WaterFilterAlmostFull": waterFilter,
      // Dispenser reminders, not errors.
      "Refrigeration.Common.Event.Dispenser.IceExpired": ignore,
      "Refrigeration.Common.Event.WaterExpired": ignore,
      "Refrigeration.Common.Event.Dispenser.PartyModeEmptyIceHopper": ignore,
      "BSH.Common.Event.SoftwareUpdateAvailable": { triggerKey: "softwareUpdateAvailable" },
    };
  }

  async onInit(): Promise<void> {
    await super.onInit();

    const flow = this.homey.flow;
    const matchesCompartment = async ({ compartment }: { compartment: string }, state: { compartment: string }) =>
      compartment === "any" || compartment === state.compartment;
    flow.getDeviceTriggerCard("fridge_door_opened").registerRunListener(matchesCompartment);
    flow.getDeviceTriggerCard("fridge_door_closed").registerRunListener(matchesCompartment);

    flow
      .getConditionCard("fridge_door_is_open")
      .registerRunListener(async ({ device, compartment }: { device: Fridge; compartment: Compartment | "any" }) =>
        device.isDoorOpen(compartment),
      );
    flow
      .getConditionCard("fridge_super_mode_is_on")
      .registerRunListener(async ({ device, compartment }: { device: Homey.Device; compartment: Compartment }) =>
        device.getCapabilityValue(SUPER_MODE[compartment]) === true,
      );
    flow
      .getConditionCard("fridge_vacation_mode_is_on")
      .registerRunListener(async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_vacation_mode") === true,
      );

    flow
      .getActionCard("fridge_set_temperature")
      .registerRunListener(
        async ({ device, compartment, celsius }: { device: ApplianceDevice; compartment: Compartment; celsius: number }) =>
          device.setMappedCapabilityValue(`target_temperature.${compartment}`, Math.round(celsius)),
      );
    flow
      .getActionCard("fridge_set_super_mode")
      .registerRunListener(
        async ({ device, compartment, enabled }: { device: ApplianceDevice; compartment: Compartment; enabled: boolean }) =>
          device.setMappedCapabilityValue(SUPER_MODE[compartment], enabled),
      );
    flow
      .getActionCard("fridge_set_vacation_mode")
      .registerRunListener(async ({ device, enabled }: { device: ApplianceDevice; enabled: boolean }) =>
        device.setMappedCapabilityValue("homeconnect_vacation_mode", enabled),
      );
    flow
      .getActionCard("fridge_set_eco_mode")
      .registerRunListener(async ({ device, enabled }: { device: ApplianceDevice; enabled: boolean }) =>
        device.setMappedCapabilityValue("homeconnect_eco_mode", enabled),
      );
  }
}

module.exports = FridgeDriver;
