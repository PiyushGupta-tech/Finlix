'use client';

import { useCallback, useMemo, useState, type ChangeEvent } from "react";
import { Button } from "@headlessui/react";
import { CheckIcon, ViewColumnsIcon, XMarkIcon } from "@heroicons/react/20/solid";
import { toast } from "react-toastify";
import { formatCurrency } from "@/utils/numberFormat";

import {
  challengesHistoryState,
  type ChallengeApprovalStatus,
  type ChallengesHistoryByStatus,
  type ChallengesHistoryTableInterface,
} from "./ChallengesHistoryTable.data";
import CustomDialog from "../CustomDialog/CustomDialog";
import GenericTable, { type CustomColumnDef } from "../admin/GenericTable/GenericTable";
import { useApproveOrRejectChallengeRequestMutation } from "@/app/store/apis/admin/transactionsHistory";

interface ChallengesHistoryProps {
  activeChallengeState: ChallengeApprovalStatus;
  searchText: string;
  transactionsForChallenges?: ChallengesHistoryByStatus;
  isLoading?: boolean;
}

type TransactionDecision = "Approve" | "Reject";

const REASON_PLACEHOLDER = "Write your paragraph here...";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const STATUS_BADGE_STYLES: Record<ChallengeApprovalStatus, string> = {
  Pending: "bg-yellow-400/10 text-amber-200 ring-1 ring-amber-300/40",
  Approved: "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-300/40",
  Rejected: "bg-red-400/10 text-red-200 ring-1 ring-red-300/40",
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
};

