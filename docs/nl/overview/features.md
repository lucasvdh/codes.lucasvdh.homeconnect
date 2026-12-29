---
description: Wat de app per type apparaat kan
---

# Functies

Elk apparaat toont alleen de opties die het model zelf meldt. Ontbreekt er iets, dan biedt jouw model het waarschijnlijk niet.

## Alle apparaten met programma's

- Aan/uit, bedrijfsstatus, actief programma en voortgang
- Resterende en verstreken tijd, met de resterende tijd als `u:mm` die je als statusindicator van het apparaat kunt kiezen
- Status van bediening op afstand, op afstand starten en lokale bediening
- Triggers als een programma start, klaar is of wordt afgebroken, als de status of voortgang verandert en bij een fout
- Acties om het programma te stoppen, een melding te bevestigen en naar stand-by te gaan

Wasmachines, drogers, vaatwassers en ovens hebben een voorwaarde of de resterende tijd maar een schatting is, als het model dat meldt.

De meeste types hebben ook deurstatus, kinderslot, uitgesteld starten en de actie **Start het geselecteerde programma**: stel alles in op het apparaat en laat een Flow bepalen wanneer het start, bijvoorbeeld als stroom goedkoop is.

## Een programma kiezen

Ovens, vaatwassers, wasmachines, drogers, was-droogcombinaties, koffiemachines en warmhoudlades hebben een keuzelijst **Programma** op het apparaat. Een programma kiezen selecteert het op het apparaat, maar **start** het niet. Start het op het apparaat of, behalve bij koffiemachines, met de actie **Start het geselecteerde programma**. De keuzelijst volgt ook wat je op het apparaat selecteert.

- Favorieten die je op het apparaat hebt opgeslagen staan bovenaan, met de naam die je ze gaf.
- Ovens hebben honderden automatische recepten. Die staan niet in de keuzelijst, zodat die bruikbaar blijft. Je vindt ze door te typen in het programmaveld van een Flow-kaart. Een recept dat je op het apparaat selecteert zie je wel in de keuzelijst.
- Vervolgprogramma's zoals warmhouden na het bakken, en programma's die het apparaat niet op afstand kan uitvoeren, staan ook niet in de keuzelijst.
- Programmanamen komen van het apparaat en zijn in het Engels.

Weigert het apparaat een programma, dan springt de keuzelijst terug en krijg je een foutmelding. Sommige ovens accepteren een verwarmingsstand alleen samen met de standaardtemperatuur en -duur. Stond je oven al in Homey, druk dan in de app-instellingen op **Apparaten verversen** en herstart de app één keer, zodat Homey die waarden kent. Heb je met een `devices.json` gekoppeld, dan is die knop grijs: log dan één keer in met je browser via **Opnieuw koppelen**.

De afzuigkap heeft een eigen moduskeuze. Kookplaten en koelkasten hebben geen programma's om te kiezen.

## Energie en water

Apparaten die dit bijhouden, vooral nieuwere wasmachines en was-droogcombinaties, krijgen een energiemeter (kWh) en een watermeter (m³) die Homey Energie gebruikt, plus de energie en het water van het laatste programma. Ze verschijnen zodra het apparaat voor het eerst een waarde meldt, meestal als een programma klaar is, en veranderen alleen aan het einde van een programma. Een actueel vermogen in watt is er niet: het apparaat stuurt dat niet.

Meet je het apparaat al met een slimme stekker, sluit dan een van de twee uit van Homey Energie (apparaatinstellingen), anders telt het dubbel.

## Flows voor alle apparaten

Deze kaarten horen niet bij één apparaat. Kies een apparaat, of **Elk apparaat** zodat één Flow ze allemaal afvangt.

