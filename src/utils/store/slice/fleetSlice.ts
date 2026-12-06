import { FleetStateType } from "@/src/libs/types";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: FleetStateType = {
  cachedRecord: [],
  lastUpdated: undefined,
};

const fleetSlice = createSlice({
  name: "fleet",
  initialState,
  reducers: {
    __Action_updateFleetCache: (
      state,
      action: PayloadAction<Partial<FleetStateType>>,
    ) => {
      Object.assign(state, action.payload);
    },
  },
});

export const { __Action_updateFleetCache } = fleetSlice.actions;

export default fleetSlice;
