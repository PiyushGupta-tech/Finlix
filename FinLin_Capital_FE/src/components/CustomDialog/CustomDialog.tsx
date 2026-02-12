import { Fragment, type ReactNode } from "react";
import { Dialog, DialogPanel, DialogTitle, Transition } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/20/solid";

type CustomDialogType = {
  showDialog: boolean;
  onCloseFn: () => void;
  mainHeader: string;
  children: ReactNode;
};

const CustomDialog = ({
  showDialog,
  onCloseFn,
  mainHeader,
  children,
}: CustomDialogType) => {
  return (
    <Transition show={showDialog} as={Fragment}>
      <Dialog onClose={onCloseFn} className="relative z-50">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 backdrop-blur-md" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center px-4 py-8">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 translate-y-8 scale-95"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 translate-y-4 scale-95"
            >
              <DialogPanel className="relative w-full max-w-3xl space-y-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-slate-900/70 p-8 shadow-2xl">
                <DialogTitle className="font-bold text-2xl text-white">
                  <div className="flex items-center justify-between">
                    <p>{mainHeader}</p>
                    <button
                      type="button"
                      onClick={onCloseFn}
                      className="rounded-full p-1 text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
                      aria-label="Close dialog"
                    >
                      <XMarkIcon className="h-6 w-6" />
                    </button>
                  </div>
                </DialogTitle>
                <div className="text-white">{children}</div>
              </DialogPanel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default CustomDialog;
