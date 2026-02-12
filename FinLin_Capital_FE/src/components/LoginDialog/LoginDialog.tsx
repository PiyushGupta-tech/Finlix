"use client";

import {
  useCallback,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Button,
  Field,
  Fieldset,
  Input,
  Label,
  Legend,
} from "@headlessui/react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/20/solid";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";

import { useLoginMutation } from "@/app/store/apis/authApi";
import {
  loginAction,
  showLoginDialogBox,
} from "@/app/store/slices/user/authSlice";
import { AppDispatch, RootState } from "@/app/store/store";
import { setAuthCookie } from "@/lib/auth";
import CustomDialog from "../CustomDialog/CustomDialog";
import CustomTabs from "../Tabs/Tabs";
import SignUpForm from "./SignUpForm";

type LoginFormState = {
  email: string;
  password: string;
};

type LoginErrors = Partial<Record<keyof LoginFormState, string>>;

const initialLoginState: LoginFormState = {
  email: "",
  password: "",
};

const validateLogin = ({ email, password }: LoginFormState): LoginErrors => {
  const errors: LoginErrors = {};
  const trimmedEmail = email.trim();
  const trimmedPassword = password.trim();

  if (!trimmedEmail) {
    errors.email = "Email is required.";
  } else if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(trimmedEmail)) {
    errors.email = "Enter a valid email address.";
  }

  if (!trimmedPassword) {
    errors.password = "Password is required.";
  } else if (trimmedPassword.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }

  return errors;
};

