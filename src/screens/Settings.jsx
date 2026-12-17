import React, {useState} from "react";
import {useLocation} from "react-router";
import GeneralSettings from "@/components/settings/GeneralSettings";
import ReaderSettings from "@/components/settings/ReaderSettings";
import ExtensionSettings from "@/components/settings/ExtensionSettings";
import AdvancedSettings from "@/components/settings/AdvancedSettings";
import AboutSettings from "@/components/settings/AboutSettings";
import ScreenHeader, {Screen} from "@/components/base/ScreenHeader.jsx";
import UnderlineTabs from "@/components/base/UnderlineTabs.jsx";
import {SettingsGroup, SettingsSection} from "@/components/settings/SettingRow.jsx";

// The reader's in-page panel shows the same rows, so the group lives here, not in ReaderSettings.
const ReaderTab = () => (
  <SettingsSection>
    <SettingsGroup title="Defaults" description="Every series starts with these. Changes made in the reader apply to that series only, and webtoons switch to vertical scrolling by themselves.">
      <ReaderSettings/>
    </SettingsGroup>
  </SettingsSection>
);

const TABS = [
  {id: "general", label: "General", Panel: GeneralSettings},
  {id: "reader", label: "Reader", Panel: ReaderTab},
  {id: "sources", label: "Sources", Panel: ExtensionSettings},
  {id: "advanced", label: "Advanced", Panel: AdvancedSettings},
  {id: "about", label: "About", Panel: AboutSettings},
];

const SettingsScreen = () => {
  const {state} = useLocation();
  const [tab, setTab] = useState(state?.tab ?? "general");
  const {Panel} = TABS.find(t => t.id === tab) ?? TABS[0];
  return (
    <Screen>
      <ScreenHeader title="Settings"/>
      {/* Same width as the setting rows (SettingsSection, 48rem), so the strip's line ends where the content does. */}
      <div className="max-w-3xl">
        <UnderlineTabs label="Settings sections" items={TABS} value={tab} onChange={setTab}/>
      </div>
      <Panel go={setTab}/>
    </Screen>
  );
};

export default SettingsScreen;
