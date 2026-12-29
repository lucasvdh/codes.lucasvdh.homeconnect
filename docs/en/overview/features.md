---
description: What the app can do per appliance type
---

# Features

Each appliance only shows the options its model reports. If something is missing, your model most likely doesn't offer it.

## All appliances with programs

- Power, operation state, active program and program progress
- Remaining and elapsed time, with the remaining time as `h:mm` that you can pick as the device's status indicator
- Remote control, remote start and local control status
- Triggers when a program starts, finishes or is aborted, when the operation state or progress changes, and when an error occurs
- Actions to stop the program, acknowledge an event and switch to standby

Washing machines, dryers, dishwashers and ovens have a condition for whether the remaining time is only an estimate, if the model reports that.

Most types also have door state, child lock, delayed start, and the **Start the selected program** action: set everything up on the appliance and let a Flow decide when it starts, for example when energy is cheap.

## Choosing a program

Ovens, dishwashers, washing machines, tumble dryers, washer dryers, coffee machines and warming drawers have a **Program** picker on the device. Picking a program selects it on the appliance, it does **not** start it. Start it on the appliance or, except on coffee machines, with the **Start the selected program** action. The picker also follows what you select on the appliance.

- Favorites you saved on the appliance are listed first, under the name you gave them.
- Ovens have hundreds of automatic recipes. These are not in the picker, to keep it usable. You can find them by typing in the program field of a Flow card. A recipe you select on the appliance does show in the picker.
- Follow-up programs such as keeping warm after baking, and programs the appliance can't run remotely, are not in the picker either.
- Program names come from the appliance and are in English.

If the appliance refuses a program, the picker goes back and you see an error. Some ovens only accept a heating mode together with its default temperature and duration. If yours was already in Homey, press **Refresh appliances** in the app settings and restart the app once, so Homey knows those defaults. If you paired with a `devices.json`, that button is greyed out: log in with your browser once via **Pair again** instead.

The extractor hood has its own mode picker. Hobs and fridges have no programs to choose.

## Energy and water

Appliances that keep count, mostly newer washing machines and washer-dryers, get an energy meter (kWh) and a water meter (m³) that Homey Energy uses, plus the energy and water of the last program. They appear once the appliance first reports a value, usually when a program finishes, and only change at the end of a program. There is no live power reading in watts: the appliance doesn't send one.

If you already measure the appliance with a smart plug, exclude one of the two from Homey Energy (device settings), otherwise it is counted twice.

## Flows for all appliances

These cards aren't tied to one appliance. Pick a specific appliance, or **Any appliance** so one Flow covers them all.

- **Something is wrong with an appliance:** errors and safety alerts such as an Aqua-Stop, low water pressure or overheating, with the problem as a token.
- **An appliance needs maintenance:** refills, filters and cleaning, such as salt, rinse aid, a grease, carbon or lint filter, drum cleaning, a water tank or descaling.
- **Maintenance on an appliance is done:** the appliance cleared its message, for example after you refilled the salt. It has the same `code` token as the card above, so you can tick off a task on a list.
- **An appliance became unreachable** and **is reachable again:** only after 5 minutes, so a short drop doesn't count.

## Oven

Cavity temperature, meat probe (plugged in, temperature, target), microwave power on combination ovens, whether the interior light is on, fast preheat, oven light, kitchen timer, pyrolysis level and display settings. Triggers for preheat finished, meat probe target reached, kitchen timer elapsed, insert or turn food, and cleaning reminders. Steam ovens also get **Descaling is needed** and **The water tank needs attention**, with the reason as a token: `fill`, `nearly_empty`, `empty` or `insert`. Actions to start a program, set the target temperature, microwave power (for the selected or running program), meat probe target, kitchen timer, oven light and fast preheat.

## Dishwasher

Program phase, energy and water forecast, half load, silence, extra dry, hygiene and other options, rinse aid level, machine care counter and whether the interior light is on. Triggers for salt or rinse aid low, filter check, machine care, drain problems and AquaStop. Actions to start, select, pause, resume or delay a program and to set the child lock.

## Washing machine

