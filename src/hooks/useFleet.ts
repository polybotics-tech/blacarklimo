import React from "react";
import { VehicleRecordType } from "@/src/utils/db/types";
import toast from "react-hot-toast";
import { useAppDispatch, useAppSelector } from "./useStore";
import { __Action_updateFleetCache } from "../utils/store/slice/fleetSlice";
import { timeIsMoreThan } from "../utils/datetime";

export function useFleet() {
  //--hooks
  const { cachedRecord, lastUpdated } = useAppSelector((state) => state.fleet);
  const dispatch = useAppDispatch();

  const [fleet, setFleet] = React.useState<VehicleRecordType[]>([]);
  const [isFetchingFleet, setIsFetchingFleet] = React.useState(true);

  async function fetchFleetFromAPI() {
    setIsFetchingFleet(true);

    try {
      const response = await fetch(`/api/fleet/?activeOnly=true`);
      const data = await response.json();

      if (!response.ok || !data?.success) {
        toast.error(data?.message || "Something went wrong");
        return;
      }

      const vehicles = data?.data?.vehicles;
      setFleet(vehicles);

      //--update cache record
      dispatch(
        __Action_updateFleetCache({
          cachedRecord: vehicles,
          lastUpdated: Date.now(),
        }),
      );
      return;
    } catch (error) {
      toast.error(
        error instanceof Error ? error?.message : "Something went wrong",
      );
      return;
    } finally {
      setIsFetchingFleet(false);
    }
  }

  function updateFleetCache() {
    if (cachedRecord?.length > 0 && lastUpdated) {
      if (timeIsMoreThan(lastUpdated, { duration: 1, inHour: true })) {
        fetchFleetFromAPI();
      } else {
        setFleet(cachedRecord);
        setTimeout(() => {
          setIsFetchingFleet(false);
        }, 500);
      }
    } else {
      fetchFleetFromAPI();
    }
  }

  React.useEffect(() => {
    updateFleetCache();
  }, [cachedRecord?.length, lastUpdated]);

  return {
    fleet,
    isFetchingFleet,
    refreshFleetList: () => fetchFleetFromAPI(),
  };
}