- **Er is iets mis met een apparaat:** storingen en veiligheidsmeldingen zoals Aqua-Stop, lage waterdruk of oververhitting, met het probleem als token.
- **Een apparaat heeft onderhoud nodig:** bijvullen, filters en schoonmaken, zoals zout, glansspoelmiddel, een vetfilter, koolstoffilter of pluizenfilter, de trommel reinigen, een waterreservoir of ontkalken.
- **Onderhoud aan een apparaat is gedaan:** het apparaat heeft de melding ingetrokken, bijvoorbeeld nadat je het zout hebt bijgevuld. De kaart heeft dezelfde token `code` als de kaart hierboven, zodat je een taak op een lijst kunt afvinken.
- **Een apparaat is niet meer bereikbaar** en **is weer bereikbaar:** pas na 5 minuten, dus een korte onderbreking telt niet mee.

## Oven

Ovenruimtetemperatuur, kerntemperatuurmeter (aangesloten, temperatuur, doel), magnetronvermogen bij combi-ovens, of de binnenverlichting brandt, snel voorverwarmen, ovenlamp, kookwekker, pyrolyseniveau en display-instellingen. Triggers voor voorverwarmen klaar, kerntemperatuur bereikt, kookwekker afgelopen, gerecht plaatsen of omdraaien en schoonmaakherinneringen. Stoomovens hebben ook **Ontkalken is nodig** en **Het waterreservoir vraagt aandacht**, met de reden als token: `fill` (vullen), `nearly_empty` (bijna leeg), `empty` (legen) of `insert` (plaatsen). Acties om een programma te starten en de doeltemperatuur, het magnetronvermogen (van het geselecteerde of lopende programma), kerntemperatuur, kookwekker, ovenlamp en snel voorverwarmen in te stellen.

## Vaatwasser

Programmafase, verwacht energie- en waterverbruik, halve belading, stil programma, extra droog, hygiëne en andere opties, glansmiddelniveau de teller voor machineonderhoud en of de binnenverlichting brandt. Triggers voor zout of glansmiddel bijna op, filter controleren, machineonderhoud, afvoerproblemen en AquaStop. Acties om een programma te starten, te selecteren, te pauzeren, te hervatten of uitgesteld te starten en om het kinderslot in te stellen.

## Wasmachine

Wastemperatuur en centrifugetoerental (ook als getal voor vergelijkingen in Flows), programmafase, verwacht energie- en waterverbruik, i-Dos, voorwas, extra spoelen, minder strijken, weken en spoelstop. Triggers voor i-Dos bijna leeg, AquaStop en **De trommel moet worden gereinigd**. Acties om een programma te starten, te selecteren, te pauzeren, te hervatten of uitgesteld te starten en om temperatuur, toerental, i-Dos-dosering, SpeedPerfect en EcoPerfect in te stellen.

## Wasdroger

Droogdoel, kreukbescherming, voorzichtig drogen en procesfase. Triggers voor **Het pluizenfilter moet worden gereinigd**, **Het condenswaterreservoir is vol** en **De droger moet worden gereinigd**. Een programma telt als klaar zodra het drogen stopt, ook als de kreukbescherming de trommel nog laat draaien. Acties om een programma te starten, te selecteren, te pauzeren, te hervatten of uitgesteld te starten en om het droogdoel in te stellen.

## Was-droogcombinatie

Alles wat een wasmachine heeft, plus de modus (wassen, wassen en drogen, of drogen), het droogdoel en HygieneCare. Een conditie en een actie voor de modus, en een actie om het droogdoel in te stellen. Welke opties je kunt aanpassen hangt af van het gekozen programma.

{% hint style="info" %}
Ondersteuning voor was-droogcombinaties is nieuw en gebouwd op basis van apparaatgegevens van andere projecten die hetzelfde lokale protocol gebruiken, niet op basis van het apparaat van een tester. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Afzuigkap