Wash temperature and spin speed (also as plain numbers for Flow comparisons), program phase, energy and water forecast, i-Dos, prewash, rinse plus, less ironing, soak and rinse hold. Triggers for i-Dos low, AquaStop and **The drum needs cleaning**. Actions to start, select, pause, resume or delay a program and to set temperature, spin speed, i-Dos dosing, SpeedPerfect and EcoPerfect.

## Tumble dryer

Drying target, wrinkle guard, gentle drying and process phase. Triggers for **The lint filter needs cleaning**, **The condensate container is full** and **The dryer needs cleaning**. A program counts as finished when drying ends, even if wrinkle guard keeps the drum turning. Actions to start, select, pause, resume or delay a program and to set the drying target.

## Washer dryer

Everything a washing machine has, plus the mode (wash, wash and dry, or dry), the drying target and HygieneCare. A condition and an action for the mode, and an action to set the drying target. Which options you can change depends on the selected program.

{% hint style="info" %}
Washer dryer support is new and built from appliance data of other projects that use the same local protocol, not from a tester's appliance. Please report how it works for your model.
{% endhint %}

## Extractor hood

Mode (off, manual, automatic, run-on), fan level, intensive level, light, light brightness, ambient light and, on hoods that have it, its colour (nine presets, or your own colour from a Flow). Triggers for fan level changed, the light turned on or off, and the grease or carbon filter nearly saturated or saturated. The carbon filter cards have the filter type as a token: `standard`, `regenerative` or `long_life`. Actions to set the fan level and intensive level, start automatic mode or run-on, control the lights and set the ambient light colour. Setting a colour switches the ambient light on.

{% hint style="info" %}
Hood support is new and built from the Home Connect documentation. Please report how it works for your model.
{% endhint %}

## Hob

The cooking zones can't be controlled remotely. A tile per cooking zone shows its level (including keep warm, boost, residual heat and the frying sensor temperature), plus the number of zones in use, child lock and on/off. Triggers for cooking started or stopped (first zone on, last zone off), a zone changed, overheating, a zone reaching its time limit and the frying sensor reaching its temperature. Hobs with a built-in extractor also have the carbon filter triggers. Conditions for the hob or a specific zone being in use, and actions to switch the hob off or set the child lock.

It also gets the operation state, local control, error and software update cards. Everyday hob notifications such as a zone timer or the minute minder running out don't count as errors.

A typical Flow: when cooking starts, start the extractor hood in automatic mode.

{% hint style="info" %}
Hob support is new and built from one tester's appliance data. Please report how it works for your model.
{% endhint %}

## Coffee machine

Strength, fill quantity, cup warmer and drink counter. Actions to make a drink with the machine's own settings or with your own strength, quantity and temperature. Triggers for an empty bean container or water tank, a full drip tray, the milk container and cleaning or descaling.

{% hint style="info" %}
Coffee machine support is new and built from the Home Connect documentation. Please report how it works for your model.
{% endhint %}

## Warming drawer

Programs such as keep warm, plates, cups, dough proving and slow cooking, with the drawer temperature, door, progress and remaining time. Start a program with a temperature and duration, or set the target temperature of the running program. Triggers for preheating finished and the operating time limit, and a condition for the temperature.

{% hint style="info" %}
Warming drawer support is new and built from one tester's appliance data. Please report how it works for your model.
{% endhint %}

## Fridge and freezer

One driver for fridges, freezers and combinations. The target temperature per compartment (adjustable within the appliance's own range), the fridge and freezer doors, super cooling, super freezing, eco mode and vacation mode. Triggers for a door opened or closed, a door left open, a temperature alarm and the water filter. Conditions for an open door, super mode and vacation mode, and actions to set the temperature and the modes.

Fridges don't report the temperature inside over the local connection, only the temperature they are set to.

A typical Flow: when you leave on holiday, switch on vacation mode.

{% hint style="info" %}
Fridge support is new and built from other projects that use the same local protocol, not from a tester's appliance. Please report how it works for your model.
{% endhint %}

## Not supported yet

Wine coolers and other appliance types don't have a driver yet. They show as **Not supported yet** in the app settings.
