"use strict";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";
import { registerWasherCards } from "../../lib/washer-cards";

class WasherDriver extends ApplianceDriver {
  protected readonly applianceType = "Washer";
  protected readonly cardPrefix = "washer";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.washer;
  }

  async onInit(): Promise<void> {
    await super.onInit();
    registerWasherCards(this.homey.flow, this.cardPrefix);
  }
}

module.exports = WasherDriver;
