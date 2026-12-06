import {
  BookingChargeSummaryType,
  BookingFormType,
  BookingPricingOptionsType,
  LocationType,
  VehicleType,
} from "@/src/libs/types";
import {
  calculateBillableHours,
  calculateEstimatedDistance,
  roundToCurrency,
} from "@/src/utils/estimations";
import { VehicleRecordType } from "./db/types";

export const BOOKING_TAX_PERCENTAGE = 7;
export const DEFAULT_GRATUITY_PERCENTAGE = 12;

export const MINIMUM_SUBTOTAL_PER_TRIP = 65;
export const MINIMUM_SUBTOTAL_PER_HOUR = 100;

export const STARTING_HOUR_FOR_REDUCTION = 3;
export const FIXED_MILE_AT_30 = 30;
export const FIXED_MILE_AT_50 = 50;
export const FIXED_MILE_AT_70 = 70;

function calculatePercentageAmount(value: number, percentage: number) {
  return roundToCurrency(value * (percentage / 100));
}

function normalizePercentage(value: number | undefined) {
  if (!Number.isFinite(value)) return 0;

  return Math.min(Math.max(Number(value), 0), 100);
}

export function calculateBookingCharges(
  booking: BookingFormType,
  options: BookingPricingOptionsType = {},
): BookingChargeSummaryType {
  const stops = booking.extraStops.filter(Boolean) as LocationType[];
  const rawEstimatedDistance = calculateEstimatedDistance(
    booking.pickupLocation as LocationType,
    booking.dropoffLocation as LocationType,
    stops,
  );
  const estimatedDistance = booking.isRoundTrip
    ? Number(rawEstimatedDistance * 2)
    : Number(rawEstimatedDistance);

  const subtotal = booking.vehicle
    ? booking.tripChoice === "hourly"
      ? calSubTotalByHour(
          calculateBillableHours(estimatedDistance),
          booking.vehicle,
        )
      : calSubTotalByMile(estimatedDistance, booking.vehicle)
    : 0;

  const discountPercentage = normalizePercentage(options.discountPercentage);
  const discount = calculatePercentageAmount(subtotal, discountPercentage);
  const taxableAmount = Math.max(0, subtotal - discount);
  const tax = calculatePercentageAmount(taxableAmount, BOOKING_TAX_PERCENTAGE);
  const gratuityPercentage =
    options.gratuityPercentage === null
      ? null
      : normalizePercentage(
          options.gratuityPercentage ?? DEFAULT_GRATUITY_PERCENTAGE,
        );
  const customGratuity = Number.isFinite(options.customGratuity)
    ? Math.max(0, Number(options.customGratuity))
    : 0;
  const gratuity =
    gratuityPercentage === null
      ? roundToCurrency(customGratuity)
      : calculatePercentageAmount(subtotal, gratuityPercentage);

  return {
    subtotal,
    discount,
    taxableAmount,
    tax,
    gratuity,
    total: roundToCurrency(taxableAmount + tax + gratuity),
    estimatedDistance: roundToCurrency(estimatedDistance),
    taxPercentage: BOOKING_TAX_PERCENTAGE,
    discountCode: options.discountCode?.trim().toUpperCase() ?? "",
    discountPercentage,
    gratuityPercentage,
  };
}

export function assertCompleteBooking(booking: BookingFormType) {
  if (!booking.vehicle) return "Please select a vehicle.";
  if (!booking.pickupLocation?.address) return "Please select a pickup point.";
  if (!booking.dropoffLocation?.address) return "Please select a destination.";
  if (!booking.datetime) return "Please select a pickup date and time.";
  if (!booking.fullname.trim()) return "Please enter your full name.";
  if (!booking.email.trim()) return "Please enter your email address.";
  if (!booking.phone.trim()) return "Please enter your phone number.";

  return null;
}

function calSubTotalByHour(billableHours: number, vehicle: VehicleType) {
  if (!vehicle) return 0;

  const pricePerHour = vehicle?.pricePerHour ?? 0;
  let subtotal = pricePerHour * billableHours;

  if (!pricePerHour || pricePerHour < 1) return 0;

  if (subtotal < MINIMUM_SUBTOTAL_PER_HOUR) {
    subtotal = MINIMUM_SUBTOTAL_PER_HOUR;
    return roundToCurrency(subtotal);
  }

  if (billableHours > STARTING_HOUR_FOR_REDUCTION) {
    subtotal = subtotal * 0.7;
    return roundToCurrency(subtotal);
  }

  return roundToCurrency(subtotal);
}

function calSubTotalByMile(estimatedDistance: number, vehicle: VehicleType) {
  if (!vehicle) return 0;

  const pricePerMile = vehicle?.pricePerMile ?? 0;
  const vehicleCategory = vehicle.category;
  let subtotal = 0;

  if (!pricePerMile || pricePerMile < 1) return 0;

  //--minimum safe checks
  if (estimatedDistance < 10) {
    subtotal = pricePerMile * 10; //-- (charge for minimum 10 miles)
    return roundToCurrency(subtotal);
  }

  if (subtotal < MINIMUM_SUBTOTAL_PER_TRIP) {
    subtotal = MINIMUM_SUBTOTAL_PER_TRIP; //-- (set to minimum allowed subtotal)
    return roundToCurrency(subtotal);
  }

  //--new price per mile request
  if (vehicleCategory === "coach") {
    subtotal = pricePerMile * estimatedDistance;
  } else {
    if (estimatedDistance >= FIXED_MILE_AT_70) {
      subtotal = estimatedDistance * 4.5; //-- (charge $4.5 per mile greater than 70)
    } else if (
      estimatedDistance >= FIXED_MILE_AT_50 &&
      estimatedDistance < FIXED_MILE_AT_70
    ) {
      subtotal = estimatedDistance * 5; //-- (charge $5 per mile 50-70)
    } else if (
      estimatedDistance >= FIXED_MILE_AT_30 &&
      estimatedDistance < FIXED_MILE_AT_50
    ) {
      subtotal = estimatedDistance * 5.5; //-- (charge $5.5 per mile 30-50)
    } else if (estimatedDistance < FIXED_MILE_AT_30) {
      subtotal = estimatedDistance * 6.5; //-- (charge $6.5 per mile less than 30)
    } else {
      subtotal = pricePerMile * estimatedDistance;
    }
  }

  return roundToCurrency(subtotal);
}