const ChallengesHistoryTable = ({
  activeChallengeState,
  searchText,
  transactionsForChallenges,
  isLoading = false,
}: ChallengesHistoryProps) => {
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [transactionType, setTransactionType] =
    useState<TransactionDecision>("Approve");
  const [selectedTransaction, setSelectedTransaction] =
    useState<ChallengesHistoryTableInterface | null>(null);
  const [reasoning, setReasoning] = useState("");
  const [transactionDetailsId, setTransactionDetailsId] = useState<string | null>(
    null,
  );

  const [approveOrRejectMutation, { isLoading: isSubmittingDecision }] =
    useApproveOrRejectChallengeRequestMutation();

  const currentRowData = useMemo<ChallengesHistoryTableInterface[]>(
    () => {
      const rows =
        transactionsForChallenges?.[activeChallengeState] ??
        transactionsForChallenges?.[challengesHistoryState.Pending] ??
        [];

      return rows.map((row) => ({
        ...row,
        action: row.action,
      }));
    },
    [activeChallengeState, transactionsForChallenges],
  );

  const handleActionClick = useCallback(
    (type: TransactionDecision, row: ChallengesHistoryTableInterface) => {
      setTransactionType(type);
      setSelectedTransaction(row);
      setReasoning("");
      setShowApprovalDialog(true);
    },
    [],
  );

  const handleTransactionDialogOpen = useCallback((transactionId: string) => {
    setTransactionDetailsId(transactionId);
  }, []);

  const handleTransactionDialogClose = useCallback(() => {
    setTransactionDetailsId(null);
  }, []);

  const handleReasonChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setReasoning(event.target.value);
  };

  const handleApproveOrReject = async () => {
    if (!selectedTransaction) {
      return;
    }

    try {
      await approveOrRejectMutation({
        userName: selectedTransaction.userName,
        Approved: transactionType === "Approve",
        Reasoning: reasoning,
        uuid: selectedTransaction.uuid,
      }).unwrap();

      toast.success("User notified successfully!");
      setShowApprovalDialog(false);
    } catch {
      toast.error("We encountered an error. Please try again later.");
    }
  };

  const challengeHistoryColumnDefs = useMemo<
    CustomColumnDef<ChallengesHistoryTableInterface>[]
  >(
    () => [
      {
        field: "name",
        headerName: "NAME",
        flex: 1,
        cellRenderer: (params: { value?: string; data?: ChallengesHistoryTableInterface }) => (
          <ChallengeNameCell name={params.value as string} />
        ),
      },
      {
        field: "challengeType",
        headerName: "CHALLENGE TYPE",
        flex: 1,
        cellRenderer: (params: { value?: string; data?: ChallengesHistoryTableInterface }) => {
          return(  <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-200 ring-1 ring-indigo-300/30">
            {(params.value ?? "").replace("Challenge","").trim()}
          </span>)
        },
      },
      {
        field: "challengesBought",
        headerName: "TOTAL CHALLENGES",
        flex: 1,
        cellRenderer: (params: { value?: number; data?: ChallengesHistoryTableInterface }) => (
          <span className="font-semibold text-emerald-200">
            {formatCurrency(params.value ?? 0, false)}
          </span>
        ),
      },
      {
        field: "joined",
        headerName: "JOINED ON",
        flex: 1,
        cellRenderer: (params: { value?: string; data?: ChallengesHistoryTableInterface }) => (
          <span className="text-sm text-slate-200">{formatDate(params.value)}</span>
        ),
      },
      {
        field: "transactionID",
        headerName: "REFERENCE",
        flex: 1.2,
        cellRenderer: (params: { value?: string; data?: ChallengesHistoryTableInterface }) => (
          <TransactionIdCell
            transactionId={params.value as string}
            onShowDetails={handleTransactionDialogOpen}
          />
        ),
      },
      {
        field: "status",
        headerName: "STATUS",
        flex: 0.8,
        valueGetter: () => activeChallengeState,
        cellRenderer: (params: { value?: ChallengeApprovalStatus; data?: ChallengesHistoryTableInterface }) => {
          const status = params.value ?? activeChallengeState;
          return <StatusCell status={status} />;
        },
      },
      {
        field: "action",
        headerName: "ACTION",
        flex: 1.2,
        cellRenderer: (params: { value?: unknown; data?: ChallengesHistoryTableInterface }) => (
          <ActionCell
            row={params.data as ChallengesHistoryTableInterface}
            status={activeChallengeState}
            onAction={handleActionClick}
          />
        ),
      },
    ],
    [activeChallengeState, handleActionClick, handleTransactionDialogOpen],
  );

  const dialogs = (
    <>
      <CustomDialog
        mainHeader={`${transactionType} Transaction`}
        showDialog={showApprovalDialog}
        onCloseFn={() => setShowApprovalDialog(false)}
      >
        <h1 className="text-xl text-gray-300 font-bold">
          Do you want to {transactionType} the Transaction ID:
          <span
            className={
              transactionType === "Approve" ? "text-green-400" : "text-red-400"
            }
          >
            {" "}
            {selectedTransaction?.transactionID}
          </span>
        </h1>
        <h3 className="text-lg text-gray-300 font-semibold">
          Please state your reason:
        </h3>
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Reasoning</span>
          <textarea
            value={reasoning}
            onChange={handleReasonChange}
            placeholder={REASON_PLACEHOLDER}
            rows={6}
            className="mt-1 block w-full resize-none rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none transition"
          />
        </label>
        <div className="flex justify-self-center">
          <Button
            onClick={handleApproveOrReject}
            className={`${
              transactionType === "Approve" ? "bg-green-200" : "bg-red-200"
            } p-2 rounded-xl text-sm hover:animate-pulse cursor-pointer`}
            disabled={isSubmittingDecision}
          >
            {transactionType === "Approve" ? "Approve" : "Reject"}
          </Button>
        </div>
      </CustomDialog>

      <CustomDialog
        mainHeader="Transaction ID"
        showDialog={Boolean(transactionDetailsId)}
        onCloseFn={handleTransactionDialogClose}
      >
        <h1 className="text-white text-2xl mt-4">{transactionDetailsId}</h1>
      </CustomDialog>
    </>
  );

  if (isLoading) {
    return (
      <>
        {dialogs}
        <div className="grid gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <div className="h-4 w-2/3 rounded-full bg-white/10" />
              <div className="mt-4 h-3 w-1/2 rounded-full bg-white/10" />
              <div className="mt-6 h-4 w-1/3 rounded-full bg-white/10" />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (!currentRowData.length) {
    return (
      <>
        {dialogs}
        <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-10 text-center text-slate-200">
          <p className="text-sm font-medium">
            No {activeChallengeState.toLowerCase()} challenge requests found right now.
          </p>
          {searchText && (
            <p className="mt-3 text-xs text-slate-400">
              Try adjusting your search for{" "}
              <span className="text-emerald-300">“{searchText}”</span>.
            </p>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="ag-theme-quartz-dark">
      {dialogs}
      <GenericTable
        searchText={searchText}
        columnDefs={challengeHistoryColumnDefs}
        rowData={currentRowData}
      />
    </div>
  );
};

export default ChallengesHistoryTable;

type TransactionIdCellProps = {
  transactionId: string;
  onShowDetails: (transactionId: string) => void;
};

function TransactionIdCell({
  transactionId,
  onShowDetails,
}: TransactionIdCellProps) {
  return (
    <div className="flex justify-center">
      {/* <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3 py-1.5 text-xs font-semibold text-indigo-100 transition hover:border-indigo-300 hover:text-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 min-h-[32px]"
        onClick={() => onShowDetails(transactionId)}
        aria-label={`View details for transaction ${transactionId}`}
        title={transactionId}
      > */}
        <ViewColumnsIcon onClick={() => onShowDetails(transactionId)} className="w-4 h-4 flex-shrink-0" />
        {/* <span className="truncate max-w-[120px] text-left text-xs font-medium uppercase tracking-wide">
          {transactionId}
        </span>
      </button>
      <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
        {transactionId}
        <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
      </div> */}
    </div>
  );
}

type ActionCellProps = {
  row: ChallengesHistoryTableInterface;
  status: ChallengeApprovalStatus;
  onAction: (type: TransactionDecision, row: ChallengesHistoryTableInterface) => void;
};

type ChallengeNameCellProps = {
  name: string;
};

function ChallengeNameCell({ name }: ChallengeNameCellProps) {
  return (
    <div className="relative group">
      <button
        type="button"
        className="inline-flex items-center rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 min-h-[32px] max-w-full"
        title={name}
      >
        <span className="truncate text-white">{name}</span>
      </button>
      <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block z-50 px-2 py-1 bg-gray-900 text-white text-xs rounded shadow-lg whitespace-nowrap pointer-events-none">
        {name}
        <div className="absolute left-4 top-full w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
      </div>
    </div>
  );
}

type StatusCellProps = {
  status: ChallengeApprovalStatus;
};

function StatusCell({ status }: StatusCellProps) {
  return (
    <div className="">
      {status === "Approved" ? <CheckIcon className="w-5 h-5 text-green-400"/> : <XMarkIcon className="w-5 h-5 text-red-400"/>}
    </div>
  );
}

function ActionCell({ row, status, onAction }: ActionCellProps) {
  if (status !== challengesHistoryState.Pending) {
    return null;
  }

  return (
    <div className="flex items-center justify-center gap-4 px-1">
      <button
        type="button"
        onClick={() => onAction("Approve", row)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-400/10 text-emerald-100 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-400/20 hover:text-emerald-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        aria-label={`Approve challenge for ${row.name}`}
      >
        <CheckIcon className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onAction("Reject", row)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-400/40 bg-red-400/10 text-red-100 shadow-sm transition hover:border-red-300 hover:bg-red-400/20 hover:text-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
        aria-label={`Reject challenge for ${row.name}`}
      >
        <XMarkIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
