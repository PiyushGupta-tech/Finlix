import { createSlice, PayloadAction } from "@reduxjs/toolkit";


export type SignUpStateType = {
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string;
  userName: string;
  dob: Date | string;
  password: string;
  termsAccepted: boolean;
  referralCode?: string;
};


const initialState: SignUpStateType = {
  firstName: "John",
  lastName: "Doe",
  phoneNumber: "9999999999",
  dob: new Date().toISOString(),
  email: "abc@example.com",
  userName: "abcdef",
  password: "********",
  termsAccepted: false
};

export const signUpSlice = createSlice({
  name: "signUp",
  initialState,
  reducers: {
    signUp: (state, action: PayloadAction<SignUpStateType>) => {
      return action.payload;
    },
  },
});

export const { signUp } = signUpSlice.actions;
export default signUpSlice.reducer;
