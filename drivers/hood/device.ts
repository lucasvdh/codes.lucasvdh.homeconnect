"use strict";

import { ApplianceDevice } from "../../lib/appliance-device";
import { ApplianceRejectedError } from "../../lib/home-connect-client";
import { HoodMode, PickedMode, hoodModeFor, modeToShow } from "../../lib/hood-mode";
import { INTENSIVE_LEVEL, VENTING_LEVEL, ventingAttempts } from "../../lib/hood-venting";

const VENTING_PROGRAM = "Cooking.Common.Program.Hood.Venting";
const AUTOMATIC_PROGRAM = "Cooking.Common.Program.Hood.Automatic";
const DELAYED_SHUTOFF_PROGRAM = "Cooking.Common.Program.Hood.DelayedShutOff";
const ABORT_PROGRAM = "BSH.Common.Command.AbortProgram";

const PROGRAM_BY_MODE: Record<string, string> = {
  Venting: VENTING_PROGRAM,
  Automatic: AUTOMATIC_PROGRAM,
  DelayedShutOff: DELAYED_SHUTOFF_PROGRAM,
};

// The fan stage is an option of the running program, not a setting. Written as a value it is
// acknowledged but often ignored, so every change starts Venting again, like the Home Connect app.
class HoodDevice extends ApplianceDevice {
  private pickedMode: PickedMode | null = null;

  async onInit(): Promise<void> {
    await super.onInit();
    await this.syncModeCapability();
    await this.offerSupportedOptions("homeconnect_venting_level", VENTING_LEVEL);
    await this.offerSupportedOptions("homeconnect_intensive_level", INTENSIVE_LEVEL);
    if (this.hasCapability("homeconnect_hood_mode")) {
      this.registerCapabilityListener("homeconnect_hood_mode", (value: unknown) =>
        this.setMode(String(value)),
      );
      await this.syncModeFromProgram();
    }
    if (this.hasCapability("homeconnect_venting_level")) {
      this.registerCapabilityListener("homeconnect_venting_level", async (value: unknown) => {
        await this.setVentingLevel(String(value));
        // Homey stores the value itself, so the appliance's report may skip the trigger.
        this.fireMappedChangeTrigger("homeconnect_venting_level", String(value));
      });
    }
    if (this.hasCapability("homeconnect_intensive_level")) {
      this.registerCapabilityListener("homeconnect_intensive_level", (value: unknown) =>
        this.setIntensiveLevel(String(value)),
      );
    }
  }

  async setVentingLevel(level: string): Promise<void> {
    if (level === "FanOff") await this.stopFan();
    else await this.startVenting({ [VENTING_LEVEL]: level });
  }

  async setIntensiveLevel(level: string): Promise<void> {
    if (level !== "IntensiveStageOff") {
      await this.startVenting({ [INTENSIVE_LEVEL]: level });
    } else if (this.isRunning(VENTING_PROGRAM)) {
      await this.startVenting({ [VENTING_LEVEL]: this.currentOrLowestFanStage() });
    }
  }

  private async startVenting(chosen: Record<string, unknown>): Promise<void> {
    const attempts = ventingAttempts(chosen, (name) => this.findFeature(name));
    for (const options of attempts.slice(0, -1)) {
      try {
        await this.startProgramWithOptions(VENTING_PROGRAM, options);
        return;
      } catch (err) {
        if (!(err instanceof ApplianceRejectedError)) throw err;
      }
    }
    await this.startProgramWithOptions(VENTING_PROGRAM, attempts[attempts.length - 1]);
  }

  async setMode(mode: string): Promise<void> {
    this.pickedMode = { mode: mode as HoodMode, atMs: Date.now() };
    try {
      await this.startMode(mode);
    } catch (err) {
      this.pickedMode = null;
      throw err;
    }
  }

  private async startMode(mode: string): Promise<void> {
    if (mode === "Off") {
      await this.stopFan();
    } else if (mode === "Venting") {
      if (this.isRunning(VENTING_PROGRAM)) return;
      await this.startVenting({ [VENTING_LEVEL]: this.currentOrLowestFanStage() });
    } else if (Object.prototype.hasOwnProperty.call(PROGRAM_BY_MODE, mode)) {
      await this.startProgramWithOptions(PROGRAM_BY_MODE[mode]);
    } else {
      throw new Error(this.homey.__("device.error.invalid_value"));
    }
  }

  private currentOrLowestFanStage(): string {
    const level = this.getCapabilityValue("homeconnect_venting_level");
    return typeof level === "string" && level !== "FanOff" ? level : "FanStage01";
  }

  protected async onValuesApplied(): Promise<void> {
    await this.syncModeFromProgram();
  }

  // Not in CAPABILITY_MAP: it exists exactly when the hood has the Venting program.
  private async syncModeCapability(): Promise<void> {
    const supported = this.findUid(VENTING_PROGRAM) != null;
    const has = this.hasCapability("homeconnect_hood_mode");
    if (supported && !has) await this.addCapability("homeconnect_hood_mode").catch(this.error);
    if (!supported && has) await this.removeCapability("homeconnect_hood_mode").catch(this.error);
  }

  private async syncModeFromProgram(): Promise<void> {
    if (!this.hasCapability("homeconnect_hood_mode")) return;
    const reported = hoodModeFor(
      this.isProgramRunning(),
      this.getCapabilityValue("homeconnect_program"),
    );
    const mode = modeToShow(reported, this.pickedMode, Date.now());
    if (mode === undefined || mode === this.getCapabilityValue("homeconnect_hood_mode")) return;
    await this.setCapabilityValue("homeconnect_hood_mode", mode as never).catch(this.error);
  }

  async startAutomatic(): Promise<void> {
    await this.startProgramWithOptions(AUTOMATIC_PROGRAM);
  }

  async startDelayedShutOff(): Promise<void> {
    await this.startProgramWithOptions(DELAYED_SHUTOFF_PROGRAM);
  }

  private async stopFan(): Promise<void> {
    if (!this.isProgramRunning()) return;
    if (this.findUid(ABORT_PROGRAM) != null) {
      await this.sendCommand("AbortProgram");
    } else {
      // Without AbortProgram the Home Connect app switches the hood off; not every hood accepts
      // stage 0 as a way to stop.
      await this.setMappedCapabilityValue("onoff", false);
    }
  }

  private isRunning(programName: string): boolean {
    const active = this.getCapabilityValue("homeconnect_program");
    return this.isProgramRunning() && active === programName.split(".").pop();
  }
}

module.exports = HoodDevice;
