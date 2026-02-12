import CustomDialog from "@/components/CustomDialog/CustomDialog";
import { Button } from "@headlessui/react";
import React, { useState } from "react";

const WithdrawFunds = () => {
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  return (
    <div>
      <div className="flex justify-self-end mb-3">
        <Button
          onClick={() => setShowWithdrawDialog(true)}
          className="text-gray-500 text-sm hover:bg-green-100 p-2 rounded-lg bg-green-200 cursor-pointer"
        >
          Withdraw Funds
        </Button>
      </div>
      <CustomDialog
        mainHeader="Withdraw Funds"
        onCloseFn={() => setShowWithdrawDialog(false)}
        showDialog={showWithdrawDialog}
      >
        <div className="text-white flex flex-col gap-5">
          <p className="text-xl mb-3">
            {" "}
            You can only withdraw 60% of the total:{" "}
            <span className="text-green-400"> ₹60,000</span>
          </p>
          <p className="text-lg mb-3">
            {" "}
            Withdraw 20% of total:{" "}
            <span className="text-green-400"> ₹12,000</span>
          </p>
          <h1>Confirm your bank details</h1>
          <div className=" rounded-lg bg-white/15 p-3 mb-4">
            999999999999@yescred
          </div>
          <Button
            onClick={() => setShowWithdrawDialog(false)}
            className="w-1/3 text-gray-500 text-sm hover:bg-green-100 p-2 rounded-lg bg-green-200 cursor-pointer">
            Withdraw Funds
          </Button>
        </div>
      </CustomDialog>
    </div>
  );
};

export default WithdrawFunds;
