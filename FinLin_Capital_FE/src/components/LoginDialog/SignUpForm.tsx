import { useState, type ChangeEvent, useMemo, useCallback, useEffect } from "react";
import { Button, Field, Fieldset, Input, Label, Legend } from "@headlessui/react";
import { useSearchParams } from "next/navigation";
import Calendar from "react-calendar";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

import {
  loginAction,
  showLoginDialogBox,
} from "@/app/store/slices/user/authSlice";
import { useRegisterUserMutation } from "@/app/store/apis/authApi";
import { useValidateReferralCodeQuery } from "@/app/store/apis/referral/referralApi";
import { SignUpDataLabels } from "./LoginDialog.data";
import type { SignUpStateType } from "@/app/store/slices/user/signUpSlice";
import { setAuthCookie } from "@/lib/auth";
import { AppDispatch } from "@/app/store/store";
import TermsAndConditions from "./TermsAndConditions";

type SignUpErrors = Partial<Record<keyof SignUpStateType, string>>;

type CalendarComponentProps = {
  showCalendar: boolean;
  value: Date | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (value: any) => void;
};

const CalendarComponent = ({
  showCalendar,
  value,
  onChange,
}: CalendarComponentProps) => (
  <div
    className={`${
      !showCalendar && "hidden"
    } absolute z-10 mt-2 shadow-lg bg-white rounded-md`}
  >
    <Calendar onChange={onChange} value={value || undefined} />
  </div>
);

const ReferralCodeValidation = ({ code }: { code: string }) => {
  const trimmed = code.trim().toUpperCase();
  const { data, isLoading } = useValidateReferralCodeQuery(trimmed, {
    skip: trimmed.length < 3,
  });
  if (trimmed.length < 3 || isLoading) return null;
  if (!data) return null;
  return (
    <p
      className={`text-xs mt-1 ${
        data.valid ? "text-emerald-400" : "text-amber-400"
      }`}
    >
      {data.valid
        ? `Valid! Referred by ${data.name || "partner"}`
        : "Invalid or inactive referral code"}
    </p>
  );
};

// Validation patterns matching backend
const emailPattern = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{6,}$/;
const phonePattern = /^[\+]?[1-9][\d]{0,15}$/;
const userNamePattern = /^[a-zA-Z0-9_]+$/;

const validateSignUp = (data: SignUpStateType): SignUpErrors => {
  const errors: SignUpErrors = {};
  const trimmedFirstName = String(data.firstName || "").trim();
  const trimmedLastName = String(data.lastName || "").trim();
  const trimmedEmail = String(data.email || "").trim();
  const trimmedPhoneNumber = String(data.phoneNumber || "").trim();
  const trimmedUserName = String(data.userName || "").trim();
  const trimmedPassword = String(data.password || "").trim();

  // First Name validation
  if (!trimmedFirstName) {
    errors.firstName = "First name is required";
  } else if (trimmedFirstName.length < 2) {
    errors.firstName = "First name must be at least 2 characters long";
  } else if (trimmedFirstName.length > 50) {
    errors.firstName = "First name cannot exceed 50 characters";
  }

  // Last Name validation
  if (!trimmedLastName) {
    errors.lastName = "Last name is required";
  } else if (trimmedLastName.length < 2) {
    errors.lastName = "Last name must be at least 2 characters long";
  } else if (trimmedLastName.length > 50) {
    errors.lastName = "Last name cannot exceed 50 characters";
  }

  // Email validation
  if (!trimmedEmail) {
    errors.email = "Email is required";
  } else if (!emailPattern.test(trimmedEmail)) {
    errors.email = "Please provide a valid email address";
  }

  // Phone Number validation (optional)
  if (trimmedPhoneNumber && !phonePattern.test(trimmedPhoneNumber)) {
    errors.phoneNumber = "Please provide a valid phone number (e.g., +1234567890)";
  }

  // Username validation
  if (!trimmedUserName) {
    errors.userName = "Username is required";
  } else if (trimmedUserName.length < 3) {
    errors.userName = "Username must be at least 3 characters long";
  } else if (trimmedUserName.length > 30) {
    errors.userName = "Username cannot exceed 30 characters";
  } else if (!userNamePattern.test(trimmedUserName)) {
    errors.userName = "Username can only contain letters, numbers, and underscores";
  }

  // Date of Birth validation
  if (!data.dob) {
    errors.dob = "Date of birth is required";
  } else {
    const dobDate = new Date(data.dob);
    if (isNaN(dobDate.getTime())) {
      errors.dob = "Please select a valid date";
    } else if (dobDate > new Date()) {
      errors.dob = "Date of birth cannot be in the future";
    }
  }

  // Password validation
  if (!trimmedPassword) {
    errors.password = "Password is required";
  } else if (trimmedPassword.length < 6) {
    errors.password = "Password must be at least 6 characters long";
  } else if (trimmedPassword.length > 128) {
    errors.password = "Password must be less than 128 characters";
  } else if (!passwordPattern.test(trimmedPassword)) {
    errors.password = "Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character";
  }

  // Terms and Conditions validation
  if (!data.termsAccepted) {
    errors.termsAccepted = "You must accept the Terms & Conditions to proceed";
  }

  return errors;
};