const LoginDialog = () => {
  const [loginUser, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch<AppDispatch>();
  const showLoginDialog = useSelector(
    (state: RootState) => state.auth.showLoginDialog,
  );

  const handleLoginBoxClose = () => {
    dispatch(showLoginDialogBox());
  };

  const LoginForm = () => {
    const [loginData, setLoginData] = useState<LoginFormState>(
      initialLoginState,
    );
    const [touched, setTouched] = useState<Record<keyof LoginFormState, boolean>>(
      {
        email: false,
        password: false,
      },
    );
    const [formError, setFormError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);

    const router = useRouter();

    const errors = useMemo(() => validateLogin(loginData), [loginData]);

    const isFormValid = useMemo(() => {
      return (
        Object.keys(errors).length === 0 &&
        loginData.email.trim().length > 0 &&
        loginData.password.trim().length > 0
      );
    }, [errors, loginData.email, loginData.password]);

    const markFieldTouched = useCallback((field: keyof LoginFormState) => {
      setTouched((previous) => ({
        ...previous,
        [field]: true,
      }));
    }, []);

    const handleInputChange = useCallback(
      (field: keyof LoginFormState, event: ChangeEvent<HTMLInputElement>) => {
        const { value } = event.target;
        setLoginData((previous) => ({
          ...previous,
          [field]: value,
        }));
      },
      [],
    );

    const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      
      markFieldTouched("email");
      markFieldTouched("password");

      if (!isFormValid) {
        console.warn("⚠️ Form validation failed");
        setFormError("Please fix the highlighted fields to continue.");
        return;
      }

      setFormError(null);

      try {
        const response = await loginUser({
          email: loginData.email.trim(),
          password: loginData.password.trim(),
        }).unwrap();

        const token = response.data.token;
        const userData = response.data.user;

        if (!token || !userData) {
          throw new Error("Invalid login response: missing token or user data");
        }

        // Set cookies first (critical for authentication)
        setAuthCookie(token, userData);
        // Verify cookies are set before navigation
        const { getAuthToken } = await import("@/lib/auth");
        // Small delay to ensure cookies are set
        await new Promise((resolve) => setTimeout(resolve, 100));
        
        // Double-check cookies are set
        const verifyToken = getAuthToken();
        if (!verifyToken) {
          console.warn("⚠️ Cookies may not be set properly, retrying...");
          setAuthCookie(token, userData);
          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        // Store password hash for encryption/decryption operations (non-blocking)
        // This is optional and should not prevent login if it fails
        try {
          const { hashPassword, storePasswordHash } = await import("@/utils/encryption");
          const passwordHash = await hashPassword(loginData.password.trim());
          storePasswordHash(passwordHash);
        } catch (hashError) {
          // Password hash is optional for encryption features - login continues
        }

        dispatch(loginAction(userData ?? null));
        
        // Close dialog only on successful login
        handleLoginBoxClose();

        toast.success("Logged in successfully!");
        
        // Use window.location.href for immediate navigation with cookies
        // This ensures cookies are sent with the request and middleware can see them
        if (userData?.role === "referral") {
          setTimeout(() => router.push("/referral"), 300);
        } else if (userData?.role === "user") {
          setTimeout(() => router.push("/user"), 300);
        } else {
          setTimeout(() => router.push("/admin"), 300);
        }
      } catch (error: unknown) {
        console.error("Login error:", error);
        const errorObj = error as { 
          status?: number | string; 
          data?: { message?: string }; 
          message?: string;
          error?: string;
        };
        
        // Check if the error is a 401 (Unauthorized)
        if (errorObj?.status === 401 || errorObj?.status === "401") {
          toast.error("Username or password is incorrect. Please try again.");
          setFormError("Username or password is incorrect. Please try again.");
        } else {
          // Generic error for other status codes
          const errorMessage = errorObj?.data?.message || errorObj?.message || errorObj?.error || "Unable to authenticate user. Please try again.";
          toast.error(errorMessage);
          setFormError(errorMessage);
        }
      }
    };

    const renderErrorMessage = (field: keyof LoginFormState) => {
      if (!touched[field]) {
        return null;
      }
      const message = errors[field];
      if (!message) {
        return null;
      }

      return <p className="text-xs font-medium text-rose-300">{message}</p>;
    };

    return (
      <div className="relative overflow-hidden rounded-2xl bg-white/5  shadow-inner shadow-brand-100/30">
        <div className="pointer-events-none absolute -top-24 -left-24 h-48 w-48 rounded-full bg-brand-100/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-16 h-52 w-52 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="relative">
          <div className="space-y-6 px-8 py-10 md:px-12">
            <form
              className="space-y-6"
              noValidate
              onSubmit={handleFormSubmit}
            >
              <Fieldset className="space-y-6" disabled={isLoading}>
                <Legend className="sr-only">Login form</Legend>
                <Field className="space-y-2">
                  <Label
                    htmlFor="login-email"
                    className="text-sm font-medium text-white"
                  >
                    Email address
                  </Label>
                  <div className="group relative">
                    <Input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={loginData.email}
                      onChange={(event) => handleInputChange("email", event)}
                      onBlur={() => markFieldTouched("email")}
                      className={`peer block w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-white outline-none transition focus:border-brand-100 focus:bg-white/15 focus:shadow-[0_0_30px_rgba(53,108,249,0.25)] ${
                        touched.email && errors.email
                          ? "border-rose-400/70 focus:border-rose-400 focus:shadow-[0_0_25px_rgba(248,113,113,0.35)]"
                          : ""
                      }`}
                      placeholder="you@finlix.com"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-white/30 transition peer-focus:text-brand-100/90">
                      ✉️
                    </span>
                  </div>
                  {renderErrorMessage("email")}
                </Field>
                <Field className="space-y-2">
                  <Label
                    htmlFor="login-password"
                    className="text-sm font-medium text-white"
                  >
                    Password
                  </Label>
                  <div className="group relative">
                    <Input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={loginData.password}
                      onChange={(event) => handleInputChange("password", event)}
                      onBlur={() => markFieldTouched("password")}
                      className={`peer block w-full rounded-xl border border-white/10 bg-white/10 px-4 py-3 pr-12 text-white outline-none transition focus:border-brand-100 focus:bg-white/15 focus:shadow-[0_0_30px_rgba(53,108,249,0.25)] ${
                        touched.password && errors.password
                          ? "border-rose-400/70 focus:border-rose-400 focus:shadow-[0_0_25px_rgba(248,113,113,0.35)]"
                          : ""
                      }`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-4 flex items-center text-white/30 transition hover:text-white/60 focus:outline-none peer-focus:text-brand-100/90"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {renderErrorMessage("password")}
                </Field>
              </Fieldset>
              {formError && (
                <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-100">
                  {formError}
                </p>
              )}
              <Button
                type="submit"
                disabled={!isFormValid || isLoading}
                className="group cursor-pointer relative flex w-full items-center justify-center overflow-hidden rounded-xl bg-brand-100 px-6 py-3 text-sm font-semibold uppercase tracking-wider text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:bg-brand-100/40"
              >
                <span className="absolute inset-0 h-full w-full bg-gradient-to-r from-brand-100 via-sky-500 to-brand-100 opacity-0 transition group-hover:opacity-100" />
                <span className="relative flex items-center gap-2">
                  {isLoading && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
                  )}
                  Log In
                </span>
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  };

  const tabsProps = [
    { label: "Login", mainContent: <LoginForm /> },
    { label: "SignUp", mainContent: <SignUpForm /> },
  ];

  return (
    <CustomDialog
      mainHeader=""
      onCloseFn={handleLoginBoxClose}
      showDialog={showLoginDialog}
      key="Custom Dialog"
    >
      <CustomTabs tabsProps={tabsProps} />
    </CustomDialog>
  );
};

export default LoginDialog;

