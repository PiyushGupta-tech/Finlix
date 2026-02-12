"use client";

import { useMemo, useState, useEffect, type ChangeEvent } from "react";
import { PencilIcon } from "@heroicons/react/20/solid";
import { Button, Input } from "@headlessui/react";
import { toast } from "react-toastify";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { useDispatch, useSelector } from "react-redux";

import CustomDialog from "@/components/CustomDialog/CustomDialog";
import type { RootState, AppDispatch } from "../store/store";
import { setClientCode, setApiKey } from "../store/slices/user/angelOneCredentialsSlice";
import { useEncryptedData } from "@/hooks/useEncryptedData";

import {
  PROFILE_DATA_HEADERS,
  type ProfileDataInterface,
  type BankDetails,
} from "./Profile.data";
import {
  useGetUserProfileQuery,
  useUpdateProfileMutation,
} from "../store/apis/authApi";

type EditableProfileField = Exclude<
  keyof ProfileDataInterface,
  "bankDetails"
>;

type BankErrors = Partial<Record<keyof BankDetails, string>>;

const UPI_REGEX = /^[\w.-]+@[\w.-]+$/;

const PROFILE_FIELD_VALIDATIONS: Partial<
  Record<EditableProfileField, (value: string) => string | null>
> = {
  email: (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
      ? null
      : "Please enter a valid email address.",
  phoneNumber: (value) =>
    /^\d{10}$/.test(value.trim())
      ? null
      : "Phone number must contain exactly 10 digits.",
  firstName: (value) =>
    value.trim().length > 0 ? null : "First name cannot be empty.",
  lastName: (value) =>
    value.trim().length > 0 ? null : "Last name cannot be empty.",
  userName: (value) =>
    value.trim().length > 0 ? null : "Username cannot be empty.",
  upiInfo: (value) =>
    UPI_REGEX.test(value.trim())
      ? null
      : "UPI must follow the pattern name@bank.",
};

const BANK_FIELD_VALIDATIONS: Record<
  keyof BankDetails,
  (value: string) => string | null
> = {
  accountNumber: (value) =>
    /^\d{6,18}$/.test(value.trim())
      ? null
      : "Account number should contain 6-18 digits.",
  accountHolderName: (value) =>
    value.trim().length > 0 ? null : "Account holder name is required.",
  ifscCode: (value) =>
    /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.toUpperCase().trim())
      ? null
      : "IFSC should match the format ABCD0XXXXXX.",
  bankName: (value) =>
    value.trim().length > 0 ? null : "Bank name cannot be empty.",
};

const validateProfileField = (
  key: EditableProfileField,
  value: string,
): string | null => {
  const validator = PROFILE_FIELD_VALIDATIONS[key];
  return validator ? validator(value) : null;
};

const validateBankDetails = (details: BankDetails): BankErrors => {
  return (Object.keys(details) as Array<keyof BankDetails>).reduce<BankErrors>(
    (errors, key) => {
      const validator = BANK_FIELD_VALIDATIONS[key];
      const error = validator ? validator(details[key]) : null;
      if (error) {
        errors[key] = error;
      }
      return errors;
    },
    {},
  );
};

const emptyBankDetails: BankDetails = {
  accountNumber: "",
  accountHolderName: "",
  ifscCode: "",
  bankName: "",
};

