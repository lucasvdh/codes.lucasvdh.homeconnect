"use strict";

import { ApplianceDevice } from "../../lib/appliance-device";

class WasherDryerDevice extends ApplianceDevice {
  async onInit(): Promise<void> {
    await super.onInit();
    await this.offerSupportedOptions(
      "homeconnect_drying_target",
      "LaundryCare.WasherDryer.Option.DryingTarget",
    );
  }
}

module.exports = WasherDryerDevice;
