"use strict";

// A trimmed, made-up IDDF in the shape of a real one; no keys.

const FEATURE_MAPPING = `<?xml version="1.0" encoding="UTF-8"?>
<featureMappingFile>
  <featureDescription>
    <feature refUID="0001">BSH.Common.Root.StatusList</feature>
    <feature refUID="0200">BSH.Common.Status.DoorState</feature>
    <feature refUID="0205">BSH.Common.Option.ProgramProgress</feature>
  </featureDescription>
  <enumDescriptionList>
    <enumDescription refENID="0010" enumKey="BSH.Common.EnumType.DoorState">
      <enumMember refValue="0">Open</enumMember>
      <enumMember refValue="1">Closed</enumMember>
      <enumMember refValue="2">Locked</enumMember>
    </enumDescription>
  </enumDescriptionList>
</featureMappingFile>`;

const DEVICE_DESCRIPTION = `<?xml version="1.0" encoding="UTF-8"?>
<device xmlns="http://www.bsh-group.com/homeconnect">
  <description>
    <type>Dishwasher</type>
    <brand>BOSCH</brand>
    <model>SMV6ZCX49E</model>
    <version>4</version>
    <revision>1</revision>
    <pairableDeviceTypes><deviceType>App</deviceType></pairableDeviceTypes>
  </description>
  <statusList uid="0001" access="read">
    <status uid="0200" refCID="03" refDID="80" access="read" available="true" enumerationType="0010"/>
  </statusList>
  <optionList uid="0002">
    <option uid="0205" refCID="11" refDID="A0" access="read" available="true"/>
    <option uid="1000" refCID="07" refDID="AE" access="readWrite" available="true"/>
  </optionList>
</device>`;

module.exports = { FEATURE_MAPPING, DEVICE_DESCRIPTION };