export default function ProfilePage() {
  const { data: profileData, isLoading, error: profileError } = useGetUserProfileQuery();
  const [updateProfile] = useUpdateProfileMutation();
  
  const dispatch = useDispatch<AppDispatch>();
  const angelOneCredentials = useSelector((state: RootState) => state.angelOneCredentials);
  
  // Encryption hook for handling sensitive data
  const { encrypt, decrypt, isReady: isEncryptionReady } = useEncryptedData();
  
  // State for decrypted sensitive fields
  const [decryptedBankDetails, setDecryptedBankDetails] = useState<BankDetails | null>(null);
  const [decryptedUpiInfo, setDecryptedUpiInfo] = useState<string>("");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [decryptedClientCode, setDecryptedClientCode] = useState<string>("");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [decryptedApiKey, setDecryptedApiKey] = useState<string>("");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isDecrypting, setIsDecrypting] = useState(false);

  const [selectedKey, setSelectedKey] = useState<EditableProfileField | null>(
    null,
  );
  const [fieldValue, setFieldValue] = useState("");
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  
  // Initialize with localStorage (persists across redirects), then Redux, then backend
  // Note: Backend returns nested structure: data.tokens.clientCode and data.tokens.apiKey
  const [localClientCode, setLocalClientCode] = useState<string>("");
  const [localApiKey, setLocalApiKey] = useState<string>("");

  // Load from localStorage on mount (highest priority - persists across redirects)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedClientCode = localStorage.getItem("angelOne_clientCode") || "";
      const storedApiKey = localStorage.getItem("angelOne_apiKey") || "";
      
      if (storedClientCode) {
        setLocalClientCode(storedClientCode);
        // Also sync to Redux if not already set
        if (!angelOneCredentials.clientCode) {
          dispatch(setClientCode(storedClientCode));
        }
      } else {
        // Fallback to Redux
        const fallbackClientCode = angelOneCredentials.clientCode || "";
        if (fallbackClientCode) {
          setLocalClientCode(fallbackClientCode);
        }
      }
      
      if (storedApiKey) {
        setLocalApiKey(storedApiKey);
        // Also sync to Redux if not already set
        if (!angelOneCredentials.apiKey) {
          dispatch(setApiKey(storedApiKey));
        }
      } else {
        // Fallback to Redux
        const fallbackApiKey = angelOneCredentials.apiKey || "";
        if (fallbackApiKey) {
          setLocalApiKey(fallbackApiKey);
        }
      }
      
      console.log("📦 Loaded credentials from localStorage:", {
        clientCode: storedClientCode ? `${storedClientCode.substring(0, 5)}...` : "empty",
        apiKey: storedApiKey ? `${storedApiKey.substring(0, 5)}...` : "empty",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount - dispatch and other values are stable

  // Sync local state with Redux when Redux changes (e.g., after Save button click)
  useEffect(() => {
    if (angelOneCredentials.clientCode && angelOneCredentials.clientCode !== localClientCode) {
      console.log("🔄 Syncing localClientCode from Redux:", angelOneCredentials.clientCode);
      setLocalClientCode(angelOneCredentials.clientCode);
    }
    if (angelOneCredentials.apiKey && angelOneCredentials.apiKey !== localApiKey) {
      console.log("🔄 Syncing localApiKey from Redux");
      setLocalApiKey(angelOneCredentials.apiKey);
    }
  }, [angelOneCredentials.clientCode, angelOneCredentials.apiKey, localClientCode, localApiKey]);


  // Decrypt sensitive data when loaded from API
  useEffect(() => {
    if (!isEncryptionReady || !decrypt) {
      console.log("⚠️ Encryption not ready yet, skipping decryption");
      return;
    }

    // Skip if no data to decrypt
    if (!profileData) {
      console.log("⚠️ No data to decrypt yet");
      return;
    }

    const decryptData = async () => {
      try {
        // Decrypt bank details (field‑by‑field, with graceful fallbacks)
        if (profileData?.bankDetails) {
          const {
            accountNumber: rawAccountNumber = "",
            accountHolderName: rawAccountHolderName = "",
            ifscCode: rawIfscCode = "",
            bankName: rawBankName = "",
          } = profileData.bankDetails;

          const [
            decryptedAccount,
            decryptedHolder,
            decryptedIfsc,
            decryptedBank,
          ] = await Promise.all([
            rawAccountNumber ? decrypt(rawAccountNumber) : Promise.resolve(""),
            rawAccountHolderName ? decrypt(rawAccountHolderName) : Promise.resolve(""),
            rawIfscCode ? decrypt(rawIfscCode) : Promise.resolve(""),
            rawBankName ? decrypt(rawBankName) : Promise.resolve(""),
          ]);

          // Prefer decrypted values when available, otherwise fall back to raw.
          // This ensures IFSC / bank name don't get "stuck" in encrypted form
          // even if earlier records were stored differently.
          setDecryptedBankDetails({
            accountNumber:
              (decryptedAccount ?? "").trim() || rawAccountNumber,
            accountHolderName:
              (decryptedHolder ?? "").trim() || rawAccountHolderName,
            ifscCode: (decryptedIfsc ?? "").trim() || rawIfscCode,
            bankName: (decryptedBank ?? "").trim() || rawBankName,
          });

          console.log("🔓 Bank details decrypted (with per‑field fallback)");
        }

        // Decrypt UPI info
        if (profileData?.upiInfo) {
          const decryptedUpi = await decrypt(profileData.upiInfo);
          if (decryptedUpi) {
            setDecryptedUpiInfo(decryptedUpi);
            console.log("🔓 UPI info decrypted successfully");
          }
        }

        // Note: AngelOne credentials are now stored in localStorage/Redux only
        // No longer fetching from backend API
      } catch (error) {
        console.error("❌ Decryption failed:", error);
        toast.error("Failed to decrypt sensitive data. Please log in again.");
      }
    };

    decryptData();
  }, [profileData, isEncryptionReady, decrypt, dispatch]);
  
  const [showBankDetailsDialog, setShowBankDetailsDialog] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const [bankDetails, setBankDetails] = useState<BankDetails>(emptyBankDetails);
  const [bankErrors, setBankErrors] = useState<BankErrors>({});

  const profileFieldEntries = useMemo(
    () => Object.keys(PROFILE_DATA_HEADERS) as Array<EditableProfileField>,
    [],
  );

  // Show error state if profile query fails
  if (profileError) {
    console.error("❌ Profile query error:", profileError);
    return (
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
        <div className="max-w-md rounded-3xl border border-red-400/20 bg-red-400/5 p-8 text-center">
          <p className="text-lg font-semibold text-red-300">Unable to load profile</p>
          <p className="mt-2 text-sm text-slate-300">
            {typeof profileError === 'object' && 'data' in profileError 
              ? String((profileError as { data?: { message?: string } }).data?.message || 'Unknown error')
              : 'Please try logging in again'}
          </p>
        </div>
      </section>
    );
  }

  if (isLoading || !profileData) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-12">
        <p className="text-sm font-medium text-slate-200/80">Loading profile…</p>
      </section>
    );
  }

  const handleEditField = (key: EditableProfileField) => {
    setSelectedKey(key);
    
    // Special handling for DOB - show calendar instead
    if (key === "dob") {
      const dobValue = profileData[key];
      if (dobValue) {
        setSelectedDate(new Date(dobValue as string));
      } else {
        setSelectedDate(new Date());
      }
      setShowCalendar(true);
      return;
    }
    
    // Use decrypted value for UPI info if available; otherwise only
    // fall back to raw value if it looks like a real UPI handle.
    if (key === "upiInfo") {
      const rawUpi = String(profileData[key] ?? "");
      if (decryptedUpiInfo) {
        setFieldValue(decryptedUpiInfo);
      } else if (UPI_REGEX.test(rawUpi)) {
        setFieldValue(rawUpi);
      } else {
        // Encrypted or invalid-looking value – start with empty input
        setFieldValue("");
      }
    } else {
      setFieldValue(String(profileData[key] ?? ""));
    }
    
    setFieldError(null);
    setShowUpdateDialog(true);
  };

  const handleUpdateDetails = async () => {
    if (!selectedKey) {
      return;
    }

    const trimmedValue = fieldValue.trim();
    const validationError = validateProfileField(selectedKey, trimmedValue);
    if (validationError) {
      setFieldError(validationError);
      return;
    }

    try {
      let updatedValue: string | number = 
        selectedKey === "phoneNumber" ? Number(trimmedValue) : trimmedValue;
      
      // Encrypt UPI info before saving
      if (selectedKey === "upiInfo" && encrypt) {
        const encrypted = await encrypt(trimmedValue);
        if (!encrypted) {
          toast.error("Failed to encrypt UPI info. Please try again.");
          return;
        }
        updatedValue = encrypted;
        console.log("🔒 UPI info encrypted before saving");
      }
      
      await updateProfile({ [selectedKey]: updatedValue }).unwrap();
      toast.success("Profile updated successfully");
      setShowUpdateDialog(false);
      setSelectedKey(null);
      setFieldError(null);
      
      // Update decrypted state if it's UPI info
      if (selectedKey === "upiInfo") {
        setDecryptedUpiInfo(trimmedValue);
      }
    } catch {
      toast.error("Unable to update profile right now.");
    }
  };

  const handleFieldChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setFieldValue(value);
    if (selectedKey) {
      setFieldError(validateProfileField(selectedKey, value));
    }
  };

  const handleBankDetailsOpen = () => {
    // Use decrypted bank details if available, otherwise use encrypted from profileData
    setBankDetails({
      accountNumber: decryptedBankDetails?.accountNumber ?? profileData.bankDetails?.accountNumber ?? "",
      accountHolderName: decryptedBankDetails?.accountHolderName ?? profileData.bankDetails?.accountHolderName ?? "",
      ifscCode: decryptedBankDetails?.ifscCode ?? profileData.bankDetails?.ifscCode ?? "",
      bankName: decryptedBankDetails?.bankName ?? profileData.bankDetails?.bankName ?? "",
    });
    setBankErrors({});
    setShowBankDetailsDialog(true);
  };

  const handleBankDetailChange = (
    key: keyof BankDetails,
    value: string,
  ) => {
    const formattedValue =
      key === "ifscCode" ? value.toUpperCase() : value;
    setBankDetails((prev) => ({
      ...prev,
      [key]: formattedValue,
    }));
    setBankErrors((prev) => {
      const next = { ...prev };
      const error = BANK_FIELD_VALIDATIONS[key](formattedValue);
      if (error) {
        next[key] = error;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const handleBankDetailsSave = async () => {
    const errors = validateBankDetails(bankDetails);
    if (Object.keys(errors).length > 0) {
      setBankErrors(errors);
      return;
    }

    if (!encrypt) {
      toast.error("Encryption not available. Please log in again.");
      return;
    }

    try {
      // Encrypt all bank details before saving
      const encryptedAccountNumber = await encrypt(bankDetails.accountNumber);
      const encryptedAccountHolderName = await encrypt(bankDetails.accountHolderName);
      const encryptedIfscCode = await encrypt(bankDetails.ifscCode);
      const encryptedBankName = await encrypt(bankDetails.bankName);

      if (!encryptedAccountNumber || !encryptedAccountHolderName || !encryptedIfscCode || !encryptedBankName) {
        toast.error("Failed to encrypt bank details. Please try again.");
        return;
      }

      const encryptedBankDetails: BankDetails = {
        accountNumber: encryptedAccountNumber,
        accountHolderName: encryptedAccountHolderName,
        ifscCode: encryptedIfscCode,
        bankName: encryptedBankName,
      };

      console.log("🔒 Bank details encrypted before saving");
      
      await updateProfile({ bankDetails: encryptedBankDetails }).unwrap();
      toast.success("Bank details updated successfully");
      setShowBankDetailsDialog(false);
      setBankErrors({});
      
      // Update decrypted state
      setDecryptedBankDetails(bankDetails);
    } catch {
      toast.error("Unable to update bank details right now.");
    }
  };

  const handleDateChange = (date: Date | null) => {
    if (date) {
      setSelectedDate(date);
    }
  };

  const handleSaveDob = async () => {
    try {
      await updateProfile({ dob: selectedDate.toISOString() }).unwrap();
      toast.success("Date of birth updated successfully");
      setShowCalendar(false);
    } catch {
      toast.error("Unable to update date of birth right now.");
    }
  };

  const formattedCreatedDate = profileData.createdAt
    ? new Date(profileData.createdAt).toLocaleDateString()
    : null;
  const rawPhone = profileData.phoneNumber
    ? profileData.phoneNumber.toString()
    : "";
  const formattedPhone =
    rawPhone.length === 10
      ? `+91 ${rawPhone.slice(0, 3)}-${rawPhone.slice(3, 6)}-${rawPhone.slice(6)}`
      : rawPhone;
  const heroInsights = [
    profileData.email
      ? `Primary email on record: ${profileData.email}`
      : "Add a verified email address to receive execution alerts.",
    formattedPhone
      ? `Registered mobile: ${formattedPhone}`
      : "Include your mobile number to enable 2FA prompts.",
    formattedCreatedDate
      ? `Finlix member since ${formattedCreatedDate}.`
      : "Complete your profile to unlock the funded desk journey.",
  ];

  return (
    <>
      <CustomDialog
        showDialog={showCalendar}
        mainHeader="Select Date of Birth"
        onCloseFn={() => setShowCalendar(false)}
      >
        <div className="flex w-full flex-col items-center gap-4">
          <div className="calendar-container w-full flex justify-center">
            <Calendar
              onChange={(value) => handleDateChange(value as Date)}
              value={selectedDate}
              maxDate={new Date()}
              className="rounded-xl border border-white/10 bg-slate-900/60 text-white shadow-lg"
            />
          </div>
          <style jsx global>{`
            .calendar-container .react-calendar {
              background: transparent;
              border: none;
              font-family: inherit;
            }
            .calendar-container .react-calendar__tile {
              color: white;
              border-radius: 8px;
            }
            .calendar-container .react-calendar__tile:enabled:hover,
            .calendar-container .react-calendar__tile:enabled:focus {
              background-color: rgba(52, 211, 153, 0.1);
            }
            .calendar-container .react-calendar__tile--active {
              background-color: rgb(52, 211, 153);
              color: rgb(15, 23, 42);
            }
            .calendar-container .react-calendar__tile--now {
              background-color: rgba(52, 211, 153, 0.2);
            }
            .calendar-container .react-calendar__navigation button {
              color: white;
              font-size: 1rem;
              font-weight: 600;
            }
            .calendar-container .react-calendar__navigation button:enabled:hover,
            .calendar-container .react-calendar__navigation button:enabled:focus {
              background-color: rgba(52, 211, 153, 0.1);
            }
            .calendar-container .react-calendar__month-view__weekdays {
              color: rgba(226, 232, 240, 0.7);
              font-weight: 600;
              text-transform: uppercase;
              font-size: 0.75rem;
            }
          `}</style>
          <p className="text-sm text-slate-200/80">
            Selected: {selectedDate.toLocaleDateString()}
          </p>
          <Button
            onClick={handleSaveDob}
            className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:w-1/2"
          >
            Save Date
          </Button>
        </div>
      </CustomDialog>

      <CustomDialog
        showDialog={showUpdateDialog}
        mainHeader="Update Details"
        onCloseFn={() => setShowUpdateDialog(false)}
      >
        <div className="flex w-full flex-col items-center gap-4">
          <Input
            value={fieldValue}
            className="w-full rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            onChange={handleFieldChange}
          />
          {fieldError && (
            <p className="self-start text-sm text-red-300">{fieldError}</p>
          )}
          <Button
            onClick={handleUpdateDetails}
            className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-70 sm:w-1/2"
            disabled={Boolean(fieldError)}
          >
            Update
          </Button>
        </div>
      </CustomDialog>

      <CustomDialog
        showDialog={showBankDetailsDialog}
        mainHeader="Update Bank Details"
        onCloseFn={() => setShowBankDetailsDialog(false)}
      >
        <div className="flex flex-col gap-4">
          <Input
            value={bankDetails.accountNumber}
            placeholder="Account Number"
            className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            onChange={(event) =>
              handleBankDetailChange("accountNumber", event.target.value)
            }
          />
          {bankErrors.accountNumber && (
            <p className="text-sm text-red-300">{bankErrors.accountNumber}</p>
          )}
          <Input
            value={bankDetails.accountHolderName}
            placeholder="Account Holder Name"
            className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            onChange={(event) =>
              handleBankDetailChange("accountHolderName", event.target.value)
            }
          />
          {bankErrors.accountHolderName && (
            <p className="text-sm text-red-300">
              {bankErrors.accountHolderName}
            </p>
          )}
          <Input
            value={bankDetails.ifscCode}
            placeholder="IFSC Code"
            className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            onChange={(event) =>
              handleBankDetailChange("ifscCode", event.target.value)
            }
          />
          {bankErrors.ifscCode && (
            <p className="text-sm text-red-300">{bankErrors.ifscCode}</p>
          )}
          <Input
            value={bankDetails.bankName}
            placeholder="Bank Name"
            className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-sm text-white placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            onChange={(event) =>
              handleBankDetailChange("bankName", event.target.value)
            }
          />
          {bankErrors.bankName && (
            <p className="text-sm text-red-300">{bankErrors.bankName}</p>
          )}
          <Button
            onClick={handleBankDetailsSave}
            className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-70 sm:w-1/2 self-center"
            disabled={Object.keys(validateBankDetails(bankDetails)).length > 0}
          >
            Save
          </Button>
        </div>
      </CustomDialog>


      <section className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 py-12 text-white">
        <div className="mx-auto max-w-5xl px-6 lg:px-8 space-y-10">
          <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur">
            <div className="pointer-events-none absolute -top-36 right-0 h-72 w-72 translate-x-12 rounded-full bg-emerald-400/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-0 h-60 w-60 -translate-x-12 rounded-full bg-indigo-500/10 blur-3xl" />
            <div className="relative space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/90">
                Trader Identity
              </span>
              <h1 className="text-3xl font-black leading-tight sm:text-5xl">
                Manage your Finlix profile, {profileData.firstName ?? "Trader"}
              </h1>
              <p className="max-w-2xl text-sm text-slate-200/90 sm:text-lg">
                Keep your contact details, trading credentials, and bank
                preferences up to date so payouts and alerts never miss you.
              </p>
              <ul className="space-y-3 text-sm text-slate-200/80 sm:text-base">
                {heroInsights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl bg-white/5 p-3 backdrop-blur-sm"
                  >
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </header>

          <div className="space-y-10">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold sm:text-3xl">
                    Personal details
                  </h2>
                  <p className="text-sm text-slate-200/80 sm:text-base">
                    Tap the edit icon to update your contact or identity fields.
                  </p>
                </div>
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/80">
                  Secure & encrypted
                </span>
              </div>
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {profileFieldEntries.map((key) => {
                  const rawValue = profileData[key];
                  
                  // Use decrypted UPI info if available; otherwise only show
                  // raw value if it looks like a valid UPI handle. This avoids
                  // rendering encrypted blobs when decryption is unavailable.
                  let displayValue: string;
                  if (key === "upiInfo") {
                    const rawUpi = rawValue ? String(rawValue) : "";
                    if (decryptedUpiInfo) {
                      displayValue = decryptedUpiInfo;
                    } else if (UPI_REGEX.test(rawUpi)) {
                      displayValue = rawUpi;
                    } else {
                      displayValue = "Not provided";
                    }
                  } else {
                    displayValue = rawValue
                      ? key === "dob" || key === "createdAt"
                        ? new Date(rawValue as string).toLocaleDateString()
                        : String(rawValue)
                      : "Not provided";
                  }

                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
                            {PROFILE_DATA_HEADERS[key]}
                          </p>
                          <p
                            className={`text-lg font-semibold ${
                              displayValue === "Not provided"
                                ? "text-slate-300/60"
                                : "text-white"
                            }`}
                          >
                            {displayValue}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEditField(key)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-emerald-400/60 text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                          aria-label={`Edit ${PROFILE_DATA_HEADERS[key]}`}
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold sm:text-2xl">
                    Bank details
                  </h3>
                  <p className="text-sm text-slate-200/80 sm:text-base">
                    Withdrawals are processed to your verified account only.
                  </p>
                </div>
                <Button
                  className="rounded-full border border-emerald-400/60 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:border-emerald-300 hover:text-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  onClick={handleBankDetailsOpen}
                >
                  Edit
                </Button>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <BankDetailRow
                  label="Account Number"
                  value={
                    decryptedBankDetails?.accountNumber ??
                    profileData.bankDetails?.accountNumber
                  }
                />
                <BankDetailRow
                  label="Account Holder Name"
                  value={
                    decryptedBankDetails?.accountHolderName ??
                    profileData.bankDetails?.accountHolderName
                  }
                />
                <BankDetailRow
                  label="IFSC Code"
                  value={
                    decryptedBankDetails?.ifscCode ??
                    profileData.bankDetails?.ifscCode
                  }
                />
                <BankDetailRow
                  label="Bank Name"
                  value={
                    decryptedBankDetails?.bankName ??
                    profileData.bankDetails?.bankName
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function BankDetailRow({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  const trimmedValue = value?.trim() ?? "";
  const hasValue = trimmedValue.length > 0;
  const displayValue = hasValue ? trimmedValue : "Not provided";

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/50 p-4 shadow-inner">
      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300/70">
        {label}
      </span>
      <span
        className={`text-lg font-semibold ${
          hasValue ? "text-white" : "text-slate-200/60"
        }`}
      >
        {displayValue}
      </span>
    </div>
  );
}
