import {
  BlockedIntervalItem,
  FixedSlotOption,
  FlexStartOption,
  TurfConfigData,
  TurfSportItem,
} from "../turfData";

export type WizardStage = "sport" | "datetime" | "review";

export interface AvailabilityPayload {
  operatingDate: string;
  resourceId: string | null;
  resourceName: string;
  config: TurfConfigData;
  rules: {
    operatingDate: string;
    isClosed: boolean;
    closureReason: string | null;
    bookingMode: "FIXED" | "FLEXIBLE";
    openTimeMins: number;
    closeTimeMins: number;
    nightStartMins: number;
    fixedDurationMins: number;
    fixedMultiSelect: boolean;
    fixedDayPricePaise: number;
    fixedNightPricePaise: number;
    flexMinDurationMins: number;
    flexMaxDurationMins: number;
    flexStartIntervalMins: number;
    flexExtensionIntervalMins: number;
    flexDayBasePaise: number;
    flexNightBasePaise: number;
    flexDayExtPaise: number;
    flexNightExtPaise: number;
    offerBadge: string | null;
    offerDescription: string | null;
    holidayName: string | null;
  };
  windowInfo: {
    todayIso: string;
    istMinuteOfDay: number;
    firstBookableDate: string;
    lastBookableDate: string;
    windowDays: number;
    tonightOperatingDate: string | null;
  };
  windowCheck: { allowed: boolean; reason?: string };
  sports: TurfSportItem[];
  blockedIntervals: BlockedIntervalItem[];
  fixedSlots: FixedSlotOption[];
  flexStarts: FlexStartOption[];
  summary: {
    bookingMode: "FIXED" | "FLEXIBLE";
    isClosed: boolean;
    totalFixedSlots: number;
    availableFixedSlots: number;
    playableFlexMinutes: number;
    startingPricePaise: number;
    startingPriceInr: number;
  };
  cms?: {
    booking_ui?: Record<string, string>;
  };
  gstConfig?: {
    gst_mode: string;
    gst_percentage: number;
  };
}
