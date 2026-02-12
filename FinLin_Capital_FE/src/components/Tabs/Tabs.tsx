import { useMemo, type ReactNode } from "react";
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from "@headlessui/react";

interface TabsProps {
  label: string;
  mainContent: ReactNode;
  tabOnclick?: () => void;
}

const CustomTabs = ({
  tabsProps,
  background = "black",
  selectedIndex,
  onChange,
}: {
  tabsProps: TabsProps[];
  background?: "white" | "black" | "transparent";
  selectedIndex?: number;
  onChange?: (index: number) => void;
}) => {
  const { tabs, tabsPanels } = useMemo(() => {
    const tabElements: ReactNode[] = [];
    const panelElements: ReactNode[] = [];
    const returnClassNameForTab = () => {
      let _tempClassName =
        "rounded-full px-3 py-1 text-sm/6 font-semibold focus:not-data-focus:outline-none data-focus:outline ";
      if (background === "black" || background === "transparent") {
        _tempClassName =
          _tempClassName +
          "text-white data-focus:outline-white data-hover:bg-white/15 data-selected:bg-white/20 data-selected:data-hover:bg-white/15";
      } else {
        _tempClassName =
          _tempClassName +
          "data-focus:outline-black data-hover:bg-black/25 data-selected:text-white data-selected:bg-black/50 data-selected:data-hover:bg-black/45";
      }
      return _tempClassName;
    };
    for (let i = 0; i < tabsProps.length; i++) {
      const handleClick = tabsProps[i].tabOnclick;
      tabElements.push(
        <Tab
          onClick={handleClick}
          key={i}
          className={returnClassNameForTab()}
        >
          {tabsProps[i].label}
        </Tab>
      );

      panelElements.push(
        <TabPanel key={`tabPanel-${i}`} className="rounded-xl p-3">
          {tabsProps[i].mainContent}
        </TabPanel>
      );
    }

    return { tabs: tabElements, tabsPanels: panelElements };
  }, [tabsProps, background]);

  return (
    <div>
      <TabGroup selectedIndex={selectedIndex} onChange={onChange}>
        <TabList className="flex gap-4 ">{tabs}</TabList>
        <hr className="border-gray-200 border-1 my-2" />
        <TabPanels>{tabsPanels}</TabPanels>
      </TabGroup>
    </div>
  );
};

export default CustomTabs;
