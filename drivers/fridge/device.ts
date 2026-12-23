"use strict";

import { ApplianceDevice } from "../../lib/appliance-device";
import {
  COMPARTMENT_TITLES,
  Compartment,
  SETPOINT_FEATURES,
  deviceClassFor,
  doorChanges,
  setpointRange,
} from "../../lib/fridge";
import { FeatureDescriptor } from "../../lib/types";

const DOOR_CAPABILITY: Record<Compartment, string> = {
  fridge: "alarm_contact.fridge",
  freezer: "alarm_contact.freezer",
};

class FridgeDevice extends ApplianceDevice {
  // In memory: Homey sets the capability before onValuesApplied, so it can't tell what changed.
  private readonly doors = new Map<Compartment, boolean>();

  isDoorOpen(compartment: Compartment | "any"): boolean {
    if (compartment === "any") return [...this.doors.values()].some(Boolean);
    return this.doors.get(compartment) === true;
  }

  protected async syncDriverCapabilities(features: Record<string, FeatureDescriptor>): Promise<void> {
    const deviceClass = deviceClassFor(this.config.description?.type);
    if (this.getClass() !== deviceClass) await this.setClass(deviceClass).catch(this.error);

    for (const feature of Object.values(features)) {
      const compartment = SETPOINT_FEATURES[feature.name];
      const range = setpointRange(feature);
      const capability = `target_temperature.${compartment}`;
      if (!compartment || !range || !this.hasCapability(capability)) continue;
      await this.setCapabilityOptions(capability, range).catch(this.error);
    }

    for (const [compartment, capability] of Object.entries(DOOR_CAPABILITY) as [Compartment, string][]) {
      const stored = this.hasCapability(capability) ? this.getCapabilityValue(capability) : null;
      if (typeof stored === "boolean") this.doors.set(compartment, stored);
    }
  }

  protected async onValuesApplied(values: Record<string, unknown>): Promise<void> {
    for (const { compartment, open } of doorChanges(values, this.doors)) {
      const language = this.homey.i18n.getLanguage();
      const title = COMPARTMENT_TITLES[compartment][language === "nl" || language === "de" ? language : "en"];
      this.driverTrigger(open ? "doorOpened" : "doorClosed")
        ?.trigger(this, { compartment: title }, { compartment })
        .catch(this.error);
    }
  }
}

module.exports = FridgeDevice;
