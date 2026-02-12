

export type BankDetails = {
  accountNumber: string;
  accountHolderName: string;
  ifscCode: string;
  bankName: string;
};

export interface ProfileDataInterface {
  userName: string;
  email: string;
  phoneNumber: number;
  firstName: string;
  lastName: string;
  upiInfo: string;
  dob: string;
  createdAt: string;
  bankDetails?: BankDetails;
}

export const PROFILE_DATA_HEADERS = {
  userName: "User Name",
  email: "Email",
  phoneNumber: "Phone Number",
  firstName: "First Name",
  lastName: "Last Name",
  upiInfo: "UPI Info",
  dob: "Date Of Birth",
  createdAt: "Created At",
};

