"use strict";

import Homey from "homey";

import { ApplianceDriver } from "../../lib/appliance-driver";
import { EventSpec } from "../../lib/appliance-device";
import { EVENT_MAPS } from "../../lib/event-maps";

type CoffeeMaker = Homey.Device & {
  listBeverages(query: string): Array<{ name: string; id: string }>;
  makeBeverage(
    programName: string,
    opts?: { strength?: string; quantity?: number; temperature?: string },
  ): Promise<void>;
};

class CoffeeMakerDriver extends ApplianceDriver {
  protected readonly applianceType = "CoffeeMaker";
  protected readonly cardPrefix = "coffeemaker";

  protected eventMap(): Record<string, EventSpec> {
    return EVENT_MAPS.coffeemaker;
  }

  async onInit(): Promise<void> {
    await super.onInit();

    const autocomplete = async (query: string, args: { device: CoffeeMaker }) =>
      args.device.listBeverages(query);

    const make = this.homey.flow.getActionCard("coffeemaker_make_beverage");
    make.registerRunListener(
      async ({ device, beverage }: { device: CoffeeMaker; beverage: { id: string } }) =>
        device.makeBeverage(beverage.id),
    );
    make.registerArgumentAutocompleteListener("beverage", autocomplete);

    const custom = this.homey.flow.getActionCard("coffeemaker_make_beverage_custom");
    custom.registerRunListener(
      async (args: {
        device: CoffeeMaker;
        beverage: { id: string };
        strength: string;
        quantity: number;
        temperature: string;
      }) =>
        args.device.makeBeverage(args.beverage.id, {
          strength: args.strength,
          quantity: args.quantity,
          temperature: args.temperature,
        }),
    );
    custom.registerArgumentAutocompleteListener("beverage", autocomplete);

    this.homey.flow
      .getConditionCard("coffeemaker_cup_warmer_is_on")
      .registerRunListener(
        async ({ device }: { device: CoffeeMaker }) =>
          device.getCapabilityValue("homeconnect_cup_warmer") === true,
      );
  }
}

module.exports = CoffeeMakerDriver;
