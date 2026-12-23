"use strict";

import { unzipSync, strFromU8 } from "fflate";
import { XMLParser } from "fast-xml-parser";

import { DeviceDescription, FeatureDescriptor } from "./types";

// Port of hcpy's HCxml2json.py. UIDs are hex in the XML ("0200") and decimal in the output ("512"),
// as in the websocket payloads.

export interface ParsedIddf {
  description: DeviceDescription;
  features: Record<string, FeatureDescriptor>;
}

// fast-xml-parser preserveOrder node: `{ tagName: ChildNode[], ":@"?: attrs }` or `{ "#text" }`.
type PNode = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  preserveOrder: true,
  removeNSPrefix: true,
  trimValues: true,
});

function tagOf(node: PNode): string | null {
  for (const key of Object.keys(node)) {
    if (key !== ":@" && key !== "#text") return key;
  }
  return null;
}

function attrsOf(node: PNode): Record<string, string> {
  return (node[":@"] as Record<string, string> | undefined) ?? {};
}

function childrenOf(node: PNode): PNode[] {
  const tag = tagOf(node);
  return tag ? ((node[tag] as PNode[] | undefined) ?? []) : [];
}

function textOf(node: PNode): string {
  for (const child of childrenOf(node)) {
    if ("#text" in child) return String(child["#text"]).trim();
  }
  return "";
}

function findChild(parent: PNode, tag: string): PNode | undefined {
  return childrenOf(parent).find((c) => tagOf(c) === tag);
}

function rootElement(doc: PNode[], tag: string): PNode {
  const root = doc.find((n) => tagOf(n) === tag);
  if (!root) throw new Error(`IDDF: expected a <${tag}> root element`);
  return root;
}

function parseDefault(value: string | undefined): number | boolean | undefined {
  if (value === "true" || value === "false") return value === "true";
  return value?.trim() && Number.isFinite(Number(value)) ? Number(value) : undefined;
}

// With fullOptionSet an oven refuses a heating mode selected without its default options (526).
function addSelectOptions(nodes: PNode[], features: Record<string, FeatureDescriptor>): void {
  for (const node of nodes) {
    if (tagOf(node) !== "program") {
      addSelectOptions(childrenOf(node), features);
      continue;
    }
    const options: Record<string, number | boolean> = {};
    for (const option of childrenOf(node)) {
      const attrs = attrsOf(option);
      if (tagOf(option) !== "option" || attrs.access?.toLowerCase() !== "readwrite") continue;
      if (attrs.available === "false") continue;
      const uid = String(parseInt(attrs.refUID, 16));
      const value = parseDefault(attrs.default ?? (features[uid]?.default as string | undefined));
      if (value !== undefined) options[uid] = value;
    }
    const program = features[String(parseInt(attrsOf(node).uid, 16))];
    if (program && Object.keys(options).length > 0) program.selectOptions = options;
  }
}

// The file names in the ZIP are prefixed with the haId, so they're matched by suffix.
export function parseIddfZip(zipData: Uint8Array): ParsedIddf {
  const files = unzipSync(zipData);
  const featureMappingName = Object.keys(files).find((n) => n.endsWith("_FeatureMapping.xml"));
  const deviceDescriptionName = Object.keys(files).find((n) =>
    n.endsWith("_DeviceDescription.xml"),
  );
  if (!featureMappingName || !deviceDescriptionName) {
    throw new Error(
      `IDDF ZIP is missing expected XML files (got: ${Object.keys(files).join(", ")})`,
    );
  }
  return parseIddfXml(
    strFromU8(files[featureMappingName]),
    strFromU8(files[deviceDescriptionName]),
  );
}

export function parseIddfXml(
  featureMappingXml: string,
  deviceDescriptionXml: string,
): ParsedIddf {
  const features: Record<string, FeatureDescriptor> = {};

  const fmRoot = rootElement(parser.parse(featureMappingXml) as PNode[], "featureMappingFile");

  const featureList = findChild(fmRoot, "featureDescription");
  if (featureList) {
    for (const feature of childrenOf(featureList)) {
      if (tagOf(feature) !== "feature") continue;
      const uid = parseInt(attrsOf(feature).refUID, 16);
      features[String(uid)] = { name: textOf(feature) };
    }
  }

  // enumDescriptionList: refENID (hex) -> { refValue (decimal) -> member name }
  const enums: Record<string, Record<string, string>> = {};
  const enumList = findChild(fmRoot, "enumDescriptionList");
  if (enumList) {
    for (const enumDesc of childrenOf(enumList)) {
      if (tagOf(enumDesc) !== "enumDescription") continue;
      const enid = parseInt(attrsOf(enumDesc).refENID, 16);
      const values: Record<string, string> = {};
      for (const member of childrenOf(enumDesc)) {
        if (tagOf(member) !== "enumMember") continue;
        values[String(parseInt(attrsOf(member).refValue, 10))] = textOf(member);
      }
      enums[String(enid)] = values;
    }
  }

  const ddRoot = rootElement(parser.parse(deviceDescriptionXml) as PNode[], "device");
  const ddChildren = childrenOf(ddRoot);

  // Features can point to a subset: the members this appliance has of a named enum.
  const subsetList = findChild(ddRoot, "enumerationTypeList");
  for (const enumType of subsetList ? childrenOf(subsetList) : []) {
    const { enid, subsetOf } = attrsOf(enumType);
    const names = subsetOf && enums[String(parseInt(subsetOf, 16))];
    const id = String(parseInt(enid, 16));
    if (!names || enums[id]) continue;
    enums[id] = {};
    for (const member of childrenOf(enumType)) {
      if (tagOf(member) !== "enumeration") continue;
      const value = String(parseInt(attrsOf(member).value, 10));
      if (names[value]) enums[id][value] = names[value];
    }
  }

  // Like hcpy, only the descendants of each top-level element: the uids on <statusList>,
  // <activeProgram> etc. themselves keep just their name.
  const walk = (nodes: PNode[]): void => {
    for (const node of nodes) {
      const attrs = attrsOf(node);
      if (attrs.uid !== undefined) {
        const uid = String(parseInt(attrs.uid, 16));
        const entry: FeatureDescriptor = features[uid] ?? (features[uid] = { name: `uid:${uid}` });
        for (const [key, value] of Object.entries(attrs)) {
          if (key === "uid") continue;
          if (key === "enumerationType") {
            const table = enums[String(parseInt(value, 16))];
            if (table) entry.values = table;
          } else {
            entry[key] = value;
          }
        }
      }
      walk(childrenOf(node));
    }
  };
  for (const topLevel of ddChildren) {
    walk(childrenOf(topLevel));
  }

  const selector = findChild(ddRoot, "selectedProgram");
  if (selector && attrsOf(selector).fullOptionSet === "true") addSelectOptions(ddChildren, features);

  const descEl = findChild(ddRoot, "description");
  const description: Partial<DeviceDescription> = {};
  if (descEl) {
    for (const child of childrenOf(descEl)) {
      const tag = tagOf(child);
      if (!tag || tag === "pairableDeviceTypes") continue;
      (description as Record<string, string>)[tag] = textOf(child);
    }
  }

  return {
    description: {
      type: description.type ?? "",
      brand: description.brand ?? "",
      model: description.model ?? "",
      version: description.version ?? "",
      revision: description.revision ?? "",
    },
    features,
  };
}