Modus (uit, handmatig, automatisch, nalooptijd), ventilatorstand, intensiefstand, verlichting, helderheid, sfeerverlichting en, bij afzuigkappen die dat hebben, de kleur daarvan (negen voorkeuzes, of een eigen kleur vanuit een Flow). Triggers voor een gewijzigde ventilatorstand, verlichting die aan- of uitgaat en een vet- of koolstoffilter dat bijna of helemaal verzadigd is. De kaarten voor het koolstoffilter geven het soort filter als token: `standard`, `regenerative` of `long_life`. Acties om de ventilator- en intensiefstand in te stellen, automatisch of nalooptijd te starten, de verlichting te bedienen en de kleur van de sfeerverlichting in te stellen. Een kleur instellen zet de sfeerverlichting aan.

{% hint style="info" %}
Ondersteuning voor afzuigkappen is nieuw en gebouwd op basis van de Home Connect-documentatie. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Kookplaat

De kookzones zijn niet op afstand te bedienen. Per kookzone een tegel met de stand (ook warmhouden, boost, restwarmte en de temperatuur van de braadsensor), plus het aantal zones in gebruik, kinderslot en aan/uit. Triggers voor koken begonnen of gestopt (eerste zone aan, laatste zone uit), een zone gewijzigd, oververhitting, een zone die de tijdslimiet bereikt en de braadsensor die op temperatuur is. Kookplaten met ingebouwde afzuiging hebben ook de triggers voor het koolstoffilter. Condities voor de kookplaat of een bepaalde zone in gebruik, en acties om de kookplaat uit te zetten of het kinderslot in te stellen.

Daarnaast zijn er de kaarten voor bedrijfsstatus, lokale bediening, fouten en software-updates. Gewone meldingen van de kookplaat, zoals een zonetimer of de kookwekker die afloopt, tellen niet als fout.

Een voorbeeld-Flow: als het koken begint, zet de afzuigkap op automatisch.

{% hint style="info" %}
Ondersteuning voor kookplaten is nieuw en gebouwd op de gegevens van één tester. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Koffiemachine

Sterkte, hoeveelheid, kopjeswarmer en drankenteller. Acties om een drankje te maken met de instellingen van de machine of met je eigen sterkte, hoeveelheid en temperatuur. Triggers voor een leeg bonenreservoir of waterreservoir, een volle lekbak, het melkreservoir en schoonmaken of ontkalken.

{% hint style="info" %}
Ondersteuning voor koffiemachines is nieuw en gebouwd op basis van de Home Connect-documentatie. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Warmhoudlade

Programma's zoals warmhouden, borden, kopjes, deeg laten rijzen en garen op lage temperatuur, met de temperatuur in de lade, de deur, de voortgang en de resterende tijd. Start een programma met een temperatuur en duur, of stel de insteltemperatuur van het lopende programma in. Triggers voor voorverwarmen klaar en de maximale bedrijfstijd, en een conditie voor de temperatuur.

{% hint style="info" %}
Ondersteuning voor warmhoudlades is nieuw en gebouwd op basis van de gegevens van één tester. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Koelkast en vriezer

Eén driver voor koelkasten, vriezers en combinaties. De ingestelde temperatuur per vak (aan te passen binnen het bereik van het apparaat), de deuren van koelkast en vriezer, superkoelen, supervriezen, eco-modus en vakantiemodus. Triggers voor een deur die open of dicht gaat, een deur die te lang open staat, een temperatuuralarm en het waterfilter. Condities voor een open deur, supermodus en vakantiemodus, en acties om de temperatuur en de modi in te stellen.

Via de lokale verbinding geven koelkasten niet de temperatuur binnenin door, alleen de temperatuur waarop ze ingesteld staan.

Een typische Flow: zet de vakantiemodus aan als je op vakantie gaat.

{% hint style="info" %}
Ondersteuning voor koelkasten is nieuw en gebouwd op basis van andere projecten die hetzelfde lokale protocol gebruiken, niet op basis van het apparaat van een tester. Laat weten hoe het werkt met jouw model.
{% endhint %}

## Nog niet ondersteund

Wijnkoelkasten en andere types hebben nog geen driver. In de app-instellingen staan ze als **Nog niet ondersteund**.
