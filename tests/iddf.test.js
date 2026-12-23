"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const { zipSync, strToU8 } = require("fflate");

const { parseIddfXml, parseIddfZip } = require(
  path.resolve(__dirname, "..", ".homeybuild", "lib", "iddf.js"),
);
const { FEATURE_MAPPING, DEVICE_DESCRIPTION } = require("./fixtures/iddf");

test("feature uids are hex in the XML and decimal in the result", () => {
  const { features } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.equal(features["512"].name, "BSH.Common.Status.DoorState");
  assert.equal(features["517"].name, "BSH.Common.Option.ProgramProgress");
});

test("attributes from the device description are added to the feature", () => {
  const { features } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.deepEqual(features["517"], {
    name: "BSH.Common.Option.ProgramProgress",
    refCID: "11",
    refDID: "A0",
    access: "read",
    available: "true",
  });
});

test("an enumerationType becomes the feature's value table", () => {
  const { features } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.deepEqual(features["512"].values, { 0: "Open", 1: "Closed", 2: "Locked" });
  assert.equal("enumerationType" in features["512"], false);
});

test("an enum subset takes its names from the enum it is part of", () => {
  const description = DEVICE_DESCRIPTION.replace('enumerationType="0010"', 'enumerationType="8010"').replace(
    "</device>",
    `<enumerationTypeList>
      <enumerationType enid="8010" subsetOf="0010"><enumeration value="0"/><enumeration value="1"/></enumerationType>
      <enumerationType enid="0010"><enumeration value="0"/></enumerationType>
    </enumerationTypeList></device>`,
  );
  const { features } = parseIddfXml(FEATURE_MAPPING, description);
  assert.deepEqual(features["512"].values, { 0: "Open", 1: "Closed" });
});

const OVEN_PROGRAMS = `
  <programGroup uid="0003"><program uid="2010" available="true">
    <option refUID="1400" access="readWrite" available="true" default="160"/>
    <option refUID="0224" access="readWrite" available="true"/>
    <option refUID="1403" access="readWrite" available="true" default="false"/>
    <option refUID="1405" access="readWrite" available="true"/>
    <option refUID="0210" access="read" available="true" default="0"/>
  </program></programGroup>
  <optionList uid="0002"><option uid="0224" access="readWrite" default="60"/></optionList>`;

test("a program carries its default options when the appliance wants the full set", () => {
  const parse = (fullOptionSet) =>
    parseIddfXml(
      FEATURE_MAPPING,
      `<device><selectedProgram uid="0101" fullOptionSet="${fullOptionSet}"/>${OVEN_PROGRAMS}</device>`,
    ).features["8208"];
  assert.deepEqual(parse(true).selectOptions, { 5120: 160, 548: 60, 5123: false });
  assert.equal("selectOptions" in parse(false), false);
});

test("a uid the feature mapping doesn't name gets a placeholder name", () => {
  const { features } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.equal(features["4096"].name, "uid:4096");
  assert.equal(features["4096"].access, "readWrite");
});

test("top-level lists keep only their name, like hcpy", () => {
  const { features } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.deepEqual(features["1"], { name: "BSH.Common.Root.StatusList" });
});

test("the description block is read without its pairable device types", () => {
  const { description } = parseIddfXml(FEATURE_MAPPING, DEVICE_DESCRIPTION);
  assert.deepEqual(description, {
    type: "Dishwasher",
    brand: "BOSCH",
    model: "SMV6ZCX49E",
    version: "4",
    revision: "1",
  });
});

test("a missing description leaves empty fields", () => {
  const { description } = parseIddfXml(FEATURE_MAPPING, "<device><statusList/></device>");
  assert.deepEqual(description, { type: "", brand: "", model: "", version: "", revision: "" });
});

test("files without the expected root element are refused", () => {
  assert.throws(() => parseIddfXml("<other/>", DEVICE_DESCRIPTION), /<featureMappingFile> root/);
  assert.throws(() => parseIddfXml(FEATURE_MAPPING, "<other/>"), /<device> root/);
});

test("the ZIP is read by file name suffix, whatever the haId prefix", () => {
  const zip = zipSync({
    "012345678901_FeatureMapping.xml": strToU8(FEATURE_MAPPING),
    "012345678901_DeviceDescription.xml": strToU8(DEVICE_DESCRIPTION),
  });
  assert.equal(parseIddfZip(zip).description.model, "SMV6ZCX49E");
});

test("a ZIP without both XML files names what it did contain", () => {
  const zip = zipSync({ "012345678901_FeatureMapping.xml": strToU8(FEATURE_MAPPING) });
  assert.throws(() => parseIddfZip(zip), /missing expected XML files \(got: 012345678901_FeatureMapping\.xml\)/);
});
