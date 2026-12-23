"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

class DishwasherDriver extends ApplianceDriver {
  protected readonly applianceType = "Dishwasher";
  protected readonly cardPrefix = "dishwasher";

  programPhaseChangedTrigger!: Homey.FlowCardTriggerDevice;

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.dishwasher;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    this.programPhaseChangedTrigger = this.homey.flow.getDeviceTriggerCard(
      "dishwasher_program_phase_changed",
    );

    const cond = (id: string): Homey.FlowCardCondition =>
      this.homey.flow.getConditionCard(`dishwasher_${id}`);

    // Must match the values in homeconnect_program_phase.json.
    const PHASES = ["None", "PreRinse", "MainWash", "FinalRinse", "Drying"];

    const phaseCond = this.homey.flow.getConditionCard("dishwasher_program_phase_is");
    phaseCond.registerRunListener(
      async ({ device, phase }: { device: Homey.Device; phase: { id: string } }) =>
        device.getCapabilityValue("homeconnect_program_phase") === phase.id,
    );
    phaseCond.registerArgumentAutocompleteListener("phase", async (query) =>
      PHASES.filter((p) => !query || p.toLowerCase().includes(query.toLowerCase())).map((p) => ({
        name: p,
        id: p,
      })),
    );

    cond("eco_dry_is_active").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_eco_dry_active") === true,
    );
    cond("half_load_is_on").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_half_load") === true,
    );
    cond("silence_on_demand_is_active").registerRunListener(
      async ({ device }: { device: Homey.Device }) =>
        device.getCapabilityValue("homeconnect_silence_on_demand") === true,
    );
  }
}

module.exports = DishwasherDriver;
