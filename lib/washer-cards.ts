import Homey from "homey";

import type { ApplianceDevice } from "./appliance-device";

/** The cards washing machines and washer dryers share, as `<prefix>_<id>`. */
export function registerWasherCards(flow: Homey.Driver["homey"]["flow"], prefix: string): void {
  const action = (id: string): Homey.FlowCardAction => flow.getActionCard(`${prefix}_${id}`);
  const cond = (id: string): Homey.FlowCardCondition =>
    flow.getConditionCard(`${prefix}_${id}`);

  action("set_temperature").registerRunListener(
    async ({ device, value }: { device: Homey.Device; value: string }) =>
      (device as ApplianceDevice).setMappedCapabilityValue("homeconnect_wash_temperature", value),
  );
  action("set_spin_speed").registerRunListener(
    async ({ device, value }: { device: Homey.Device; value: string }) =>
      (device as ApplianceDevice).setMappedCapabilityValue("homeconnect_spin_speed", value),
  );
  action("set_idos").registerRunListener(
    async ({
      device, dispenser, enabled,
    }: { device: Homey.Device; dispenser: string; enabled: boolean }) =>
      (device as ApplianceDevice).setMappedCapabilityValue(
        `homeconnect_idos${dispenser}_active`,
        enabled,
      ),
  );

  cond("idos_is_active").registerRunListener(
    async ({ device, dispenser }: { device: Homey.Device; dispenser: string }) =>
      device.getCapabilityValue(`homeconnect_idos${dispenser}_active`) === true,
  );
}