const SignUpForm = () => {
  const [showCalendar, setShowCalendar] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [calendarValue, setCalendarValue] = useState<Date | null>(null);
  const searchParams = useSearchParams();
  const refFromUrl = searchParams.get("ref") || undefined;

  const [signUpDataState, setSignUpDataState] = useState<SignUpStateType>({
    firstName: "",
    lastName: "",
    phoneNumber: null,
    email: "",
    userName: "",
    dob: "",
    password: "",
    termsAccepted: false,
    referralCode: refFromUrl || "",
  });
  const [touched, setTouched] = useState<Record<keyof SignUpStateType, boolean>>({
    firstName: false,
    lastName: false,
    email: false,
    phoneNumber: false,
    userName: false,
    dob: false,
    password: false,
    termsAccepted: false,
    referralCode: false,
  });
  const [registerUser, { isLoading }] = useRegisterUserMutation();

  // Pre-fill referral code from URL
  useEffect(() => {
    if (refFromUrl && !signUpDataState.referralCode) {
      setSignUpDataState((prev) => ({ ...prev, referralCode: refFromUrl }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refFromUrl]);
  const dispatch = useDispatch<AppDispatch>();

  const errors = useMemo(() => validateSignUp(signUpDataState), [signUpDataState]);

  const markFieldTouched = useCallback((field: keyof SignUpStateType) => {
    setTouched((previous) => ({
      ...previous,
      [field]: true,
    }));
  }, []);

  const handleSignUp = async () => {
    // Mark all fields as touched
    Object.keys(signUpDataState).forEach((key) => {
      markFieldTouched(key as keyof SignUpStateType);
    });

    // Validate before submitting
    const validationErrors = validateSignUp(signUpDataState);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Please fix the validation errors before submitting.");
      return;
    }

    try {
      const payload = { ...signUpDataState };
      if (!payload.referralCode?.trim()) {
        delete payload.referralCode;
      }
      const response = await registerUser(payload).unwrap();
      const token = response.data?.token;
      const userData = response.data?.user;

      if (token && userData) {
        setAuthCookie(token, userData);
      }

      dispatch(loginAction(userData ?? null));
      dispatch(showLoginDialogBox());

      toast.success("Registration successful! You are now logged in.");
    } catch {
      toast.error("Registration failed. Please try again.");
    }
  };

  const handleInputChange = (
    key: keyof SignUpStateType,
    value: string | number | boolean,
  ) => {
    setSignUpDataState((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const renderErrorMessage = (field: keyof SignUpStateType) => {
    if (!touched[field]) {
      return null;
    }
    const message = errors[field];
    if (!message) {
      return null;
    }

    return <p className="text-xs font-medium text-rose-300 mt-1">{message}</p>;
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleCalendarChange = (value: any) => {
    if (!value) {
      return;
    }

    // Handle array (range) or single date
    const selectedDate = Array.isArray(value) ? value[0] : value;
    if (!selectedDate || !(selectedDate instanceof Date)) {
      return;
    }

    setCalendarValue(selectedDate);
    handleInputChange("dob", selectedDate.toISOString());
    markFieldTouched("dob");
  };

  return (
    <div className="w-full  mt-9 text-black">
      <Fieldset className="space-y-6 rounded-xl ">
        <Legend className="text-base/7 font-semibold  ">
          <div className="grid grid-cols-2 gap-4">
            {Object.keys(SignUpDataLabels).map((key) => {
              const typekey = key as keyof typeof SignUpDataLabels;
              const signUpKey = key as keyof SignUpStateType;
              return (
                <Field key={key}>
                  <Label className="block text-white">
                    {SignUpDataLabels[typekey]}
                  </Label>
                  {key === "dob" ? (
                    <>
                      <Input
                        className={`mt-1 block bg-white rounded-lg w-4/5 px-2 py-1 ${
                          touched.dob && errors.dob
                            ? "border-2 border-rose-400"
                            : ""
                        }`}
                        name="dob"
                        value={calendarValue ? calendarValue.toLocaleDateString() : ""}
                        placeholder="Select date of birth"
                        onFocus={() => {
                          setShowCalendar(true);
                          markFieldTouched("dob");
                        }}
                        onBlur={() => markFieldTouched("dob")}
                        readOnly
                        onChange={() => setShowCalendar(true)}
                      />
                      <CalendarComponent
                        value={calendarValue}
                        showCalendar={showCalendar}
                        onChange={handleCalendarChange}
                      />
                      {renderErrorMessage("dob")}
                    </>
                  ) : (
                    <>
                      <Input
                        className={`mt-1 block bg-white rounded-lg w-4/5 px-2 py-1 ${
                          touched[signUpKey] && errors[signUpKey]
                            ? "border-2 border-rose-400"
                            : ""
                        }`}
                        name={key}
                        type={
                          key === "password"
                            ? "password"
                            :  "text"
                        }
                        value={
                          signUpKey === "phoneNumber"
                            ? String(signUpDataState[signUpKey] || "")
                            : String(signUpDataState[signUpKey] || "")
                        }
                        onFocus={() => setShowCalendar(false)}
                        onBlur={() => markFieldTouched(signUpKey)}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          const { value } = event.target;
                          handleInputChange(
                            signUpKey,
                            value
                          );
                        }}
                      />
                      {renderErrorMessage(signUpKey)}
                    </>
                  )}
                </Field>
              );
            })}
          </div>

          {/* Referral Code (optional) */}
          <Field className="mt-4 col-span-2">
            <Label className="block text-white">Referral Code (optional)</Label>
            <div className="relative">
              <Input
                className="mt-1 block bg-white rounded-lg w-4/5 px-2 py-1"
                name="referralCode"
                type="text"
                value={String(signUpDataState.referralCode || "")}
                placeholder="Enter referral code if you have one"
                onBlur={() => markFieldTouched("referralCode")}
                onChange={(event: ChangeEvent<HTMLInputElement>) => {
                  handleInputChange("referralCode", event.target.value.trim().toUpperCase());
                }}
              />
              {signUpDataState.referralCode && (
                <ReferralCodeValidation code={signUpDataState.referralCode} />
              )}
            </div>
          </Field>
          
          {/* Terms and Conditions Checkbox */}
          <Field className="mt-4">
            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="termsAccepted"
                checked={signUpDataState.termsAccepted}
                onChange={(e) => {
                  handleInputChange("termsAccepted", e.target.checked);
                  markFieldTouched("termsAccepted");
                }}
                onBlur={() => markFieldTouched("termsAccepted")}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-100 focus:ring-brand-100"
              />
              <Label htmlFor="termsAccepted" className="text-sm text-white cursor-pointer">
                I accept the{" "}
                <button
                  type="button"
                  onClick={() => setShowTermsModal(true)}
                  className="text-brand-100 underline hover:text-brand-200"
                >
                  Terms & Conditions
                </button>
              </Label>
            </div>
            {renderErrorMessage("termsAccepted")}
          </Field>

          <div className="flex justify-center">
            <Button
              className={`rounded ${
                isLoading && "animate-pulse"
              }  cursor-pointer bg-brand-100 px-4 py-2 text-sm text-white data-active:bg-sky-700 data-hover:bg-sky-500 mt-3`}
              onClick={handleSignUp}
            >
              Sign Up
            </Button>
          </div>
        </Legend>
      </Fieldset>
      
      <TermsAndConditions
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />
    </div>
  );
};

export default SignUpForm;
