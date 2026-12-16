import React, {useState} from "react";
import {useLocation} from "react-router";
import GeneralSettings from "@/components/settings/GeneralSettings";
import LibrarySettings from "@/components/settings/LibrarySettings";
import ReaderSettings from "@/components/settings/ReaderSettings";
import ExtensionSettings from "@/components/settings/ExtensionSettings";
import AboutSettings from "@/components/settings/AboutSettings";
import ScreenHeader, {Screen} from "@/components/base/ScreenHeader.jsx";
import UnderlineTabs from "@/components/base/UnderlineTabs.jsx";

const TABS = [
  {id: "general", label: "General", Panel: GeneralSettings},
  {id: "library", label: "Library", Panel: LibrarySettings},
  {id: "reader", label: "Reader", Panel: ReaderSettings},
  {id: "extension", label: "Sources", Panel: ExtensionSettings},
  {id: "about", label: "About", Panel: AboutSettings},
];

const SettingsScreen = () => {
  const {state} = useLocation();
  const [tab, setTab] = useState(state?.tab ?? "general");
  const {Panel} = TABS.find(t => t.id === tab) ?? TABS[0];
  return (
    <Screen>
      <ScreenHeader title="Settings"/>
      <UnderlineTabs label="Settings sections" items={TABS} value={tab} onChange={setTab}/>
      <Panel/>
    </Screen>
  );
};

export default SettingsScreen;
