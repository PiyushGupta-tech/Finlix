import { createSlice } from "@reduxjs/toolkit";

type AdminLandingPageState = {
  totalUsers: number;
  userLoginsToday: number;
  totalUsersInPhases: UserPhases;
};
type UserPhases = {
  phaseOne: number;
  phaseTwo: number;
  phaseThree: number;
};

const initialState: AdminLandingPageState = {
  totalUsers: 5757,
  userLoginsToday: 210,
  totalUsersInPhases: {
    phaseOne: 27,
    phaseTwo: 31,
    phaseThree: 7,
  },
};
export const adminPageLandingSlice = createSlice({
  name: "",
  initialState,
  reducers: {
    getUsersData: () => initialState,
  },
});
