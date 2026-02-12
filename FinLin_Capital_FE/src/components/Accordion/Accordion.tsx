import { type ReactNode } from "react";
import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import { ChevronDownIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";

interface AccordionInterface {
  title: ReactNode;
  children: ReactNode;
  showStatusChip?: boolean;
  active?: boolean;
  startTradingButton?: ReactNode;
}

const Accordion = ({
  children,
  title,
  showStatusChip = false,
  active = true,
  startTradingButton,
}: AccordionInterface) => {

  return (
    <Disclosure as="div" className="w-full shadow-lg p-5 rounded-lg ">
      {({ open }) => (
        <>
          <DisclosureButton className="w-full flex  justify-between border-b pb-2 font-semibold text-xl text-brand-100 text-left">
            {title}
            <div className="flex items-center gap-2">
              {showStatusChip && (
                <>
                {startTradingButton}

                  <p
                    className={`${
                      active ? "text-green-600" : "text-red-600"
                    } text-sm`}
                  >
                    {active ? "Active" : "Inactive"}
                  </p>
                </>
              )}
              <ChevronDownIcon className={clsx("w-5", open && "rotate-180")} />
            </div>
          </DisclosureButton>
          <div className="overflow-hidden ">
            <DisclosurePanel
              
              transition={true}
              className="origin-top transition duration-200 ease-out data-closed:-translate-y-6 data-closed:opacity-0"
            >
              {children}
            </DisclosurePanel>
          </div>
        </>
      )}
    </Disclosure>
  );
};

export default Accordion;
